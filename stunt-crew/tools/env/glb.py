"""Minimal GLB writer: one node per mesh, named '<group>__<material>', no textures or node transforms."""
import json, struct, numpy as np
def tris(F):
    T = []
    for q in F:
        for i in range(1, len(q)-1): T.append((q[0], q[i], q[i+1]))
    return np.array(T, 'u4')
def yup(a): return np.stack([a[:,0], a[:,2], -a[:,1]], 1)
def write(path, meshes):
    """meshes: [(name, material, {attr: array}, faces)] with positions/normals in Blender axes."""
    blob, views, acc, ms, nodes, mats = b'', [], [], [], [], []
    def add(a, target, typ, comp, mm=False):
        nonlocal blob; d = a.tobytes(); views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(d), target=target)); blob += d + b'\0'*(-len(d) % 4)
        x = dict(bufferView=len(views)-1, componentType=comp, count=a.size if typ == 'SCALAR' else len(a), type=typ)
        if mm: x.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        acc.append(x); return len(acc)-1
    for name, mat, at, f in meshes:
        if mat not in mats: mats.append(mat)
        A = {}
        for k, v in at.items():
            v = yup(v) if k in ('POSITION','NORMAL') else v
            A[k] = add(np.ascontiguousarray(v, 'f4'), 34962, {2:'VEC2',3:'VEC3',4:'VEC4'}[v.shape[1]], 5126, k == 'POSITION')
        T = tris(f) if not isinstance(f, np.ndarray) else f.astype('u4')
        ms.append(dict(name=name, primitives=[dict(attributes=A, indices=add(T.ravel(), 34963, 'SCALAR', 5125), material=mats.index(mat))])); nodes.append(dict(name=name, mesh=len(ms)-1))
    j = dict(asset=dict(version='2.0', generator='stunt-crew'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=ms, materials=[dict(name=m) for m in mats], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(blob))])
    J = json.dumps(j, separators=(',',':')).encode(); J += b' '*(-len(J) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(J)+len(blob)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(blob), 0x004E4942) + blob)
