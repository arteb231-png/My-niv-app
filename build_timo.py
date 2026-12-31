import json
import struct
import numpy as np


class GLBBuilder:
    def __init__(self):
        self.nodes, self.meshes, self.materials = [], [], []
        self.accessors, self.bufferViews = [], []
        self.bin_data = bytearray()
        self.material_map = {}

    def get_material(self, name, rgba, metallic=0.0, roughness=0.7):
        if name in self.material_map:
            return self.material_map[name]
        idx = len(self.materials)
        self.materials.append({
            "name": name,
            "pbrMetallicRoughness": {
                "baseColorFactor": [float(c) for c in rgba],
                "metallicFactor": float(metallic),
                "roughnessFactor": float(roughness),
            },
        })
        self.material_map[name] = idx
        return idx

    def _pad4(self):
        rem = len(self.bin_data) % 4
        if rem:
            self.bin_data.extend(b"\x00" * (4 - rem))

    def _add_buffer_view(self, data_bytes, target=None):
        self._pad4()
        offset = len(self.bin_data)
        self.bin_data.extend(data_bytes)
        bv = {"buffer": 0, "byteOffset": offset, "byteLength": len(data_bytes)}
        if target is not None:
            bv["target"] = target
        idx = len(self.bufferViews)
        self.bufferViews.append(bv)
        return idx

    def add_mesh(self, name, vertices, normals, indices, material_idx):
        v = np.asarray(vertices, dtype=np.float32)
        n = np.asarray(normals, dtype=np.float32)
        ind = np.asarray(indices, dtype=np.uint16 if len(v) < 65535 else np.uint32)
        ind_type = 5123 if ind.dtype == np.uint16 else 5125

        bv_pos = self._add_buffer_view(v.tobytes(), target=34962)
        bv_norm = self._add_buffer_view(n.tobytes(), target=34962)
        bv_ind = self._add_buffer_view(ind.tobytes(), target=34963)

        acc_pos = len(self.accessors)
        self.accessors.append({
            "bufferView": bv_pos,
            "componentType": 5126,
            "count": len(v),
            "type": "VEC3",
            "min": v.min(axis=0).tolist(),
            "max": v.max(axis=0).tolist(),
        })
        acc_norm = len(self.accessors)
        self.accessors.append({
            "bufferView": bv_norm,
            "componentType": 5126,
            "count": len(n),
            "type": "VEC3",
        })
        acc_ind = len(self.accessors)
        self.accessors.append({
            "bufferView": bv_ind,
            "componentType": ind_type,
            "count": len(ind),
            "type": "SCALAR",
            "min": [int(ind.min())],
            "max": [int(ind.max())],
        })

        mesh_idx = len(self.meshes)
        self.meshes.append({
            "name": name,
            "primitives": [{
                "attributes": {"POSITION": acc_pos, "NORMAL": acc_norm},
                "indices": acc_ind,
                "material": material_idx,
            }],
        })
        return mesh_idx

    def add_node(self, name, mesh_idx, translation=(0, 0, 0), rotation=(0, 0, 0, 1), scale=(1, 1, 1)):
        self.nodes.append({
            "name": name,
            "mesh": mesh_idx,
            "translation": [float(x) for x in translation],
            "rotation": [float(x) for x in rotation],
            "scale": [float(x) for x in scale],
        })

    def export(self, filepath):
        gltf = {
            "asset": {"version": "2.0", "generator": "Timo 3D Character Builder"},
            "scene": 0,
            "scenes": [{"name": "Timo_Scene", "nodes": list(range(len(self.nodes)))}],
            "nodes": self.nodes,
            "meshes": self.meshes,
            "materials": self.materials,
            "accessors": self.accessors,
            "bufferViews": self.bufferViews,
            "buffers": [{"byteLength": len(self.bin_data)}],
        }
        json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        rem = len(json_bytes) % 4
        if rem:
            json_bytes += b" " * (4 - rem)
        self._pad4()
        bin_bytes = bytes(self.bin_data)
        total = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
        with open(filepath, "wb") as f:
            f.write(struct.pack("<4sII", b"glTF", 2, total))
            f.write(struct.pack("<I4s", len(json_bytes), b"JSON"))
            f.write(json_bytes)
            f.write(struct.pack("<I4s", len(bin_bytes), b"BIN\x00"))
            f.write(bin_bytes)


def make_sphere(rx=1.0, ry=1.0, rz=1.0, segs=20, rings=14):
    verts, norms, indices = [], [], []
    for i in range(rings + 1):
        theta = np.pi * i / rings
        st, ct = np.sin(theta), np.cos(theta)
        for j in range(segs + 1):
            phi = 2 * np.pi * j / segs
            sp, cp = np.sin(phi), np.cos(phi)
            nx, ny, nz = st * cp, ct, st * sp
            verts.append([rx * nx, ry * ny, rz * nz])
            n = np.array([nx / rx, ny / ry, nz / rz])
            norms.append((n / (np.linalg.norm(n) + 1e-8)).tolist())
    for i in range(rings):
        for j in range(segs):
            a = i * (segs + 1) + j
            b = a + segs + 1
            indices.extend([a, a + 1, b, a + 1, b + 1, b])
    return verts, norms, indices


def make_cylinder(r_top=0.5, r_bot=0.5, h=1.0, segs=18):
    verts, norms, indices = [], [], []
    hh = h / 2.0
    for i in range(2):
        y, r = (-hh, r_bot) if i == 0 else (hh, r_top)
        for j in range(segs + 1):
            phi = 2 * np.pi * j / segs
            c, s = np.cos(phi), np.sin(phi)
            verts.append([r * c, y, r * s])
            norms.append([c, 0.0, s])
    for j in range(segs):
        a, b = j, j + segs + 1
        indices.extend([a, b, a + 1, a + 1, b, b + 1])
    tc = len(verts); verts.append([0, hh, 0]); norms.append([0, 1, 0])
    for j in range(segs + 1):
        phi = 2 * np.pi * j / segs
        verts.append([r_top * np.cos(phi), hh, r_top * np.sin(phi)]); norms.append([0, 1, 0])
    for j in range(segs):
        indices.extend([tc, tc + 2 + j, tc + 1 + j])
    bc = len(verts); verts.append([0, -hh, 0]); norms.append([0, -1, 0])
    for j in range(segs + 1):
        phi = 2 * np.pi * j / segs
        verts.append([r_bot * np.cos(phi), -hh, r_bot * np.sin(phi)]); norms.append([0, -1, 0])
    for j in range(segs):
        indices.extend([bc, bc + 1 + j, bc + 2 + j])
    return verts, norms, indices


def make_box(sx=1.0, sy=1.0, sz=1.0):
    hx, hy, hz = sx / 2.0, sy / 2.0, sz / 2.0
    faces = [
        ((0, 0, 1),  [(-hx,-hy,hz), (hx,-hy,hz), (hx,hy,hz), (-hx,hy,hz)]),
        ((0, 0, -1), [(hx,-hy,-hz), (-hx,-hy,-hz), (-hx,hy,-hz), (hx,hy,-hz)]),
        ((1, 0, 0),  [(hx,-hy,hz), (hx,-hy,-hz), (hx,hy,-hz), (hx,hy,hz)]),
        ((-1, 0, 0), [(-hx,-hy,-hz), (-hx,-hy,hz), (-hx,hy,hz), (-hx,hy,-hz)]),
        ((0, 1, 0),  [(-hx,hy,hz), (hx,hy,hz), (hx,hy,-hz), (-hx,hy,-hz)]),
        ((0, -1, 0), [(-hx,-hy,-hz), (hx,-hy,-hz), (hx,-hy,hz), (-hx,-hy,hz)]),
    ]
    verts, norms, indices = [], [], []
    for n, corners in faces:
        base = len(verts)
        for c in corners:
            verts.append(list(c)); norms.append(list(n))
        indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return verts, norms, indices


def make_gear(r_inner=0.045, r_root=0.08, r_outer=0.105, thickness=0.028, teeth=8):
    """Суцільна шестерня з отвором; вісь обертання — Z."""
    step = 2 * np.pi / teeth
    outer, inner = [], []
    for t in range(teeth):
        # западина -> вершина зубця -> вершина -> западина
        for frac, r in ((-0.30, r_root), (-0.17, r_outer), (0.17, r_outer), (0.30, r_root)):
            d = np.array([np.cos((t + frac) * step), np.sin((t + frac) * step)])
            outer.append(d * r)
            inner.append(d * r_inner)
    hz, count = thickness / 2.0, len(outer)
    verts, norms, indices = [], [], []

    def quad(corners, corner_normals):
        base = len(verts)
        verts.extend([list(c) for c in corners])
        norms.extend([list(n) for n in corner_normals])
        indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])

    for i in range(count):
        k = (i + 1) % count
        o0, o1, i0, i1 = outer[i], outer[k], inner[i], inner[k]
        quad([(*i0, hz), (*o0, hz), (*o1, hz), (*i1, hz)], [(0, 0, 1)] * 4)
        quad([(*i1, -hz), (*o1, -hz), (*o0, -hz), (*i0, -hz)], [(0, 0, -1)] * 4)
        e = (o1 - o0) / np.linalg.norm(o1 - o0)
        quad([(*o0, -hz), (*o1, -hz), (*o1, hz), (*o0, hz)], [(e[1], -e[0], 0)] * 4)
        n0, n1 = (*(-i0 / r_inner), 0), (*(-i1 / r_inner), 0)
        quad([(*i1, -hz), (*i0, -hz), (*i0, hz), (*i1, hz)], [n1, n0, n0, n1])
    return verts, norms, indices


def smooth_path(points, per_seg=6):
    """Плавна крива Catmull-Rom через задані точки."""
    p = np.asarray(points, dtype=float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        a, b_, c, d = p[i - 1], p[i], p[i + 1], p[i + 2]
        for t in np.arange(per_seg) / per_seg:
            out.append(0.5 * (2*b_ + (c - a)*t + (2*a - 5*b_ + 4*c - d)*t**2 + (3*b_ - a - 3*c + d)*t**3))
    out.append(p[-2])
    return np.array(out)


def _path_frames(path, width_axis):
    """Дотична T, вісь ширини W і нормаль N = W x T у кожній точці шляху."""
    tan = np.gradient(path, axis=0)
    tan /= np.linalg.norm(tan, axis=1, keepdims=True)
    w = np.asarray(width_axis, dtype=float) - tan * (tan @ np.asarray(width_axis, dtype=float))[:, None]
    w /= np.linalg.norm(w, axis=1, keepdims=True)
    return tan, w, np.cross(w, tan)


def make_ribbon(path, width_axis, width, thickness):
    """Стрічка прямокутного перерізу вздовж шляху (лямки, ремінець)."""
    path = np.asarray(path, dtype=float)
    tan, w, n = _path_frames(path, width_axis)
    W, N = w * width / 2.0, n * thickness / 2.0
    verts, norms, indices = [], [], []
    for p, q, nrm in ((N - W, N + W, n), (W - N, -W - N, -n), (N + W, W - N, w), (-N - W, N - W, -w)):
        base = len(verts)
        for i in range(len(path)):
            verts.extend([(path[i] + p[i]).tolist(), (path[i] + q[i]).tolist()])
            norms.extend([nrm[i].tolist()] * 2)
        for i in range(len(path) - 1):
            a = base + 2 * i
            indices.extend([a, a + 1, a + 2, a + 1, a + 3, a + 2])
    for i, sign in ((0, 1), (-1, -1)):
        base = len(verts)
        for sw, sn in ((-1, -1), (1, -1), (1, 1), (-1, 1))[::sign]:
            verts.append((path[i] + sw * W[i] + sn * N[i]).tolist())
            norms.append((-sign * tan[i]).tolist())
        indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return verts, norms, indices


def make_tube(path, radius, segs=10):
    """Трубка вздовж шляху з плавно закругленими кінцями."""
    path = np.asarray(path, dtype=float)
    tan, w, n = _path_frames(path, (0, 0, 1))
    caps = [(0, -np.cos(a), np.sin(a), -np.cos(a)) for a in np.linspace(0, np.pi / 2, 5)[:-1]]
    rows = [(0, off, r, nt) for _, off, r, nt in caps]
    rows += [(i, 0.0, 1.0, 0.0) for i in range(len(path))]
    rows += [(-1, -off, r, -nt) for _, off, r, nt in caps[::-1]]
    verts, norms, indices = [], [], []
    for i, off, r, nt in rows:
        for j in range(segs + 1):
            a = 2 * np.pi * j / segs
            d = n[i] * np.cos(a) + w[i] * np.sin(a)
            verts.append((path[i] + radius * (tan[i] * off + d * r)).tolist())
            norms.append((d * r + tan[i] * nt).tolist())
    for i in range(len(rows) - 1):
        for j in range(segs):
            a = i * (segs + 1) + j
            c = a + segs + 1
            indices.extend([a, a + 1, c, a + 1, c + 1, c])
    return verts, norms, indices


def quat_from_euler(rx, ry, rz):
    cx, sx = np.cos(rx/2), np.sin(rx/2)
    cy, sy = np.cos(ry/2), np.sin(ry/2)
    cz, sz = np.cos(rz/2), np.sin(rz/2)
    return (
        sx*cy*cz - cx*sy*sz,
        cx*sy*cz + sx*cy*sz,
        cx*cy*sz - sx*sy*cz,
        cx*cy*cz + sx*sy*sz,
    )


def quat_from_y_to(direction):
    """Поворот, що спрямовує вісь Y циліндра вздовж direction."""
    x, y, z = np.asarray(direction, dtype=float) / np.linalg.norm(direction)
    q = np.array([z, 0.0, -x, 1.0 + y])
    if np.linalg.norm(q) < 1e-6:
        return (1.0, 0.0, 0.0, 0.0)
    return tuple(q / np.linalg.norm(q))


def hex_to_rgba(h, a=1.0):
    h = h.lstrip("#")
    return tuple(((int(h[i:i+2], 16) / 255.0) ** 2.2) for i in (0, 2, 4)) + (a,)


b = GLBBuilder()
m_skin    = b.get_material("Skin", hex_to_rgba("#F2C2A2"), 0.0, 0.55)
m_hair    = b.get_material("GingerHair", hex_to_rgba("#8C3B1A"), 0.05, 0.65)
m_khaki   = b.get_material("KhakiOveralls", hex_to_rgba("#5C6B4D"), 0.0, 0.85)
m_mustard = b.get_material("MustardShirt", hex_to_rgba("#E0A92D"), 0.0, 0.8)
m_brown   = b.get_material("BrownBoots", hex_to_rgba("#4A3525"), 0.05, 0.65)
m_copper  = b.get_material("CopperRims", hex_to_rgba("#B87333"), 0.85, 0.25)
m_lens    = b.get_material("TurquoiseLens", hex_to_rgba("#4ECDC4"), 0.2, 0.1)
m_amber   = b.get_material("AmberEyes", hex_to_rgba("#D4881C"), 0.0, 0.15)
m_white   = b.get_material("EyeWhite", hex_to_rgba("#F5F5F0"), 0.0, 0.2)
m_pupil   = b.get_material("PupilDark", hex_to_rgba("#1A120B"), 0.0, 0.1)
m_brass   = b.get_material("BrassGear", hex_to_rgba("#CFA240"), 0.9, 0.22)
m_leather = b.get_material("GoggleStrap", hex_to_rgba("#3B281B"), 0.0, 0.75)
m_mouth   = b.get_material("Mouth", hex_to_rgba("#8A3F36"), 0.0, 0.6)

sph = lambda name, rx, ry, rz, pos, mat, rot=(0,0,0): b.add_node(name, b.add_mesh(name, *make_sphere(rx,ry,rz), mat), pos, quat_from_euler(*rot))
cyl = lambda name, rt, rb, h, pos, mat, rot=(0,0,0): b.add_node(name, b.add_mesh(name, *make_cylinder(rt,rb,h), mat), pos, quat_from_euler(*rot))
box = lambda name, sx, sy, sz, pos, mat, rot=(0,0,0): b.add_node(name, b.add_mesh(name, *make_box(sx,sy,sz), mat), pos, quat_from_euler(*rot))
raw = lambda name, geo, mat, pos=(0,0,0), rot=(0,0,0): b.add_node(name, b.add_mesh(name, *geo, mat), pos, quat_from_euler(*rot))


def limb(name, start, end, r_start, r_end, mat):
    """Циліндр від точки start до точки end."""
    p0, p1 = np.asarray(start, dtype=float), np.asarray(end, dtype=float)
    mesh = b.add_mesh(name, *make_cylinder(r_end, r_start, np.linalg.norm(p1 - p0)), mat)
    b.add_node(name, mesh, (p0 + p1) / 2, quat_from_y_to(p1 - p0))


# Голова, вуха, ніс, очі, брови
sph("Head", 0.34, 0.31, 0.31, (0, 1.38, 0), m_skin)
sph("Ear_L", 0.065, 0.075, 0.045, (-0.33, 1.36, -0.02), m_skin)
sph("Ear_R", 0.065, 0.075, 0.045, (0.33, 1.36, -0.02), m_skin)
sph("Nose", 0.052, 0.042, 0.055, (0, 1.33, 0.30), m_skin)
for s, sx in [("L", -0.12), ("R", 0.12)]:
    sph(f"EyeWhite_{s}", 0.075, 0.082, 0.05, (sx, 1.39, 0.255), m_white)
    sph(f"Iris_{s}", 0.046, 0.05, 0.03, (sx, 1.39, 0.285), m_amber)
    sph(f"Pupil_{s}", 0.026, 0.028, 0.02, (sx, 1.39, 0.302), m_pupil)
box("Brow_L", 0.11, 0.026, 0.03, (-0.12, 1.505, 0.262), m_hair, (0, -0.4, 0.12))
box("Brow_R", 0.11, 0.026, 0.03, (0.12, 1.505, 0.262), m_hair, (0, 0.4, -0.12))

# Усмішка лежить на поверхні голови
smile = []
for x in np.linspace(-0.085, 0.085, 17):
    y = 1.225 + 0.035 * (x / 0.085) ** 2
    smile.append((x, y, 0.31 * np.sqrt(1 - (x / 0.34) ** 2 - ((y - 1.38) / 0.31) ** 2)))
raw("Mouth", make_tube(smile, 0.011), m_mouth)

# Кучеряве волосся
HAIR = [
    (0.0, 1.62, -0.03, 0.26, 0.18, 0.24), (-0.20, 1.58, -0.05, 0.17, 0.15, 0.17),
    (0.20, 1.58, -0.05, 0.17, 0.15, 0.17), (-0.28, 1.48, -0.10, 0.13, 0.13, 0.13),
    (0.28, 1.48, -0.10, 0.13, 0.13, 0.13), (0.0, 1.50, -0.22, 0.24, 0.22, 0.15),
    (-0.14, 1.66, 0.08, 0.12, 0.11, 0.12), (0.14, 1.67, 0.07, 0.13, 0.11, 0.12),
    (0.0, 1.69, 0.12, 0.12, 0.10, 0.11), (-0.08, 1.59, 0.21, 0.09, 0.06, 0.08),
    (0.08, 1.60, 0.22, 0.08, 0.06, 0.07),
]
for i, (x, y, z, rx, ry, rz) in enumerate(HAIR):
    sph(f"Hair_{i}", rx, ry, rz, (x, y, z), m_hair)

# Авіаторські окуляри на лобі; ремінець іде від оправ навколо потилиці
GOGGLE_Y = 1.665


def strap_path(width=0.06, gap=0.009, slope=0.12, end=(0.19, 0.25), count=61):
    """Ремінець, натягнутий по опуклому контуру волосся, трохи нижчий на потилиці."""
    height = lambda z: GOGGLE_Y + slope * (z - end[1])
    pts = [[(end[0], end[1]), (-end[0], end[1])]]
    for cx, cy, cz, rx, ry, rz in HAIR + [(0, 1.38, 0, 0.34, 0.31, 0.31)]:
        v = np.array(make_sphere(rx, ry, rz, segs=72, rings=72)[0]) + (cx, cy, cz)
        pts.append(v[np.abs(v[:, 1] - height(v[:, 2])) <= width / 2][:, [0, 2]])
    pts = np.vstack(pts)
    theta = np.linspace(0, 2 * np.pi, 360, endpoint=False)
    support = (pts @ np.stack([np.cos(theta), np.sin(theta)])).max(axis=0) + gap
    a0 = np.arctan2(end[1], end[0])
    path = []
    for phi in np.linspace(np.pi - a0, 2 * np.pi + a0, count):
        c = np.cos(theta - phi)
        r = (support[c > 0.05] / c[c > 0.05]).min()
        x, z = r * np.cos(phi), r * np.sin(phi)
        path.append((x, height(z), z))
    return path


raw("GoggleStrap", make_ribbon(strap_path(), (0, 1, 0), 0.06, 0.016), m_leather)
for s, sx in [("L", -0.115), ("R", 0.115)]:
    cyl(f"GoggleRim_{s}", 0.095, 0.095, 0.08, (sx, GOGGLE_Y, 0.26), m_copper, (np.pi/2 - 0.15, 0, 0))
    cyl(f"GoggleLens_{s}", 0.074, 0.074, 0.086, (sx, GOGGLE_Y, 0.265), m_lens, (np.pi/2 - 0.15, 0, 0))
box("GoggleBridge", 0.08, 0.035, 0.04, (0, GOGGLE_Y, 0.275), m_copper)

# Тулуб і комбінезон
cyl("Neck", 0.085, 0.095, 0.12, (0, 1.07, 0), m_skin)
cyl("ShirtTorso", 0.20, 0.21, 0.42, (0, 0.84, 0), m_mustard)
cyl("OverallsWaist", 0.225, 0.22, 0.22, (0, 0.62, 0), m_khaki)
box("OverallsBib", 0.28, 0.28, 0.06, (0, 0.82, 0.18), m_khaki)
box("BibPocket", 0.14, 0.12, 0.03, (0, 0.83, 0.215), m_khaki)
for s, k in [("L", -1), ("R", 1)]:
    # Від нагрудника через плече до пояса на спині
    raw(f"Strap_{s}", make_ribbon(smooth_path([
        (k*0.110, 0.90, 0.215), (k*0.112, 0.97, 0.212), (k*0.118, 1.035, 0.180), (k*0.125, 1.062, 0.120),
        (k*0.125, 1.064, 0.0), (k*0.125, 1.062, -0.120), (k*0.118, 1.030, -0.180), (k*0.105, 0.95, -0.195),
        (k*0.085, 0.70, -0.205),
    ]), (1, 0, 0), 0.055, 0.02), m_khaki)
    cyl(f"Button_{s}", 0.022, 0.022, 0.025, (k*0.110, 0.93, 0.225), m_copper, (np.pi/2, 0, 0))
box("Pocket_L", 0.10, 0.14, 0.12, (-0.23, 0.60, 0.04), m_khaki)
box("Pocket_R", 0.10, 0.14, 0.12, (0.23, 0.60, 0.04), m_khaki)

# Руки (плече -> лікоть -> кисть) та латунна шестерня
for s, shoulder, elbow, hand in [
    ("L", (-0.205, 0.965, 0.0), (-0.305, 0.80, 0.01), (-0.325, 0.62, 0.05)),
    ("R", (0.205, 0.965, 0.0), (0.345, 0.835, 0.05), (0.48, 0.98, 0.15)),
]:
    sleeve_end = np.asarray(shoulder) + 0.9 * (np.asarray(elbow) - np.asarray(shoulder))
    sph(f"Shoulder_{s}", 0.08, 0.08, 0.08, shoulder, m_mustard)
    limb(f"Sleeve_{s}", shoulder, sleeve_end, 0.08, 0.085, m_mustard)
    sph(f"Elbow_{s}", 0.058, 0.058, 0.058, elbow, m_skin)
    limb(f"Arm_{s}", elbow, hand, 0.058, 0.050, m_skin)
    sph(f"Hand_{s}", 0.062, 0.062, 0.052, hand, m_skin)
raw("BrassGear", make_gear(), m_brass, (0.50, 1.09, 0.16), (0.1, 0.2, 0.0))

# Ноги та черевики
for s, sx in [("L", -0.115), ("R", 0.115)]:
    cyl(f"Leg_{s}", 0.095, 0.09, 0.36, (sx, 0.37, 0), m_khaki)
    cyl(f"Cuff_{s}", 0.105, 0.105, 0.06, (sx, 0.20, 0), m_khaki)
    cyl(f"BootAnkle_{s}", 0.088, 0.095, 0.15, (sx, 0.11, 0), m_brown)
    box(f"BootFoot_{s}", 0.14, 0.09, 0.24, (sx, 0.05, 0.05), m_brown)

b.export("timo_character.glb")
print("Збережено: timo_character.glb")
