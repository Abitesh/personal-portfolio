"""Reproduce the quality-first Day 5.2D private runtime pack from the exact seven sources.

Requires numpy and scipy only for optional offline preparation; no new application dependencies.
Run in a Python environment containing those libraries. The original source files are read-only.
All authored joint directions are source-coordinate measurements; do not apply them to another rig.
Oikawa has no original skin. The offline spatial weight field articulates 15 transforms and bakes
positions/normals back to the original mesh nodes; UVs, topology and original materials remain.
Spider-Man and Midoriya retain their original skeletons and authored bone rotations.
"""
import argparse
import json
import struct
import pathlib
import numpy as np
import hashlib
from scipy.spatial.transform import Rotation as R

class GLB:

    def __init__(self, path):
        self.path = pathlib.Path(path)
        raw = self.path.read_bytes()
        n = struct.unpack_from('<I', raw, 12)[0]
        self.d = json.loads(raw[20:20 + n])
        self.b = bytearray(raw[28 + n:])
        self.nodes = self.d['nodes']
        self.parent = {c: i for i, n in enumerate(self.nodes) for c in n.get('children', [])}

    def acc(self, i):
        a = self.d['accessors'][i]
        v = self.d['bufferViews'][a['bufferView']]
        dt = np.dtype({5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']])
        k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        return np.ndarray((a['count'], k), dt, self.b, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride', dt.itemsize * k), dt.itemsize)).copy()

    def local(self, i):
        n = self.nodes[i]
        m = np.eye(4)
        if 'matrix' in n:
            return np.array(n['matrix']).reshape(4, 4).T
        m[:3, :3] = R.from_quat(n.get('rotation', [0, 0, 0, 1])).as_matrix() @ np.diag(n.get('scale', [1, 1, 1]))
        m[:3, 3] = n.get('translation', [0, 0, 0])
        return m

    def worlds(self):
        w = {}

        def calc(i):
            if i not in w:
                w[i] = (calc(self.parent[i]) if i in self.parent else np.eye(4)) @ self.local(i)
            return w[i]
        return [calc(i) for i in range(len(self.nodes))]

    def geom(self):
        w = self.worlds()
        for i, n in enumerate(self.nodes):
            if 'mesh' not in n:
                continue
            for pr in self.d['meshes'][n['mesh']]['primitives']:
                a = pr['attributes']
                p = self.acc(a['POSITION'])
                nor = self.acc(a['NORMAL']) if 'NORMAL' in a else np.zeros_like(p)
                pp = np.c_[p, np.ones(len(p))]
                nn = np.c_[nor, np.zeros(len(p))]
                if 'skin' in n:
                    sk = self.d['skins'][n['skin']]
                    ib = self.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
                    mat = np.array([w[j] for j in sk['joints']]) @ ib
                    joints = self.acc(a['JOINTS_0'])
                    weights = self.acc(a['WEIGHTS_0']).astype(float)
                    weights /= np.maximum(weights.sum(1, keepdims=True), 1e-10)
                    p = np.einsum('nkj,nkij,nk->ni', np.broadcast_to(pp[:, None, :], (len(p), 4, 4)), mat[joints], weights)[:, :3]
                    nor = np.einsum('nkj,nkij,nk->ni', np.broadcast_to(nn[:, None, :], (len(p), 4, 4)), mat[joints], weights)[:, :3]
                else:
                    p = (pp @ w[i].T)[:, :3]
                    nor = (nn @ np.linalg.inv(w[i]))[:, :3]
                yield (i, pr, p, nor / np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-09))

    def set_world_rotation(self, i, rot):
        w = self.worlds()
        parent = w[self.parent[i]] if i in self.parent else np.eye(4)
        m = self.local(i)
        m[:3, :3] = np.linalg.solve(parent[:3, :3], rot @ w[i][:3, :3])
        n = self.nodes[i]
        n.pop('matrix', None)
        n['rotation'] = R.from_matrix(m[:3, :3] / np.linalg.norm(m[:3, :3], axis=0)).as_quat().tolist()
        n['translation'] = m[:3, 3].tolist()
        n['scale'] = np.linalg.norm(m[:3, :3], axis=0).tolist()

    def aim(self, i, j, direction):
        w = self.worlds()
        a = w[j][:3, 3] - w[i][:3, 3]
        a /= np.linalg.norm(a)
        b = np.asarray(direction, float)
        b /= np.linalg.norm(b)
        cross = np.cross(a, b)
        dot = np.clip(a @ b, -1, 1)
        norm = np.linalg.norm(cross)
        if norm < 1e-08:
            if dot > 0:
                return
            cross = np.cross(a, [1, 0, 0] if abs(a[0]) < 0.8 else [0, 1, 0])
            norm = np.linalg.norm(cross)
        self.set_world_rotation(i, R.from_rotvec(cross / norm * np.arccos(dot)).as_matrix())

    def append(self, arr, typ, component=5126, target=None):
        arr = np.ascontiguousarray(arr)
        self.b.extend(b'\x00' * (-len(self.b) % 4))
        v = {'buffer': 0, 'byteOffset': len(self.b), 'byteLength': arr.nbytes}
        if target:
            v['target'] = target
        self.b.extend(arr.tobytes())
        views = self.d['bufferViews']
        views.append(v)
        a = {'bufferView': len(views) - 1, 'componentType': component, 'count': len(arr), 'type': typ}
        if typ == 'VEC3' and target == 34962:
            a.update(min=arr.min(0).tolist(), max=arr.max(0).tolist())
        self.d['accessors'].append(a)
        return len(self.d['accessors']) - 1

    def save(self, path):
        self.d['buffers'][0]['byteLength'] = len(self.b)
        j = json.dumps(self.d, separators=(',', ':')).encode()
        j += b' ' * (-len(j) % 4)
        b = self.b + b'\x00' * (-len(self.b) % 4)
        pathlib.Path(path).write_bytes(struct.pack('<4sIIII', b'glTF', 2, 28 + len(j) + len(b), len(j), 1313821514) + j + struct.pack('<II', len(b), 5130562) + b)

    def bounds(self):
        g = list(self.geom())
        return (np.min([p.min(0) for _, _, p, _ in g], axis=0), np.max([p.max(0) for _, _, p, _ in g], axis=0))

def src(role, name):
    return GLB(BASE / role / name)

def unit(v):
    return np.asarray(v, float) / np.linalg.norm(v)

def rot_between(a, b):
    a, b = (unit(a), unit(b))
    c = np.cross(a, b)
    s = np.linalg.norm(c)
    d = np.clip(a @ b, -1, 1)
    if s < 1e-08:
        return np.eye(3) if d > 0 else R.from_rotvec(unit(np.cross(a, [0, 1, 0] if abs(a[1]) < 0.9 else [1, 0, 0])) * np.pi).as_matrix()
    return R.from_rotvec(c / s * np.arccos(d)).as_matrix()

def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)

def mat_at(p, q, r):
    m = np.eye(4)
    m[:3, :3] = r
    m[:3, 3] = q - r @ p
    return m

def oikawa(g):
    c = np.array([-0.203, 0, 0.25])
    hip = c + [0, -0.56, 0]
    waist = c + [0, -0.4, 0]
    neck = c + [0, 0.075, -0.025]
    pelvis = R.from_euler('y', -8, degrees=True).as_matrix()
    chest = R.from_euler('zyx', [16, 18, -9], degrees=True).as_matrix()
    mats = [mat_at(hip, hip, pelvis), mat_at(hip, hip, chest)]
    headR = R.from_euler('zyx', [4, 36, -22], degrees=True).as_matrix()
    neckNew = (mats[1] @ np.r_[neck, 1])[:3]
    mats.append(mat_at(neck, neckNew, headR))
    for side in [1, -1]:
        shoulder = c + [side * 0.168, -0.055, -0.035]
        elbow = c + [side * 0.326, -0.275, -0.025]
        wrist = c + [side * 0.436, -0.452, -0.005]
        palm = c + [side * 0.486, -0.54, 0.025]
        newS = (mats[1] @ np.r_[shoulder, 1])[:3]
        upperD = unit([0.75, 0.58, 0.1] if side == 1 else [-0.92, -0.34, -0.18])
        upperR = rot_between(chest @ (elbow - shoulder), upperD) @ chest
        newE = newS + upperR @ (elbow - shoulder)
        lowerD = unit([0.58, 0.81, 0.1] if side == 1 else [0.32, 0.93, 0.16])
        lowerR = rot_between(upperR @ (wrist - elbow), lowerD) @ upperR
        newW = newE + lowerR @ (wrist - elbow)
        handD = unit([0.4, 0.88, 0.18] if side == 1 else [0.75, -0.38, 0.47])
        handR = rot_between(lowerR @ (palm - wrist), handD) @ lowerR
        mats.extend([mat_at(shoulder, newS, upperR), mat_at(elbow, newE, lowerR), mat_at(wrist, newW, handR)])
    for side in [1, -1]:
        h = c + [side * 0.092, -0.555, 0]
        k = c + [side * 0.105, -0.948, 0.005]
        a = c + [side * 0.1, -1.335, -0.006]
        toe = c + [side * 0.1, -1.41, 0.15]
        newH = (mats[0] @ np.r_[h, 1])[:3]
        thighD = unit([0.12, -0.96, 0.23] if side == 1 else [-0.35, -0.83, -0.43])
        thighR = rot_between(pelvis @ (k - h), thighD) @ pelvis
        newK = newH + thighR @ (k - h)
        calfD = unit([-0.56, 0.17, -0.81] if side == 1 else [-0.23, 0.68, -0.69])
        calfR = rot_between(thighR @ (a - k), calfD) @ thighR
        newA = newK + calfR @ (a - k)
        footD = unit([-0.25, -0.92, 0.31] if side == 1 else [-0.36, 0.28, -0.89])
        footR = rot_between(calfR @ (toe - a), footD) @ calfR
        mats.extend([mat_at(h, newH, thighR), mat_at(k, newK, calfR), mat_at(a, newA, footR)])
    mats = np.array(mats)
    for i, pr, p, n in list(g.geom()):
        x = p[:, 0] - c[0]
        y = p[:, 1]
        w = np.zeros((len(p), 15))
        torso = smooth((y + 0.61) / 0.29)
        w[:, 0] = 1 - torso
        w[:, 1] = torso
        head = smooth((y - 0.025) / 0.105)
        w[:, :2] *= 1 - head[:, None]
        w[:, 2] = head
        if i in [10, 11, 13]:
            w[:] = 0
            w[:, 2] = 1
        else:
            for si, side in enumerate([1, -1]):
                sx = x * side
                arm = smooth((sx - 0.135) / 0.115) * smooth((y + 0.68) / 0.05) * (1 - smooth((y - 0.025) / 0.085)) * np.maximum(smooth((y + 0.32) / 0.13), smooth((sx - 0.22) / 0.06))
                if i in [5, 15]:
                    arm *= 0
                upper = 1 - smooth((sx - 0.285) / 0.08)
                hand = smooth((sx - 0.414) / 0.058)
                lower = (1 - upper) * (1 - hand)
                w *= 1 - arm[:, None]
                w[:, 3 + si * 3] = arm * upper
                w[:, 4 + si * 3] = arm * lower
                w[:, 5 + si * 3] = arm * (1 - upper) * hand
                leg = (sx > 0) * smooth((-y - 0.545) / 0.15) * (1 - smooth((sx - 0.21) / 0.06))
                knee = smooth((-y - 0.897) / 0.104)
                foot = smooth((-y - 1.285) / 0.08)
                w *= 1 - leg[:, None]
                w[:, 9 + si * 3] = leg * (1 - knee)
                w[:, 10 + si * 3] = leg * knee * (1 - foot)
                w[:, 11 + si * 3] = leg * knee * foot
        w /= w.sum(1, keepdims=True)
        pp = np.c_[p, np.ones(len(p))]
        nn = np.c_[n, np.zeros(len(p))]
        pnew = np.einsum('nj,bkj,nb->nk', pp, mats, w)[:, :3]
        nnew = np.einsum('nj,bkj,nb->nk', nn, mats, w)[:, :3]
        nnew /= np.maximum(np.linalg.norm(nnew, axis=1, keepdims=True), 1e-10)
        wm = g.worlds()[i]
        inv = np.linalg.inv(wm)
        loc = (np.c_[pnew, np.ones(len(pnew))] @ inv.T)[:, :3]
        ln = nnew @ wm[:3, :3]
        ln /= np.maximum(np.linalg.norm(ln, axis=1, keepdims=True), 1e-10)
        a = pr['attributes']
        a['POSITION'] = g.append(loc.astype('<f4'), 'VEC3', target=34962)
        a['NORMAL'] = g.append(ln.astype('<f4'), 'VEC3', target=34962)
        a.pop('TANGENT', None)
    g.d['asset']['extras']['derivative'] = 'Offline articulated spatial-weight deformation; original materials and UVs preserved; static pose.'
    return g

def spiderman(g):
    for hip, knee, ankle, toe, s in [(323, 324, 338, 340, 1), (366, 367, 381, 383, -1)]:
        g.aim(hip, knee, [s * 0.13, -0.13, 0.98])
        g.aim(knee, ankle, [s * 0.02, -1, 0.12])
        original = GLB(g.path).worlds()[ankle][:3, :3]
        current = g.worlds()[ankle][:3, :3]
        g.set_world_rotation(ankle, original @ np.linalg.inv(current))
    for shoulder, elbow, hand, s in [(14, 15, 16, 1), (105, 106, 107, -1)]:
        g.aim(shoulder, elbow, [s * 0.14, -0.94, 0.33])
        g.aim(elbow, hand, [-s * 0.22, 0.19, 0.97])
    g.set_world_rotation(8, R.from_euler('x', 8, degrees=True).as_matrix())
    g.set_world_rotation(197, R.from_euler('x', -5, degrees=True).as_matrix())
    return g

def midoriya(g):
    for sh, el, ha, s in [(30, 31, 32, 1), (42, 43, 44, -1)]:
        g.aim(sh, el, [s * 0.12, -0.94, 0.33])
        g.aim(el, ha, [-s * 0.28, 0.14, 0.93])
    g.set_world_rotation(27, R.from_euler('x', 12, degrees=True).as_matrix())
    g.d.pop('animations', None)
    return g

def root_transform(g, scale=1, angle=0, offset=(0, 0, 0), center=True, ground=True):
    rot = R.from_euler('y', angle, degrees=True).as_matrix()
    v = np.concatenate([p @ rot.T * scale for _, _, p, _ in g.geom()])
    mn = v.min(0)
    mx = v.max(0)
    t = np.array(offset, float)
    if center:
        t -= np.array([(mn[0] + mx[0]) / 2, 0, (mn[2] + mx[2]) / 2])
    if ground:
        t[1] -= mn[1]
    sc = g.d['scenes'][g.d.get('scene', 0)]
    children = sc['nodes']
    sc['nodes'] = [len(g.nodes)]
    g.nodes.append({'name': 'Miniature placement', 'children': children, 'scale': [scale] * 3, 'rotation': R.from_matrix(rot).as_quat().tolist(), 'translation': t.tolist()})
    g.parent = {c: i for i, n in enumerate(g.nodes) for c in n.get('children', [])}
    return g

def write(g, name):
    g.d.pop('animations', None)
    g.save(OUT / (name + '.glb'))
    return GLB(OUT / (name + '.glb'))

def exact_place(g, scale, angle, translation):
    return root_transform(g, scale, angle, translation, False, False)

def compact(g):
    g.d.pop('animations', None)
    refs = []
    for m in g.d['meshes']:
        for p in m['primitives']:
            refs.extend(p['attributes'].values())
            refs.extend([p['indices']] if 'indices' in p else [])
            for t in p.get('targets', []):
                refs.extend(t.values())
    for sk in g.d.get('skins', []):
        if 'inverseBindMatrices' in sk:
            refs.append(sk['inverseBindMatrices'])
    ids = sorted(set(refs))
    mapping = {a: i for i, a in enumerate(ids)}
    g.d['accessors'] = [g.d['accessors'][i] for i in ids]
    for m in g.d['meshes']:
        for p in m['primitives']:
            p['attributes'] = {k: mapping[v] for k, v in p['attributes'].items()}
            if 'indices' in p:
                p['indices'] = mapping[p['indices']]
            if 'targets' in p:
                p['targets'] = [{k: mapping[v] for k, v in t.items()} for t in p['targets']]
    for sk in g.d.get('skins', []):
        if 'inverseBindMatrices' in sk:
            sk['inverseBindMatrices'] = mapping[sk['inverseBindMatrices']]
    objects = g.d['accessors'] + g.d.get('images', [])
    ids = sorted(set((o['bufferView'] for o in objects)))
    mapping = {a: i for i, a in enumerate(ids)}
    old = g.d['bufferViews']
    new = []
    b = bytearray()
    for i in ids:
        v = dict(old[i])
        off = v.get('byteOffset', 0)
        b.extend(b'\x00' * (-len(b) % 4))
        v['byteOffset'] = len(b)
        b.extend(g.b[off:off + v['byteLength']])
        new.append(v)
    for o in objects:
        o['bufferView'] = mapping[o['bufferView']]
    g.d['bufferViews'] = new
    g.b = b
    return g

def drop_mesh_node(g, i):
    g.nodes[i].pop('mesh', None)
    ids = sorted(set((n['mesh'] for n in g.nodes if 'mesh' in n)))
    mapping = {a: j for j, a in enumerate(ids)}
    g.d['meshes'] = [g.d['meshes'][i] for i in ids]
    for n in g.nodes:
        if 'mesh' in n:
            n['mesh'] = mapping[n['mesh']]
    return g

def prepare_all():
    OUT.mkdir(exist_ok=True)
    s = spiderman(src('editor', 'black_suited_spider_man.glb'))
    t = drop_mesh_node(src('editor', 'editing_table_design.glb'), 9)
    c = src('editor', 'leather_lounge_chair_lowpoly.glb')
    exact_place(s, 1, 0, [0, -s.bounds()[0][1], 0])
    exact_place(t, 1, 180, [0, 0, 0])
    exact_place(c, 0.51, 0, [0, 0.51 * 1.75162369, -0.18])
    angle = 92
    scale = 0.205
    rotation = R.from_euler('y', angle, degrees=True).as_matrix()
    q = np.concatenate([p @ rotation.T * scale for g in [s, t, c] for _, _, p, _ in g.geom()])
    mid = (q.min(0) + q.max(0)) / 2
    offset = [-mid[0], 0, -mid[2]]
    for g in [s, t, c]:
        exact_place(g, scale, angle, offset)
    m = midoriya(src('designer', 'midoriya_rigged_hatchxr.glb'))
    root_transform(m, 0.193, 0, [0, 0, -0.06], False, True)
    mech = src('developer', 'pelter_-_artillery_mech.glb')
    root_transform(mech, 0.6 / 7.8155, 160, [-0.095, 0, -0.025])
    robot = src('developer', 'kawaii__cute_flying_robot.glb')
    root_transform(robot, 0.205 / 1.581285, 0, [0.24, 0.06, 0.145])
    o = oikawa(src('volleyball', 'toru_oikawa_haikyuu.glb'))
    root_transform(o, 0.66 / (o.bounds()[1][1] - o.bounds()[0][1]), -8, [0, 0.065, 0])
    assets = [('editor-spiderman-seated', s), ('editor-workstation', t), ('editor-chair', c), ('designer-midoriya', m), ('developer-mech', mech), ('developer-robot', robot), ('volleyball-oikawa-posed', o)]
    for name, g in assets:
        compact(g)
        write(g, name)
        print(name, g.bounds(), flush=True)
    return assets

SOURCES = {'editor-spiderman-seated': 'editor/black_suited_spider_man.glb', 'editor-workstation': 'editor/editing_table_design.glb', 'editor-chair': 'editor/leather_lounge_chair_lowpoly.glb', 'designer-midoriya': 'designer/midoriya_rigged_hatchxr.glb', 'developer-mech': 'developer/pelter_-_artillery_mech.glb', 'developer-robot': 'developer/kawaii__cute_flying_robot.glb', 'volleyball-oikawa-posed': 'volleyball/toru_oikawa_haikyuu.glb'}
SOURCE_HASHES = {'editor/black_suited_spider_man.glb': 'eb90afcdc0fdfe24b73d6845b0569f2894377594b51d068a6c17baa5bbfa36db', 'editor/editing_table_design.glb': 'e9406762cfdd34f8945513834f46f4e02e377587ce638401f30e4e065fd8b537', 'editor/leather_lounge_chair_lowpoly.glb': '8ded86c9991945be905b4554880805d6eb7914c6d3e7367c09fa2463b524d57f', 'designer/midoriya_rigged_hatchxr.glb': 'd359f92edf3140ae16a3a80120657713740a290aaab14140b0870492aedb8b9f', 'developer/pelter_-_artillery_mech.glb': 'a4a56cff8a6d0c3c292ec3b3440d8570214be59928ccfb21c2699531eec340be', 'developer/kawaii__cute_flying_robot.glb': 'c1d556cac9bdb50e6e16e4f651370425502a11f61669b558f4768fc1da7f3fe5', 'volleyball/toru_oikawa_haikyuu.glb': '6db076310a62fb801b09139ec92dda6c8c0d40159b86c0a8c664d94512edbeb3'}


def main():
    global BASE, OUT
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=pathlib.Path, default=pathlib.Path(__file__).resolve().parents[2])
    parser.add_argument('--output', type=pathlib.Path, required=True, help='A new directory below private-assets')
    args = parser.parse_args()
    BASE = args.root.resolve() / 'private-assets'
    OUT = args.output.resolve()
    if not OUT.is_relative_to(BASE) or OUT == BASE or OUT.exists():
        parser.error('Output must be a new directory inside the private asset tree.')
    for rel, expected in SOURCE_HASHES.items():
        path = BASE / rel
        if path.resolve() != path or not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            parser.error('Unexpected or missing source: ' + rel)
    OUT.mkdir(parents=True)
    prepare_all()
    rows = []
    for ident, rel in SOURCES.items():
        path = OUT / (ident + '.glb')
        rows.append({'id': ident, 'file': path.name, 'source': rel,
                     'source_sha256': SOURCE_HASHES[rel], 'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
                     'bytes': path.stat().st_size})
        if hashlib.sha256((BASE / rel).read_bytes()).hexdigest() != SOURCE_HASHES[rel]:
            raise RuntimeError('Source changed unexpectedly: ' + rel)
    (OUT / 'manifest.json').write_text(json.dumps({'version': 1, 'review_only': True, 'models': rows}, indent=2) + '\n')
    print('Prepared seven review-only derivatives in', OUT)


if __name__ == '__main__':
    main()
