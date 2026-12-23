"""Single-pass portrait export with floating-point shutter accumulation."""

import os
from pathlib import Path

import cv2 as cv
import moderngl as gl
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter1d

from ..camera import project
from ..characters import FIELDS, SLOTS, _material, _palette, _skull
from ..core import Mesh, V, ease, unit
from ..export import _font, caption
from ..lighting import SUNS, sunlight

cv.setNumThreads(3)
quad = """out vec2 uv;
void main(){
    uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
}"""


def _code(path):
    return (
        Path(__file__).parent / "shaders" / (path if path.endswith(".glsl") else path + ".glsl")
    ).read_text(encoding="utf-8-sig")


def _split(v, i):
    """Triangles in the order of their material -> indices, [(material, first index, how many)]."""
    t = i.reshape(-1, 3)
    kinds = v[t[:, 0], 9].astype(int)
    order = np.argsort(kinds, kind="stable")
    k, at = np.unique(kinds[order], return_index=True)
    ends = np.r_[at[1:], len(t)]
    return t[order].ravel(), [(int(a), 3 * int(b), 3 * int(c - b)) for a, b, c in zip(k, at, ends)]


def _set_uniform(p, **args):
    for k, v in args.items():
        if k not in p:
            continue
        if isinstance(v, np.ndarray):
            p[k].write(v.astype("f4").tobytes())
        else:
            p[k].value = v


def _load_texture(ctx, ar, mips=True):
    h, w, d = ar.shape
    tex = ctx.texture((w, h), d, np.ascontiguousarray(ar))
    tex.repeat_x = tex.repeat_y = False
    if mips:
        tex.build_mipmaps()
    return tex


def _textures(ctx, signs):
    title, *labels = (*signs, "", "", "")

    def draw(im, pos, text, size):
        font = _font(size, text)
        draw = ImageDraw.Draw(im)
        if font.getlength(text) > im.width:
            font = _font(max(1, int(size * im.width / font.getlength(text))), text)
        draw.text(pos, text, font=font, fill=255, anchor="mm")

    a = Image.new("L", (2048, 180))
    draw(a, (1024, 84), title, 144)
    letters = _load_texture(ctx, np.asarray(a)[:, :, None])
    noise = np.random.default_rng(42).random((1024, 1024, 3), dtype="f4")
    for ch, sig in [(0, 13), (1, 4), (2, 1.3)]:
        a = gaussian_filter1d(
            gaussian_filter1d(noise[:, :, ch], sig, axis=0, mode="wrap"), sig, axis=1, mode="wrap"
        )
        noise[:, :, ch] = 0.5 + (a - 0.5) * 0.177 / a.std()
    field = _load_texture(ctx, np.clip(noise * 255, 0, 255).astype("u1"))
    field.repeat_x = field.repeat_y = True
    sign = Image.new("L", (1024, 432))
    for j, label in enumerate(labels[:2]):
        draw(sign, (512, 108 + j * 216), label, 174)
    return letters, field, _load_texture(ctx, np.asarray(sign)[:, :, None])


class Renderer:
    def __init__(self, scene, width=540, words=()):
        self.scene = scene
        self.words = [w for w in words if w["s"] >= scene.audio_start]
        self.w = width
        self.h = width * 16 // 9
        ctx = self.ctx = gl.create_standalone_context(require=330)
        print(ctx.info["GL_RENDERER"], flush=True)
        size = {540: (810, 1440), 1080: (1350, 2400), 2160: (2700, 4800)}[width]
        scale = 2 if width == 2160 else 1
        if os.environ.get("ENGINE_NATIVE"):  # no oversized picture: a quarter faster, edges a little rougher
            size = (width, self.h)

        def target():
            tex = ctx.texture(size, 4, dtype="f2")
            tex.repeat_x = tex.repeat_y = False
            return ctx.framebuffer(tex, ctx.depth_renderbuffer(size)), tex

        self.img, self.ct = target()
        self.final, _ = target()
        own = scene.glsl
        src = _code("common.glsl").replace(
            "#scene",
            own.get("scene")
            or scene.shader
            or """
void deform(inout vec3 p,inout vec3 n){}
void paint(inout vec3 col,int k,vec3 p,vec3 n,float nl,float a,float grit){}
""",
        )

        def program(vert, frag):
            return ctx.program(vertex_shader=src + vert, fragment_shader=src + frag)

        self.model = program(_code("model.vert"), _code("model.frag").replace("#costume", _code("costume.glsl")).replace(
            "#surface", own.get("surface", "vec4 surface(vec3 n,vec3 V,float dist){return vec4(1.,0.,1.,dist);}")))
        # Software GL walks every branch of a big shader for every pixel. A film that draws only its own materials
        # lists them in glsl["kinds"]: each gets a small program, and hidden surfaces are not shaded at all.
        self.lean = {
            k: program(_code("model.vert"), f"#define KIND {k}\n" + _code("model.frag").replace("#costume", "").replace("#surface", own["surface"]))
            for k in own.get("kinds", ())
        }
        self.shaded = list(self.lean.values()) or [self.model]
        self.post = program(quad, own.get("finish") or _code("finish.frag"))
        self.sky = program(quad.replace("0.,1.)", "1.,1.)"), "in vec2 uv;out vec4 color;void main(){color=vec4(SKY(ray(uv)),360.);}")
        self.flat = ctx.vertex_array(self.sky, [])
        self.fx = ctx.vertex_array(self.post, [])
        self.snow = program(own.get("spray_vert") or _code("spray.vert"), own.get("spray") or _code("spray.frag"))
        self.drops = ctx.buffer(reserve=490000, dynamic=True)
        self.spray = ctx.vertex_array(self.snow, [(self.drops, "3f 4f /i", "center", "settings")])
        self.letters, self.field, self.signs = _textures(ctx, scene.signs)
        self.paint = ctx.texture((FIELDS, SLOTS), 4, dtype="f4")
        self.paint.filter = gl.NEAREST, gl.NEAREST
        pages = np.stack(scene.pages) if len(scene.pages) else np.zeros((1, 4, 4, 3), "u1")
        self.pages = ctx.texture_array((pages.shape[2], pages.shape[1], len(pages)), 3, np.ascontiguousarray(pages))
        self.pages.build_mipmaps()
        self.pages.anisotropy = 8.0
        self.view = ctx.texture((width, self.h), 3)
        self.view.build_mipmaps()
        self.table = ctx.texture((32, 32), 4, dtype="f4")
        self.table.filter = gl.NEAREST, gl.NEAREST
        self.signs.use(6)
        self.letters.use(1)
        self.field.use(2)
        depth = program(
            "in vec3 pos; in float kind; void main(){gl_Position=(kind==3.||kind==77.||kind==78.||kind>=160.)?vec4(0.,0.,2.,1.):vp*vec4(pos,1.);}",
            "void main(){}",
        )
        self.depth = depth

        def meshes(buf, idx):
            return (
                ctx.vertex_array(
                    self.model, [(buf, "3f 3f 3f f f", "pos", "nrm", "uv3", "kind", "seed")], idx
                ),
                ctx.vertex_array(depth, [(buf, "3f 24x f 4x", "pos", "kind")], idx),
            )

        def by_kind(buf, idx):
            return {
                k: ctx.vertex_array(p, [(buf, "3f 3f 3f f f", "pos", "nrm", "uv3", "kind", "seed")], idx, skip_errors=True)
                for k, p in self.lean.items()
            }

        m = Mesh()
        scene.world(m)
        world = m.pack()
        self.land = meshes(*(ctx.buffer(a) for a in world)) if m.count else None
        self.buf = ctx.buffer(reserve=24_000_000, dynamic=True)
        self.idx = ctx.buffer(reserve=6_000_000, dynamic=True)
        self.people, self.cast = meshes(self.buf, self.idx)
        if self.lean:
            i, self.land_parts = _split(*world)
            self.land_kinds = by_kind(ctx.buffer(world[0]), ctx.buffer(i))
            self.sorted = ctx.buffer(reserve=6_000_000, dynamic=True)
            self.people_kinds = by_kind(self.buf, self.sorted)

        def shadow(n):
            tex = ctx.depth_texture((n, n))
            tex.repeat_x = tex.repeat_y = False
            return ctx.framebuffer(depth_attachment=tex), tex

        self.static, self.sun = shadow(4096 * scale)
        self.dynamic, self.sh = shadow(2048 * scale)
        _set_uniform(self.post, mipOffset=float(scale - 1))
        self.current = None
        for p in (*self.shaded, self.sky, self.post, self.snow):
            _set_uniform(
                p, letters=1, field=2, shade=3, actor=4, source=5, signs=6, paint_=7, pages=8, portal=9, table=10, texel=(1 / size[0], 1 / size[1])
            )

    def _select(self, shot):
        if shot is self.current:
            return
        self.current = shot
        o, scale = shot.shadow
        light = shot.light(shot.start) if callable(shot.light) else shot.light
        direction, self.dawn, self.storm = SUNS[light] if isinstance(light, str) else light
        self.light = unit(V(*direction))
        self.solar = sunlight(o, scale, self.light)
        self.ctx.enable(gl.DEPTH_TEST)
        self.static.use()
        self.static.clear()
        _set_uniform(self.depth, vp=self.solar.T)
        if self.land:
            self.land[1].render()
        for p in self.shaded:
            _set_uniform(p, solar=self.solar.T)

    def _sun(self, t):
        """A scene with its own sun: aim it once per frame and redraw the shadows of the world round the lens."""
        direction, self.dawn, self.storm = (self.current.light if callable(self.current.light) else self.scene.sun)(t)
        self.light = unit(V(*direction))
        eye, basis, _, _, focus = project(self.current.spline(t))
        scale = self.current.shadow[1]
        self.solar = sunlight(eye - basis[:, 2] * min(focus, 0.6 * scale), scale, self.light, self.static.width)
        self.ctx.enable(gl.DEPTH_TEST)
        self.static.use()
        self.static.clear()
        _set_uniform(self.depth, vp=self.solar.T)
        if self.land:
            self.land[1].render()
        for p in self.shaded:
            _set_uniform(p, solar=self.solar.T)

    def _exposure(self, t, weight, part=0, parts=1):
        eye, basis, lens, vp, focus = project(self.current.spline(t))
        if parts > 1:  # every shutter sample also moves by a part of a pixel: smoother edges for free
            x, y = (part + 0.5) / parts - 0.5, (part * 0.618034 + 0.25) % 1 - 0.5
            vp = vp.copy()
            vp[0] += 2 * x / self.img.width * vp[3]
            vp[1] += 2 * y / self.img.height * vp[3]
        m = self.scene.geometry(t, eye, self.current)
        geom, flakes, soles = m.pack(), m.air.pack(), m.soles[:20]
        pads = np.zeros((40, 3), "f4")
        if soles:
            pads[: 2 * len(soles)] = np.reshape(soles, (-1, 3))
        for p in self.shaded:
            _set_uniform(p, pads=pads, count=len(soles))
        if geom is not None:
            v, i = geom
            for buf, data in [(self.buf, v), (self.idx, i)]:
                if data.nbytes > buf.size:
                    buf.orphan(data.nbytes)
                buf.write(data)
            if self.lean:
                order, ranges_ = _split(v, i)
                self.sorted.orphan(max(order.nbytes, self.sorted.size))
                self.sorted.write(order)
        loc = sunlight(eye - basis[:, 2] * focus, 12.0, self.light, self.sh.width)
        ctx = self.ctx

        args = dict(
            light=self.light,
            eye=eye,
            basis=basis.T,
            lens=lens,
            vp=vp.T,
            localSun=loc.T,
            sec=t + self.scene.audio_start,
            storm=self.storm,
            dawn=self.dawn,
            wide=ease(12, 82, focus),
            rimGain=self.current.rim,
            part=part,
            parts=parts,
        )
        args.update(m.uniforms)  # a scene may also ease light, storm and dawn through a hidden cut
        self.paint.write(_palette(m, self.scene.cast).tobytes())
        self.paint.use(7)
        if m.table is not None:
            self.table.write(np.ascontiguousarray(m.table, "f4").tobytes())
        self.pages.use(8)
        self.view.use(9)
        self.table.use(10)
        for p in self.shaded:
            _set_uniform(p, trace=False)
        self.elements = i.size if geom is not None else 0
        self.dynamic.use()
        self.dynamic.clear()
        ctx.enable(gl.DEPTH_TEST)
        _set_uniform(self.depth, vp=loc.T)
        if geom is not None:
            self.cast.render(vertices=i.size - m.uncast, first=m.uncast)
        self.img.use()
        self.img.clear()
        self.signs.use(6)
        self.letters.use(1)
        self.field.use(2)
        self.sun.use(3)
        self.sh.use(4)
        for p in self.shaded:
            _set_uniform(p, **args)
        if self.lean:  # distances first, pushed a hair back, then colour only where something is seen
            self.img.color_mask = (False,) * 4
            ctx.polygon_offset = 1.0, 1.0
            _set_uniform(self.depth, vp=vp.T)
            if self.land:
                self.land[1].render()
            if geom is not None:
                self.cast.render(vertices=i.size)
            ctx.polygon_offset = 0.0, 0.0
            self.img.color_mask = (True,) * 4
            for vaos, ranges in ((self.land_kinds, self.land_parts), (self.people_kinds, ranges_ if geom is not None else ())):
                for k, first, n in ranges:
                    vaos[k].render(vertices=n, first=first)
        else:
            if self.land:
                self.land[0].render()
            if geom is not None:
                self.people.render(vertices=i.size)
        ctx.depth_func = "<="  # the sky lies on the far plane: only what is still empty gets painted
        _set_uniform(self.sky, **args)
        self.flat.render(vertices=3)
        ctx.depth_func = "<"
        if flakes is not None and flakes.size:
            z = (eye - flakes[:, :3]) @ basis[:, 2]
            flakes[:, 4] *= np.clip((z - 0.32) / (flakes[:, 3] * 1.3 + 0.38), 0, 1)
            order = np.argsort(-z)
            fl = flakes[order[(z[order] > 0.09) & (flakes[order, 4] > 0.001)]]
            if len(fl):
                if fl.nbytes > self.drops.size:
                    self.drops.orphan(fl.nbytes)
                self.drops.write(fl)
                ctx.enable(gl.BLEND)
                self.img.depth_mask = False
                # An own particle shader writes premultiplied colour, so it can also add pure light.
                first = gl.ONE if self.scene.glsl.get("spray") else gl.SRC_ALPHA
                ctx.blend_func = first, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE
                _set_uniform(self.snow, **args)
                self.spray.render(mode=gl.TRIANGLE_STRIP, vertices=4, instances=len(fl))
                self.img.depth_mask = True
        ctx.disable(gl.DEPTH_TEST)
        self.final.use()
        self.ct.build_mipmaps()
        self.ct.use(5)
        blur = 0.49 + 0.46 * ease(12, 3, focus)
        _set_uniform(self.post, weight=weight, focus=focus, blur=blur, **args)
        ctx.enable(gl.BLEND)
        ctx.blend_func = gl.ONE, gl.ONE
        self.fx.render(vertices=3)
        ctx.disable(gl.BLEND)

    def _count(self, shot, f, shutter, low, high, step=5.0):
        """Shutter samples from how far the picture slides while the shutter is open, in pixels of a 1080 frame."""
        a, b = (project(shot.spline((f + k * shutter) / self.scene.fps)) for k in (-0.5, 0.5))
        eye, basis, lens, _, focus = a
        q = np.array([(x, y, -1) for x in (-0.8, 0, 0.8) for y in (-0.8, 0, 0.8)]) * [0.5625 * lens, lens, 1]
        p = np.vstack([eye + d * (q @ basis.T) for d in (focus, 2.5 * focus)])
        q = [(np.c_[p, np.ones(len(p))] @ vp.T) for vp in (a[3], b[3])]
        q = [w[:, :2] / np.maximum(w[:, 3:], 0.05) * (540, 960) for w in q]
        return int(np.clip(np.ceil(np.percentile(np.linalg.norm(q[1] - q[0], axis=1), 70) / step), low, high))

    def picture(self, f, still=False, shot=None):
        """A graded frame without captions. `shot` overrides the edit: a screen may show another shot live."""
        t = f / self.scene.fps
        shot = shot or self.scene.shot(f)
        other = self.scene.window and self.scene.window(t, shot.name)
        if other:
            image = self.picture(f, still, self.scene.named(other))
            self.view.write(np.ascontiguousarray(image[::-1, :, ::-1]))
            self.view.build_mipmaps()
        self.final.use()
        self.final.clear()
        self._select(shot)
        if self.scene.sun or callable(shot.light):
            self._sun(t)
        quick = any(a <= t <= b for a, b in shot.fast)
        rush = any(a <= t <= b for a, b in shot.rush)
        samples = (
            (10 if rush else 5 if quick else 2) if self.w == 540 else (20 if rush else 11 if quick else 5)
        )
        if self.w == 2160:
            samples *= 2
        shutter = 0.253 if quick else 0.23
        if tune := os.environ.get("ENGINE_SAMPLES"):  # "2,5,10": normal, fast, rush. For software GL.
            if tune.startswith("auto"):  # "auto,2,10": as many as the speed of the lens needs
                low, high = map(int, tune.split(",")[1:])
                shutter = 0.42
                samples = self._count(shot, f, shutter, high if rush else (low + high) // 2 if quick else low, high)
            else:
                samples = int(tune.split(",")[2 if rush else 1 if quick else 0])
        if still:
            samples = 1
        for i in range(samples):
            self._exposure((f + ((i + 0.5) / samples - 0.5) * shutter) / self.scene.fps, 1.0 / samples, i, samples)
        arr = np.frombuffer(self.final.read(components=3), dtype="u1").reshape(
            self.final.height, self.final.width, 3
        )
        return cv.resize(arr, (self.w, self.h), interpolation=cv.INTER_AREA)[::-1, :, ::-1].copy()

    def draw(self, f, still=False):
        frame = self.picture(f, still)
        (self.scene.captions or caption)(frame, f / self.scene.fps + self.scene.audio_start, self.words)
        return frame

    def _mask(self):
        self.img.use()
        self.img.clear()
        self.ctx.enable(gl.DEPTH_TEST)
        _set_uniform(self.model, trace=True)
        if self.land:
            self.land[0].render()
        if self.elements:
            self.people.render(vertices=self.elements)
        arr = np.frombuffer(self.img.read(components=3), dtype="u1").reshape(
            self.img.height, self.img.width, 3
        )
        return cv.resize(arr, (self.w, self.h), interpolation=cv.INTER_NEAREST)[::-1]

    def _head_mask(self, spec):
        m = Mesh()
        m.eye = V(0, 0, 9)
        slot = _material(m, spec)
        _skull(m, V(0, 0, 0), np.eye(3), spec, slot)
        v, i = m.pack()
        self.buf.write(v)
        self.idx.write(i)
        vp = project(np.r_[m.eye, 0, 0, -1, 9, 16, 0])[3]
        _set_uniform(self.model, trace=True, eye=m.eye, vp=vp.T)
        self.paint.write(_palette(m, (spec,)).tobytes())
        self.paint.use(7)
        self.img.use()
        self.img.clear()
        self.ctx.enable(gl.DEPTH_TEST)
        self.people.render(vertices=i.size)
        return (
            np.frombuffer(self.img.read(components=1), dtype="u1").reshape(self.img.height, self.img.width)
            > 0
        )
