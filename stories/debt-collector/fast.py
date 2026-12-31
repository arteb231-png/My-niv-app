"""A quicker renderer for a long film on a machine without a GPU.

Same shaders and the same look as engine.renderer.Renderer. What changes:
a depth pass first (hidden surfaces are not shaded), the sky only where it is seen,
one exposure a frame at the size of the film.
"""

import os
import sys

sys.path.insert(0, os.environ.get("ENGINE_ROOT", os.path.expanduser("~/animation-engine")))

import cv2 as cv
import moderngl as gl
import numpy as np
from engine.export import caption
import engine.renderer as base
from engine.renderer import Renderer, _code, _set_uniform, quad

HIDE = "kind==3.||kind==54.||kind==83."  # these throw away pixels in the main pass


WARM = "step(.42,hash(floor(P.xz*.37)+floor(P.y*.3)))", "step(.22,hash(floor(P.xz*.2)+floor(P.y*.3)))"  # more windows are lit on New Year's Eve

FXAA = """#version 330
in vec2 uv;out vec4 o;uniform sampler2D src;uniform vec2 texel;
float L(vec3 c){return dot(clamp(c,0.,1.),vec3(.299,.587,.114));}
void main(){
    vec3 M=texture(src,uv).rgb;
    float m=L(M),a=L(textureOffset(src,uv,ivec2(-1,-1)).rgb),b=L(textureOffset(src,uv,ivec2(1,-1)).rgb),c=L(textureOffset(src,uv,ivec2(-1,1)).rgb),d=L(textureOffset(src,uv,ivec2(1,1)).rgb);
    float lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));
    if(hi-lo<max(.03,hi*.08)){o=vec4(M,1.);return;}
    vec2 dir=vec2(-((a+b)-(c+d)),(a+c)-(b+d));
    float r=1./(min(abs(dir.x),abs(dir.y))+max((a+b+c+d)*.03125,.0078));
    dir=clamp(dir*r,-8.,8.)*texel;
    vec3 A=.5*(texture(src,uv+dir*(1./3.-.5)).rgb+texture(src,uv+dir*(2./3.-.5)).rgb);
    vec3 B=A*.5+.25*(texture(src,uv-dir*.5).rgb+texture(src,uv+dir*.5).rgb);
    float l=L(B);
    o=vec4(l<lo||l>hi?A:B,1.);
}"""


TRIANGLE = "#version 330\nout vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}"


class _Late:
    """Something the old frame drew at once and we draw later or not at all."""

    def __init__(self, act):
        self.render = lambda *a, **k: act(*a, **k)


class Fast(Renderer):
    def __init__(self, scene, words=(), size=(1080, 1920), out=(1080, 1920), captions=True):
        cells, kept = base._cells, []

        def keep(m):
            kept[:] = [cells(m)]
            return kept[0]

        base._cells, code = keep, base._code
        def ours(name):
            s = code(name)
            if name == "places.glsl":
                s = s.replace("vec3(.16,.1,.17):vec3(1.,.96,.85)", "(all(lessThan(abs(solid(v)-RED_BOARD),vec3(.004)))?vec3(.62,.07,.09):vec3(.16,.1,.17)):vec3(1.,.96,.85)").replace("RED_BOARD", "vec3(241.,226.,190.)/255.")
                return s.replace(*WARM)
            if name.startswith("finish"):  # blurred copies come from a half-size picture: far cheaper to make
                s = s.replace("uniform sampler2D source;", "uniform sampler2D source,small;")
                s = s.replace("textureLod(source,uv,float(i)+mipOffset)", "textureLod(small,uv,float(i)+mipOffset-1.)").replace("textureLod(source,p,3.+mipOffset)", "textureLod(small,p,2.+mipOffset)")
                s = s.replace("vec4 val=textureLod(source,uv+o,max(0.,log2(R/texel.y*.41+.01)));", "float lod=max(0.,log2(R/texel.y*.41+.01));vec4 val=lod<.5?textureLod(source,uv+o,0.):textureLod(small,uv+o,max(0.,lod-1.));")
            return s

        base._code = ours
        try:
            super().__init__(scene, 540, words)
        finally:
            base._cells, base._code = cells, code
        # Garland bulbs are too small to light the street: leave the slots to lanterns and windows, and to lamps the scene names itself.
        own = np.array(getattr(scene, "lamps", ()), "f4").reshape(-1, 7)
        self.lamps = np.concatenate([self.lamps[abs(self.lamps[:, 3]) > 1.6], own])
        ctx, self.captions = self.ctx, captions
        self.w, self.h = out

        def texture(s):
            tex = ctx.texture(s, 4, dtype="f2")
            tex.repeat_x = tex.repeat_y = False
            return tex

        for old in (self.ct, self.info, self.occ, self.drawn):
            old.release()
        self.ct, self.info, self.occ, self.drawn = texture(size), texture(size), texture((size[0] // 2, size[1] // 2)), texture(size)
        self.info.filter = gl.NEAREST, gl.NEAREST
        self.img = ctx.framebuffer([self.ct, self.info], ctx.depth_renderbuffer(size))
        self.shaded, self.sheet = ctx.framebuffer(self.occ), ctx.framebuffer(self.drawn)
        self.final = ctx.framebuffer(ctx.texture(size, 4, dtype="f2"), ctx.depth_renderbuffer(size))
        for p in (self.model, self.sky, self.post, self.snow, self.shader_shade, self.shader_ink):
            _set_uniform(p, texel=(1 / size[0], 1 / size[1]))
        self.field.anisotropy = 2.0

        src = _code("common.glsl").replace("#scene", "void deform(inout vec3 p,inout vec3 n){}")
        pre = _code("model.vert.glsl").replace("vec4(P,1.);", f"vec4(P,1.);if({HIDE})gl_Position=vec4(0.,0.,2.,1.);")
        self.first = ctx.program(vertex_shader=src + pre, fragment_shader=src + "void main(){}")
        far = quad.replace("0.,1.);", "1.,1.);")
        self.sky2 = ctx.program(vertex_shader=src_sky() + far, fragment_shader=src_sky() + "in vec2 uv;layout(location=0) out vec4 color;layout(location=1) out vec4 info;void main(){color=vec4(sky(ray(uv)),360.);info=vec4(0.);}")
        _set_uniform(self.sky2, letters=1, field=2, shade=3, actor=4, signs=6)

        def bare(vao_buf, idx):
            return ctx.vertex_array(self.first, [(vao_buf, self._layout()[0], *self._layout()[1])], idx)

        self.smooth = ctx.program(vertex_shader=TRIANGLE, fragment_shader=FXAA)
        self.smooth["texel"] = (1 / size[0], 1 / size[1])
        self.last = ctx.framebuffer(ctx.texture(size, 4))
        self.smooth_vao = ctx.vertex_array(self.smooth, [])

        half = (size[0] // 2, size[1] // 2)
        small = texture(half)
        small_fb = ctx.framebuffer([small])
        shrink = ctx.program(vertex_shader=TRIANGLE, fragment_shader="#version 330\nin vec2 uv;out vec4 c;uniform sampler2D src;void main(){c=textureLod(src,uv,0.);}")
        shrink["src"] = 5
        shrink_vao = ctx.vertex_array(shrink, [])
        drawn, this_ = self.drawn, self
        self.post["small"] = 11

        class Pyramid:
            def build_mipmaps(self):
                ctx.disable(gl.DEPTH_TEST | gl.BLEND | gl.CULL_FACE)
                small_fb.use()
                drawn.use(5)
                shrink_vao.render(vertices=3)
                small.build_mipmaps()
                small.use(11)
                this_.final.use()

            def __getattr__(self, k):
                return getattr(drawn, k)

        self.drawn = Pyramid()
        self._bare_land = bare(ctx.buffer(kept[0][0]), ctx.buffer(kept[0][1])) if self.land else None
        self._bare_people = bare(self.buf, self.idx)
        self._wrap()

    def _layout(self):
        names = [("3f", "pos"), ("3f", "nrm"), ("3f", "uv3"), ("f", "kind"), ("f", "seed")]
        fmt = [f if n in self.first else {"3f": "12x", "f": "4x"}[f] for f, n in names]
        return " ".join(fmt), [n for _, n in names if n in self.first]

    def _wrap(self):
        """The base class draws sky, land, people in this order. We slip the depth pass in front and the sky behind."""
        ctx = self.ctx
        self.flat = _Late(lambda *a, **k: None)
        people, land = self.people, self.land

        def world(first=0, vertices=-1, **k):
            land[0].render(first=first, vertices=vertices)

        self._main_people = people
        this = self

        class Land:
            def render(self, **k):
                land[0].render(**k)

        if land:
            self.land = (Land(), land[1])
        draw_land = self._draw_land

        def both(vao, vp):
            if land and vao is this.land[0]:
                _set_uniform(this.first, vp=np.asarray(vp).T, tm=this._now["tm"], wind=this._now["wind"])
                this.img.color_mask = (False,) * 4, (False,) * 4
                ctx.depth_func = "<"
                draw_land(this._bare_land, vp)
                if this._count:
                    this._bare_people.render(vertices=this._count)
                this.img.color_mask = (True,) * 4, (True,) * 4
                ctx.depth_func = "<="
            draw_land(vao, vp)

        self._draw_land = both

        def cast(vertices, **k):
            people.render(vertices=vertices)
            sky()

        def sky():
            _set_uniform(this.sky2, **this._sky_args())
            this.flat2.render(vertices=3)

        self.flat2 = ctx.vertex_array(self.sky2, [])
        self.people = _Late(cast)

    def _sky_args(self):
        a = {}
        for n in ("light", "eye", "basis", "lens", "sec", "storm", "dawn", "wide", "heavens", "tm", "overcast", "mist", "white"):
            if n in self.sky2 and n in self.model:
                a[n] = self.model[n].value
            elif n in self.sky2 and n in self.sky:
                a[n] = self.sky[n].value
        return a

    def _exposure(self, t, weight, nudge=(0.0, 0.0)):
        geometry = self.scene.geometry

        def spy(*a):
            m = geometry(*a)
            m.uniforms.setdefault("wind", 0.12)
            self._now = dict(tm=m.uniforms.get("tm", t), wind=m.uniforms["wind"])
            pack = m.pack

            def packed():
                g = pack()
                self._count = g[1].size if g is not None else 0
                return g

            m.pack = packed
            return m

        self.scene.geometry = spy
        try:
            super()._exposure(t, weight, nudge)
        finally:
            del self.scene.geometry

    def draw(self, f, still=False):
        self.final.use()
        self.final.clear()
        shot = self.scene.shot(f)
        t = f / self.scene.fps
        self._select(shot, t)
        self._exposure(t, 1.0, (0.0, 0.0))
        tex = self.final.color_attachments[0]
        tex.filter = gl.LINEAR, gl.LINEAR
        self.last.use()
        self.ctx.disable(gl.DEPTH_TEST | gl.BLEND | gl.CULL_FACE)
        tex.use(0)
        self.smooth["src"] = 0
        self.smooth_vao.render(vertices=3)
        w, h = self.final.width, self.final.height
        arr = np.frombuffer(self.last.read(components=3), dtype="u1").reshape(h, w, 3)
        frame = arr[::-1, :, ::-1]
        if (w, h) != (self.w, self.h):
            frame = cv.resize(frame, (self.w, self.h), interpolation=cv.INTER_AREA if w > self.w else cv.INTER_LANCZOS4)
        frame = frame.copy()
        if self.captions:
            caption(frame, t + self.scene.audio_start, self.words)
        return frame


def src_sky():
    return _code("common.glsl").replace("#scene", "")
