"""Small modelling kit: chamfered boxes, sweeps, lathes and sheets that write straight into
per-material vertex buffers. Every hard edge gets a real chamfer so it catches light.

Coordinates are Blender's (Z up, metres). UV0 is always metric (1 unit = 1 m)."""
import math, json, random
import numpy as np

random.seed(7)

def rotz(a): c, s = math.cos(a), math.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1.0]])
def rotx(a): c, s = math.cos(a), math.sin(a); return np.array([[1.0,0,0],[0,c,-s],[0,s,c]])
def roty(a): c, s = math.cos(a), math.sin(a); return np.array([[c,0,s],[0,1.0,0],[-s,0,c]])
def norm(v): v = np.asarray(v, float); l = np.linalg.norm(v); return v / l if l > 1e-12 else v

class Buf:
    def __init__(s): s.v, s.n, s.uv, s.f, s.l, s.count = [], [], [], [], [], 0
    def add(s, v, n, uv, f, l=None):
        s.l.append(np.zeros((len(v),3)) if l is None else np.asarray(l, float))
        s.v.append(v); s.n.append(n); s.uv.append(uv)
        s.f.extend([tuple(i + s.count for i in q) for q in f]); s.count += len(v)

class Kit:
    """grp 'vc' = lighting baked per vertex (props, structure); 'lm' = baked to the lightmap (big surfaces)."""
    def __init__(s):
        s.bufs, s.cols, s.R, s.T, s.stack, s.grp, s.seg, s.charts = {}, [], np.eye(3), np.zeros(3), [], 'vc', 1.0, []
    # transforms -----------------------------------------------------------------
    def push(s, t=(0,0,0), rz=0, rx=0, ry=0, R=None):
        s.stack.append((s.R, s.T)); M = rotz(rz) @ roty(ry) @ rotx(rx) if R is None else R
        s.T = s.T + s.R @ np.array(t, float); s.R = s.R @ M; return s
    def pop(s): s.R, s.T = s.stack.pop()
    def __enter__(s): return s
    def __exit__(s, *a): s.pop()
    def at(s, x=0, y=0, z=0, rz=0, rx=0, ry=0): return s.push((x,y,z), rz, rx, ry)
    def chart(s, w, h, scale=1.0):
        """Reserve a w x h metre rectangle in the lightmap."""
        s.charts.append((w, h, scale)); return len(s.charts)-1
    def emit(s, mat, v, n, uv, f, grp=None, l=None, raw=False):
        b = s.bufs.setdefault((grp or s.grp, mat), Buf())
        off = np.array([random.random()*4, random.random()*4]) if uv is not None and not raw else 0
        v = np.asarray(v, float); n = np.asarray(n, float)
        b.add(v @ s.R.T + s.T, n @ s.R.T, np.asarray(uv, float) + off, f, l)
    # colliders ------------------------------------------------------------------
    def col(s, c, size, R=None, tag=''):
        R = s.R if R is None else s.R @ R
        s.cols.append(dict(p=(s.R @ np.array(c, float) + s.T).tolist(), h=[x/2 for x in size], R=R.tolist(), tag=tag))
    # primitives -----------------------------------------------------------------
    def box(s, mat, c, size, b=0.008, R=None, col=False, grp=None, uvrot=False, tag='', seg=None):
        """Chamfered box, swept along its longest axis so long members get vertices to hold baked light."""
        size = np.array(size, float); c = np.array(c, float); R0 = np.eye(3) if R is None else R
        if (grp or s.grp) == 'lm':      # six planar charts, no chamfer
            for a in range(3):
                i, j = (a+1)%3, (a+2)%3
                for sg in (-1, 1):
                    if a == 2 and sg < 0 and c[2]-size[2]/2 < .02: continue
                    o = np.zeros(3); u = np.zeros(3); w = np.zeros(3); o[a] = sg*size[a]/2; o[i] = -sg*size[i]/2; o[j] = -size[j]/2; u[i] = sg*size[i]; w[j] = size[j]
                    s.sheet(mat, R0@o+c, R0@u, R0@w, grp='lm')
            if col: s.col(c, size, R0, tag)
            return
        ax = int(np.argmax(size)); o = [(1,2),(2,0),(0,1)][ax]; L = size[ax]
        P = np.zeros((3,3)); P[o[0],0] = 1; P[o[1],1] = 1; P[ax,2] = 1  # local (a,b,l) -> box axes
        hx, hy = size[o[0]]/2, size[o[1]]/2; b = min(b, hx*.45, hy*.45, L*.45)
        sec = [(-hx+b,-hy),(hx-b,-hy),(hx,-hy+b),(hx,hy-b),(hx-b,hy),(-hx+b,hy),(-hx,hy-b),(-hx,-hy+b)]
        nn = [(0,-1),(0,-1),(1,0),(1,0),(0,1),(0,1),(-1,0),(-1,0)]
        per = [0]
        for i in range(8): a, q = sec[i], sec[(i+1)%8]; per.append(per[-1] + math.hypot(a[0]-q[0], a[1]-q[1]))
        lm = (grp or s.grp) == 'lm'
        ns = 1 if lm else max(1, int(math.ceil((L-2*b)/(seg or s.seg))))
        v, n, uv, f = [], [], [], []
        for k in range(ns+1):
            z = -L/2 + b + (L-2*b)*k/ns
            for i in range(9):
                v.append((*sec[i%8], z)); n.append((*nn[i%8], 0)); uv.append((per[i], z))
        for k in range(ns):
            for i in range(8): a = k*9+i; f.append((a, a+1, a+10, a+9))
        for sgn, k in ((-1,0),(1,ns)):   # end caps + chamfer ring
            base = len(v); q = [(-hx+b,-hy+b),(hx-b,-hy+b),(hx-b,hy-b),(-hx+b,hy-b)]
            for a in q: v.append((*a, sgn*L/2)); n.append((0,0,sgn)); uv.append((a[0], a[1]))
            r = k*9; g = [(0,1,1,0),(2,3,2,1),(4,5,3,2),(6,7,0,3)]
            cap = (base, base+1, base+2, base+3)
            f.append(cap if sgn > 0 else cap[::-1])
            for i, j, m2, m1 in g:
                q4 = (r+i, r+j, base+m2, base+m1); f.append(q4 if sgn > 0 else q4[::-1])
            for i, j, m in ((1,2,1),(3,4,2),(5,6,3),(7,8,0)):
                t = (r+i, r+j, base+m); f.append(t if sgn > 0 else t[::-1])
        M = R0 @ P
        if uvrot: uv = [(q, p) for p, q in uv]
        s.emit(mat, np.array(v) @ M.T + c, np.array(n) @ M.T, uv, f, grp)
        if col: s.col(c, size, R0, tag)
    def beam(s, mat, a, b, w, h=None, **k):
        """Box member between two points."""
        a, b = np.array(a, float), np.array(b, float); d = b-a; L = np.linalg.norm(d); z = d/L
        up = np.array([0,0,1.0]) if abs(z[2]) < .95 else np.array([1.0,0,0])
        x = norm(np.cross(up, z)); y = np.cross(z, x)
        s.box(mat, (a+b)/2, (w, h or w, L), R=np.stack([x, y, z], 1), **k)
    def sweep(s, mat, pts, rad, n=10, closed=False, caps=True, grp=None, hard=False):
        """Round tube through points; rad may be a number or a list."""
        pts = [np.array(p, float) for p in pts]; m = len(pts); rad = rad if hasattr(rad, '__len__') else [rad]*m
        tan = []
        for i in range(m):
            a = pts[(i-1) % m] if closed or i > 0 else pts[i]; b = pts[(i+1) % m] if closed or i < m-1 else pts[i]
            tan.append(norm(b-a))
        up = np.array([0,0,1.0]) if abs(tan[0][2]) < .9 else np.array([1.0,0,0]); x = norm(np.cross(up, tan[0]))
        v, nr, uv, f = [], [], [], []; L = 0
        rows = m + (1 if closed else 0)
        for i in range(rows):
            t = tan[i % m]; x = norm(x - t*np.dot(x, t)); y = np.cross(t, x)
            if i: L += np.linalg.norm(pts[i % m]-pts[(i-1) % m])
            for j in range(n+1):
                a = 2*math.pi*j/n; d = x*math.cos(a) + y*math.sin(a)
                v.append(pts[i % m] + d*rad[i % m]); nr.append(d); uv.append((a*max(rad), L))
        for i in range(rows-1):
            for j in range(n): a = i*(n+1)+j; f.append((a, a+1, a+n+2, a+n+1))
        if caps and not closed:
            for i, sg in ((0,-1),(m-1,1)):
                base = len(v)
                for j in range(n): v.append(v[i*(n+1)+j]); nr.append(tan[i]*sg); uv.append((0,0))
                q = tuple(range(base, base+n)); f.append(q if sg > 0 else q[::-1])
        s.emit(mat, v, nr, uv, f, grp)
    def cyl(s, mat, a, b, r, n=14, bev=0.0, col=False, grp=None, seg=None):
        a, b = np.array(a, float), np.array(b, float); d = b-a; L = np.linalg.norm(d); d /= L
        ns = max(1, int(math.ceil(L/(seg or s.seg))))
        if bev: s.sweep(mat, [a, a+d*bev] + [a+d*(bev+(L-2*bev)*k/ns) for k in range(1, ns)] + [b-d*bev, b], [r-bev] + [r]*(ns+1) + [r-bev], n, grp=grp)
        else: s.sweep(mat, [a+(b-a)*k/ns for k in range(ns+1)], r, n, grp=grp)
        if col: # upright cylinders only
            s.col((a+b)/2, (r*1.8, r*1.8, L))
    def lathe(s, mat, prof, n=24, c=(0,0,0), axis=2, crease=0.6):
        """Revolve [(r,z)...]; corners sharper than `crease` radians are split."""
        P = [np.array(p, float) for p in prof]; segs = [norm(P[i+1]-P[i]) for i in range(len(P)-1)]
        rows = []; L = 0
        for i, p in enumerate(P):
            ns = []
            if i > 0: ns.append(segs[i-1]); L += np.linalg.norm(P[i]-P[i-1])
            if i < len(P)-1: ns.append(segs[i])
            nn = [np.array([t[1], -t[0]]) for t in ns]
            if len(nn) == 2 and np.dot(nn[0], nn[1]) > math.cos(crease): nn = [norm(nn[0]+nn[1])]*2
            rows.append((p, nn, L))
        v, nr, uv, f = [], [], [], []
        def ring(p, nn, L):
            for j in range(n+1):
                a = 2*math.pi*j/n; ca, sa = math.cos(a), math.sin(a)
                v.append((p[0]*ca, p[0]*sa, p[1])); nr.append((nn[0]*ca, nn[0]*sa, nn[1])); uv.append((a*max(p[0], .05), L))
        for i in range(len(P)-1):
            a = len(v); p, nn, l = rows[i]; ring(p, nn[-1], l); p, nn, l = rows[i+1]; ring(p, nn[0], l)
            for j in range(n): f.append((a+j, a+j+1, a+n+2+j, a+n+1+j))
        A = {2: np.eye(3), 0: np.array([[0,0,1.0],[1,0,0],[0,1,0]]), 1: np.array([[0,1.0,0],[0,0,1],[1,0,0]])}[axis]
        s.emit(mat, np.array(v) @ A.T + np.array(c, float), np.array(nr) @ A.T, uv, f)
    def sheet(s, mat, o, u, v_, nu=1, nv=1, uv=None, grp=None):
        """Flat quad grid from corner o along u and v_ (normal = u x v_)."""
        o, u, v_ = (np.array(q, float) for q in (o, u, v_)); nrm = norm(np.cross(u, v_)); lu, lv = np.linalg.norm(u), np.linalg.norm(v_)
        V, N, U, F = [], [], [], []
        for j in range(nv+1):
            for i in range(nu+1):
                a, b = i/nu, j/nv; V.append(o+u*a+v_*b); N.append(nrm)
                U.append((uv[0]+(uv[2]-uv[0])*a, uv[1]+(uv[3]-uv[1])*b) if uv else (lu*a, lv*b))
        for j in range(nv):
            for i in range(nu): a = j*(nu+1)+i; F.append((a, a+1, a+nu+2, a+nu+1))
        l = None
        if (grp or s.grp) == 'lm':
            ch = s.chart(lu, lv, {'floor':1.6,'apron':.3}.get(mat,1.0)); l = [(ch, i/nu, j/nv) for j in range(nv+1) for i in range(nu+1)]
        if uv is None: s.emit(mat, V, N, U, F, grp, l)
        else:
            b = s.bufs.setdefault((grp or s.grp, mat), Buf()); b.add(np.array(V) @ s.R.T + s.T, np.array(N) @ s.R.T, np.array(U), F, l)
    def corr(s, mat, o, u, v_, pitch=.25, depth=.035, grp=None, nv=1):
        """Trapezoidal corrugated cladding; ribs run along v_, relief goes towards u x v_."""
        o, u, v_ = (np.array(q, float) for q in (o, u, v_)); W = np.linalg.norm(u); ud = u/W; nrm = norm(np.cross(u, v_)); H = np.linalg.norm(v_)
        pr = []; k = 0; n = max(1, round(W/pitch)); p = W/n
        for i in range(n): x = i*p; pr += [(x,0),(x+p*.42,0),(x+p*.52,depth),(x+p*.90,depth)]
        pr.append((W,0)); V, N, U, F, l = [], [], [], [], []; ch = s.chart(W, H, .45 if mat == 'roof' else .8)
        for i in range(len(pr)-1):
            a, b = pr[i], pr[i+1]; t = norm((b[0]-a[0], b[1]-a[1])); nn = ud*(-t[1]) + nrm*t[0]; base = len(V)
            for j in range(nv+1):
                for q in (a, b): V.append(o+ud*q[0]+nrm*q[1]+v_*j/nv); N.append(nn); U.append((q[0], H*j/nv)); l.append((ch, q[0]/W, j/nv))
            for j in range(nv): z = base+2*j; F.append((z, z+1, z+3, z+2))
        s.emit(mat, V, N, U, F, grp, l if (grp or s.grp) == 'lm' else None)
    def prism(s, mat, poly, h, b=0.0, grp=None):
        """Extrude a CCW xy polygon from z=0 to h with hard edges."""
        P = [np.array(p, float) for p in poly]; V, N, U, F = [], [], [], []; L = 0
        for i in range(len(P)):
            a, c = P[i], P[(i+1) % len(P)]; t = norm(c-a); l = np.linalg.norm(c-a); k = len(V)
            for q, d in ((a,0),(c,l)):
                for z in (0,h): V.append((q[0],q[1],z)); N.append((t[1],-t[0],0)); U.append((L+d, z))
            F.append((k, k+2, k+3, k+1)); L += l
        for z, sg in ((0,-1),(h,1)):
            k = len(V)
            for q in P: V.append((q[0],q[1],z)); N.append((0,0,sg)); U.append((q[0],q[1]))
            q = tuple(range(k, k+len(P))); F.append(q if sg > 0 else q[::-1])
        s.emit(mat, V, N, U, F, grp)
    def tri_count(s): return sum(len(q)-2 for b in s.bufs.values() for q in b.f)

def pack(charts, size, pad=2):
    """Shelf-pack rectangles, returning texels per metre and per-chart (x,y,w,h,rot) in pixels."""
    def attempt(d):
        R = []
        for i, (w, h, sc) in enumerate(charts):
            a, b = max(2, math.ceil(w*sc*d)), max(2, math.ceil(h*sc*d)); rot = b > a
            if rot: a, b = b, a
            if a+2*pad > size: a = size-2*pad
            R.append((b, a, i, rot))
        R.sort(reverse=True); out = {}; shelves = []; y = 0   # best-fit shelves
        for b, a, i, rot in R:
            B, A = b+2*pad, a+2*pad; best = None
            for sh in shelves:
                if sh[2]+A <= size and B <= sh[1] and (best is None or sh[1] < best[1]): best = sh
            if best is None:
                if y+B > size: return None
                best = [y, B, 0]; shelves.append(best); y += B
            out[i] = (best[2]+pad, best[0]+pad, a, b, rot); best[2] += A
        return out
    lo, hi = 1.0, 200.0
    for _ in range(18):
        m = (lo+hi)/2
        if attempt(m): lo = m
        else: hi = m
    return lo, attempt(lo)

def catenary(a, b, sag, n=10):
    a, b = np.array(a, float), np.array(b, float); return [a+(b-a)*t - np.array([0,0,sag*4*t*(1-t)]) for t in np.linspace(0,1,n)]
def smooth(pts, n=6):
    """Catmull-Rom through points."""
    P = [np.array(p, float) for p in pts]; P = [2*P[0]-P[1]] + P + [2*P[-1]-P[-2]]; out = []
    for i in range(1, len(P)-2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = P[i-1:i+3]; out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out + [P[-2]]
