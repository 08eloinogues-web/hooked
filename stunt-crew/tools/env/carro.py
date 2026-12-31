"""Carrocerías por superficies: una jaula de control por medio coche, subdividida (Catmull-Clark) y vestida por parches.
Cada celda de la jaula queda como un parche liso S(u,v) con su normal, y de ahí salen chapa, lunas, faros, juntas e interior.
Ejes: x adelante, y izquierda, z arriba; origen en el suelo, entre ejes."""
import math, numpy as np
from kit import norm, rotz, roty, rotx
PI = math.pi; NL = 4; G = 2**NL

def subdivide(V, F, C, sg):
    """V puntos, F cuadriláteros, C {arista: dureza}. Devuelve por celda una rejilla (G+1)² de puntos y normales."""
    V = np.array(V,float); F = np.array(F,int); cell = np.arange(len(F)); UV = np.tile(np.array([(0,0),(1,0),(1,1),(0,1)],float),(len(F),1,1)); sh = {tuple(sorted(e)): s for e, s in C.items()}
    for _ in range(NL):
        n = len(V); E = np.sort(np.stack([F,np.roll(F,-1,1)],-1).reshape(-1,2),1); U, inv, cnt = np.unique(E,axis=0,return_inverse=True,return_counts=True); inv = inv.reshape(-1,4); m = len(U); fp = V[F].mean(1)
        s = np.array([sh.get((a,b),0.) for a,b in U]); s[cnt == 1] = 99; mid = V[U].mean(1); fs = np.zeros((m,3)); np.add.at(fs,inv.ravel(),np.repeat(fp,4,0)); sm = (V[U].sum(1)+fs)/4; k = np.clip(s,0,1)[:,None]; ep = np.where(cnt[:,None] == 2,sm*(1-k)+mid*k,mid)
        val = np.zeros(n); np.add.at(val,U.ravel(),1); Q = np.zeros((n,3)); fc = np.zeros(n); np.add.at(Q,F.ravel(),np.repeat(fp,4,0)); np.add.at(fc,F.ravel(),1); Rm = np.zeros((n,3)); np.add.at(Rm,U.ravel(),np.repeat(mid,2,0)); nn = np.maximum(val,1)[:,None]
        smooth = (Q/np.maximum(fc,1)[:,None]+2*Rm/nn+(nn-3)*V)/nn; hard = s > 0; ne = np.zeros(n); np.add.at(ne,U[hard].ravel(),1); cs = np.zeros((n,3)); np.add.at(cs,U[hard][:,0],V[U[hard][:,1]]); np.add.at(cs,U[hard][:,1],V[U[hard][:,0]]); ks = np.zeros(n); np.add.at(ks,U[hard].ravel(),np.repeat(np.minimum(s[hard],1),2)); ks = np.clip(ks/np.maximum(ne,1),0,1)[:,None]
        cr = V*.75+cs/8; Vn = np.where((ne == 2)[:,None],smooth*(1-ks)+cr*ks,np.where((ne > 2)[:,None],smooth*(1-ks)+V*ks,smooth)); Vn = np.where(((ne == 1) & False)[:,None],V,Vn)
        ns = {}
        for i in np.nonzero(s > 1)[0]:
            for a in U[i]: ns[(int(a),n+int(i))] = s[i]-1 if s[i] < 90 else 99
        V = np.concatenate([Vn,ep,fp]); e0 = n+inv; ce = n+m+np.arange(len(F)); newF, newC, newU = [], [], []; Um = (UV+np.roll(UV,-1,1))/2; Uc = UV.mean(1)
        for q in range(4): newF.append(np.stack([F[:,q],e0[:,q],ce,e0[:,q-1]],1)); newC.append(cell); newU.append(np.stack([UV[:,q],Um[:,q],Uc,Um[:,q-1]],1))
        F = np.concatenate(newF); cell = np.concatenate(newC); UV = np.concatenate(newU); sh = ns
    fn = np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,3]]-V[F[:,1]])*np.array(sg,float)[cell][:,None]; N = np.zeros_like(V); [np.add.at(N,F[:,q],fn) for q in range(4)]; N /= np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    ij = np.rint(UV*G).astype(int); P = np.zeros((cell.max()+1,G+1,G+1,3)); M = np.zeros_like(P)
    for q in range(4): P[cell,ij[:,q,0],ij[:,q,1]] = V[F[:,q]]; M[cell,ij[:,q,0],ij[:,q,1]] = N[F[:,q]]
    return P, M

lerp = lambda a, b, t: a+(b-a)*t
def curve(x, P): return float(np.interp(x,[p[0] for p in P],[p[1] for p in P]))
NC = 14; NR = 10
class Coche:
    """`d` son las medidas y el carácter de cada modelo; ver coches.py."""
    def __init__(s, k, **d):
        s.k = k; s.d = d; D = lambda n, v=None: d.get(n,v); L = d['L']; W = d['W']; H = d['H']; s.xf, s.xr = d['xf'], d['xr']; s.RW = d['RW']; s.RA = D('RA',s.RW+.055); xn, xt = d['xn'], d['xt']; RA = s.RA
        xl = [xn,xn-D('morro',.24),s.xf+RA+.03,s.xf,s.xf-RA-.03,s.xf-RA-.2,s.xf-RA-.42,d['B']+.06,d['B']-.06,s.xr+RA+.03,s.xr,s.xr-RA-.03,xt+D('popa',.2),xt]; cw = d['cowl']
        xu = [xn-.02,xn-.02-(xn-cw)*.16,xn-(xn-cw)*.38,xn-(xn-cw)*.6,xn-(xn-cw)*.82,cw,d['head'],d['B']+.045+D('Bt',0),d['B']-.045+D('Bt',0),d['C'],d['rr'],d['dk'],lerp(d['dk'],xt,.55),xt+D('tcola',.03)]
        belt = lambda x: curve(x,d['belt']); hood = lambda x: curve(x,d['hood']); zl = D('z',(.20,.33,.50,.66)); plan = lambda x: curve(x,d['plan']); Wr = d['Wr']; pr = D('perfil',(.925,.972,.992,1.0,.985,.94))
        V = {}; s.V = V; bow = d.get('bow',.13)
        for c in range(NC):
            for r in range(NR):
                t = min(1,r/4.6)**1.4; x = lerp(xl[c],xu[c],t if c not in (0,13) else min(1,r/5)); 
                if r <= 5:
                    y = W*plan(x)*pr[r]+(D('flare',.02) if r in (1,2,3) and c in (3,10) else .6*D('flare',.02) if r in (1,2,3) and c in (2,4,9,11) else 0); z = zl[r] if r < 4 else belt(xu[c])-(D('hombro',.075) if r == 4 else 0)
                    if c <= 4 and r >= 4: z = hood(xu[c])-(.10 if r == 4 else .035)
                    if c in (0,13): z = zl[r] if r < 4 else z
                else:
                    f = (.86,.6,.3,0)[r-6]
                    if c <= 5: yb = W*plan(x)*pr[5]; y = yb*f; z = hood(xu[c])+D('panza',.035)*(1-f*f)-.004; x = xu[c]+(bow*(1-f*f) if c == 5 else bow*.6*(1-f*f)*(1-c/5) if c else bow*(1-f*f)*.8)
                    elif c <= 10:
                        a, b = d['head'], d['rr']; u = (a-xu[c])/(a-b); top = H-D('caida',.05)*(u**2)-D('frente',.03)*max(0,1-u*4); y = (Wr*lerp(1,D('Wrr',.96),u))*((1.0,.88,.48,0)[r-6]); z = top-(D('cubre',.125),.038,.008,0)[r-6]; x = xu[c]+(bow*.55*(1-f*f) if c == 6 else -bow*.35*(1-f*f) if c == 10 else 0)
                    else:
                        yb = W*plan(x)*pr[5]; y = yb*(D('fd',(.86,.6,.3,0))[r-6]); z = curve(xu[c],d['deck'])+.018*(1-f*f); x = xu[c]-(bow*.6*(1-f*f) if c == 11 else bow*.55*(1-f*f)*(c-11)/2)
                V[(c,r)] = np.array((x,y,z))
        # morro y popa: rejilla que cierra la caja; columnas = filas 5..9 del borde, filas = alturas 0..4
        for e, c, sg in (('F',0,1),('T',13,-1)):
            sh = d['cara' if e == 'F' else 'cola']
            for r in range(5):
                y5 = V[(c,r)][1]
                for j in range(5,10): f = (1,.84,.56,.28,0)[j-5]; V[(e,j,r)] = V[(c,r)] if j == 5 else np.array((V[(c,r)][0]+sg*(bow*D('bowf',1.)*(1-f**2.4))+sg*sh[r]*(1-f**3),y5*f,V[(c,r)][2]+(0 if r < 4 else 0)))
        ids = {}; P = []; 
        def vid(key, sy):
            p = V[key].copy(); p[1] *= sy; q = tuple(np.round(p,5)); 
            if q not in ids: ids[q] = len(P); P.append(p)
            return ids[q]
        F, s.cells, C = [], {}, {}
        for sy in (1,-1):
            def quad(name, a, b, c, d_):
                q = [vid(z,sy) for z in (a,b,c,d_)]; s.cells[(*name,sy)] = len(F); F.append(q)
            for c in range(NC-1):
                for r in range(NR-1): quad((c,r),(c,r),(c+1,r),(c+1,r+1),(c,r+1))
            for e, cc in (('F',0),('T',13)):
                for j in range(5,9):
                    for r in range(5): top = lambda jj, rr: (e,jj,rr) if rr < 5 else (cc,jj); quad((e,j,r),top(j,r),top(j+1,r),top(j+1,r+1),top(j,r+1))
            def hard(a, b, v): C[(vid(a,sy),vid(b,sy))] = v
            for c in range(5,11): hard((c,5),(c+1,5),D('dc',2.2)) if c < 10 else None
            for c in range(6,10): hard((c,6),(c+1,6),2)
            for r in range(6,9): hard((5,r),(5,r+1),2.4); hard((6,r),(6,r+1),1.6); hard((10,r),(10,r+1),1.6); hard((11,r),(11,r+1),2.2)
            hard((5,5),(5,6),2.4); hard((5,6),(6,6),1.5); hard((10,6),(11,6),1.5); hard((5,5),(6,5),1.6); hard((10,5),(11,5),1.2)
            for c in (6,7,8,9,10): hard((c,5),(c,6),1.2)
            for (a,b,v) in D('aristas',()): hard(a,b,v)
            if D('nervio',0): [hard((c,3),(c+1,3),D('nervio')) for c in range(1,12)]
        A = np.array(P); sg = []
        for q in F: m = A[q].mean(0); n = np.cross(A[q[2]]-A[q[0]],A[q[3]]-A[q[1]]); sg.append(1 if np.dot(n,m-np.array((np.clip(m[0],xt+.75,xn-.75),0,.60))) >= 0 else -1)
        s.P, s.N = subdivide(P,F,C,sg)
        s.flip = {}
        s.flip = {n: False for n in s.cells}
        s.bvh = None
    def S(s, name, u, v, off=0.):
        i = s.cells[name]; a, b = u*G, v*G; i0, j0 = min(int(a),G-1), min(int(b),G-1); f, g = a-i0, b-j0; q = lambda A: (A[i,i0,j0]*(1-f)+A[i,i0+1,j0]*f)*(1-g)+(A[i,i0,j0+1]*(1-f)+A[i,i0+1,j0+1]*f)*g; n = norm(q(s.N))*(-1 if s.flip[name] else 1); return q(s.P)+n*off, n
    lod = 0
    def patch(s, mat, names, nu=4, nv=4, off=0., box=(0,0,1,1), back=False, uv=None):
        if s.lod: nu, nv = min(nu,2), min(nv,2)
        if s.lod and (back or mat in ('car_seam',) or off < -.02): return
        for name in names:
            V, N, U, F = [], [], [], []
            for a in range(nu+1):
                for b in range(nv+1): u, v = lerp(box[0],box[2],a/nu), lerp(box[1],box[3],b/nv); p, n = s.S(name,u,v,off); V.append(p); N.append(-n if back else n); U.append(uv(p) if uv else (p[0],p[2]+p[1]))
            cw = name[-1] < 0
            for a in range(nu):
                for b in range(nv): q = a*(nv+1)+b; F.append((q,q+nv+1,q+nv+2,q+1))
            q = F[len(F)//2]; g = np.cross(V[q[1]]-V[q[0]],V[q[2]]-V[q[0]]); F = F if np.dot(g,N[q[0]]) > 0 else [t[::-1] for t in F]; s.k.emit(mat,V,N,U,F)
    def arch(s, mat, name, wheels, nu=8, nv=8, off=0., back=False):
        if s.lod and back: return
        if s.lod: nu = nv = 4
        """Parche recortado por los pasos de rueda, con el borde redondo de verdad."""
        V, N, U, F = [], [], [], []; R0 = s.RA
        gp = [[s.S(name,a/nu,b/nv,off) for b in range(nv+1)] for a in range(nu+1)]
        for a in range(nu):
            for b in range(nv):
                Q = [gp[a][b],gp[a+1][b],gp[a+1][b+1],gp[a][b+1]]; poly = Q
                for cx in wheels:
                    dd = [math.hypot(p[0]-cx,p[2]-s.RW)-R0 for p, _ in poly]
                    if min(dd) >= 0: continue
                    out = []
                    for i in range(len(poly)):
                        j = (i+1)%len(poly)
                        if dd[i] >= 0: out.append(poly[i])
                        if (dd[i] >= 0) != (dd[j] >= 0): t = dd[i]/(dd[i]-dd[j]); p = lerp(poly[i][0],poly[j][0],t); n = norm(lerp(poly[i][1],poly[j][1],t)); r = np.array((p[0]-cx,0,p[2]-s.RW)); r *= R0/np.linalg.norm(r); p = np.array((cx+r[0],p[1],s.RW+r[2])); out.append((p,n))
                    poly = out
                    if not poly: break
                if len(poly) < 3: continue
                g = np.cross(poly[1][0]-poly[0][0],poly[2][0]-poly[0][0]); poly = poly if np.dot(g,poly[0][1])*(-1 if back else 1) > 0 else poly[::-1]; i0 = len(V); [(V.append(p),N.append(-n if back else n),U.append((p[0],p[2]))) for p, n in poly]; F.append(tuple(range(i0,i0+len(poly))))
        if V: s.k.emit(mat,V,N,U,F)
    # trazos sobre la chapa -----------------------------------------------------------
    def tree(s):
        if s.bvh is None:
            import bpy; from mathutils.bvhtree import BVHTree; V, F, N = [], [], []
            for name, i in s.cells.items():
                b = len(V); V += [tuple(p) for p in s.P[i].reshape(-1,3)]; N += [tuple(n) for n in (s.N[i]*(-1 if s.flip[name] else 1)).reshape(-1,3)]
                for a in range(G):
                    for c in range(G): q = b+a*(G+1)+c; F.append((q,q+G+1,q+G+2,q+1))
            s.bv = V; s.bn = N; s.bvh = BVHTree.FromPolygons(V,F); s.bf = F
        return s.bvh
    def hit(s, o, d):
        loc, n, i, _ = s.tree().ray_cast(tuple(o),tuple(d)); 
        if loc is None: return None
        q = s.bf[i]; w = [1/(1e-6+np.linalg.norm(np.array(s.bv[a])-np.array(loc))) for a in q]; nn = norm(sum(np.array(s.bn[a])*b for a, b in zip(q,w))); return np.array(loc), nn
    def side(s, x, z, sy): return s.hit((x,sy*3,z),(0,-sy,0))
    def top(s, x, y): return s.hit((x,y,4),(0,0,-1))
    def front(s, y, z, sg=1): return s.hit((sg*6,y,z),(-sg,0,0))
    def seam(s, pts, cast, w=.0075, mat='car_seam', off=.0025, rise=0.):
        if s.lod: return
        """Una junta (o una moldura) que sigue la chapa."""
        H = [cast(*p) for p in pts]; H = [h for h in H if h]; V, N, U, F = [], [], [], []
        if len(H) < 2: return
        for i, (p, n) in enumerate(H):
            t = norm(H[min(i+1,len(H)-1)][0]-H[max(i-1,0)][0]); b = norm(np.cross(n,t))
            for sg in (-1,1): V.append(p+b*sg*w/2+n*(off+rise)); N.append(n); U.append((sg*w,i*.05))
        F = [(2*i,2*i+2,2*i+3,2*i+1) for i in range(len(H)-1)]; g = np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]]); F = F if np.dot(g,N[0]) > 0 else [f[::-1] for f in F]; s.k.emit(mat,V,N,U,F)

def dens(P, step=.05):
    """Reparte puntos a lo largo de una línea quebrada, con las esquinas un poco redondas."""
    Q = []; P = [np.array(p,float) for p in P]; L = [P[0]]
    for i in range(1,len(P)-1): a, b, c = P[i-1:i+2]; r = min(.05,np.linalg.norm(b-a)*.4,np.linalg.norm(c-b)*.4); p, q = b+norm(a-b)*r, b+norm(c-b)*r; L += [(1-t)**2*p+2*t*(1-t)*b+t*t*q for t in (0,.33,.67,1)]
    L.append(P[-1])
    for a, b in zip(L,L[1:]): n = max(1,int(np.linalg.norm(b-a)/step)); Q += [tuple(a+(b-a)*i/n) for i in range(n)]
    return Q+[tuple(L[-1])]
