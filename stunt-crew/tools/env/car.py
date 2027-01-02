"""The picture car: a boxy saloon lofted from analytic profile curves, so panels stay smooth and arches stay round.
Blender axes, x forward, origin on the ground between the axles."""
import math, numpy as np
from kit import Kit, norm, rotz, roty
AX, RA, RW = 1.33, .385, .33                       # axle half-spacing, arch radius, wheel centre height
def lut(x, P): return float(np.interp(x, [p[0] for p in P], [p[1] for p in P]))
def ss(x, P):                                      # smoothed lookup
    return sum(lut(x+d, P)*w for d, w in ((-.09,.25),(0,.5),(.09,.25)))
TOP = [(-2.3,.86),(-2.2,.925),(-2.0,.95),(-1.5,.955),(-.6,.945),(.75,.93),(1.6,.89),(2.1,.855),(2.24,.83),(2.3,.77)]
WID = [(-2.3,.79),(-2.18,.825),(-1.7,.85),(-.8,.865),(.8,.865),(1.6,.855),(2.14,.835),(2.3,.79)]

def surface(k, mat, V, F, crease=.6):
    """Emit a mesh with smooth normals that break at creases; metric box-mapped uv."""
    V = np.array(V, float); T = [f for f in F if len(set(f)) > 2]; fn = []
    for f in T:
        a = sum((np.cross(V[f[i]]-V[f[0]], V[f[i+1]]-V[f[0]]) for i in range(1, len(f)-1)), np.zeros(3)); fn.append(a)
    by = {}
    for i, f in enumerate(T):
        for v in f: by.setdefault(v, []).append(i)
    P, N, U, Q = [], [], [], []; seen = {}
    for i, f in enumerate(T):
        n0 = norm(fn[i]); q = []
        for v in f:
            n = norm(sum((fn[j] for j in by[v] if np.dot(norm(fn[j]), n0) > math.cos(crease)), np.zeros(3))); key = (v, *np.round(n, 2))
            if key not in seen:
                seen[key] = len(P); P.append(V[v]); N.append(n); a = int(np.argmax(np.abs(n))); U.append((V[v][(a+1)%3], V[v][(a+2)%3]))
            q.append(seen[key])
        Q.append(tuple(q))
    k.emit(mat, P, N, U, Q)

def body(k, paint='car_paint', trim='car_trim', bonnet=True):
    """bonnet=False leaves a hole where the separate, opening bonnet goes."""
    xs = sorted(set(np.round(np.concatenate([np.linspace(-2.3,2.3,47)] + [np.linspace(c-RA,c+RA,27) for c in (-AX,AX)]), 4)))
    ring = lambda x: section(x)
    def section(x):
        w, zt = ss(x, WID), ss(x, TOP); zb = .27
        for c in (-AX, AX):
            if abs(x-c) < RA: zb = max(zb, RW+math.sqrt(max(RA*RA-(x-c)**2, 0)))
        zs = zt-.045; P = []
        for i in range(9):
            t = i/8; z = zb+(zs-zb)*t; q = (z-.56)/.42; y = w*(1-.045*q*q)
            P.append((y, z))
        y0 = P[-1][0]
        for a in (30, 60, 90): P.append((y0-.045*(1-math.cos(math.radians(a))), zs+.045*math.sin(math.radians(a))))
        for i in range(1, 6): y = (y0-.045)*(1-i/5); P.append((y, zt+.035*(1-(y/w)**2)))
        return P
    V, F = [], []; n = len(section(0)); m = 2*n-1
    for x in xs: P = section(x); V += [(x, y, z) for y, z in P] + [(x, -y, z) for y, z in P[-2::-1]]
    for i in range(len(xs)-1):
        for j in range(m-1):
            if not bonnet and 12 <= j < 20 and .89 < (xs[i]+xs[i+1])/2 < 2.07: continue
            a = i*m+j; F.append((a+m, a+m+1, a+1, a))
    for i, s in ((0,1),(len(xs)-1,-1)):                # nose and tail
        b = i*m; c = len(V); V.append((xs[i], 0, .52)); q = [b+j for j in range(m)]
        for j in range(m): t = (c, q[j], q[(j+1)%m]); F.append(t[::-1] if s < 0 else t)
    A = np.array(V, float)                              # every panel faces away from the middle of the car
    def face(f): c = A[list(f)].mean(0); d = np.cross(A[f[1]]-A[f[0]], A[f[2]]-A[f[0]]); return f if np.dot(d, c-np.array((np.clip(c[0],-1.9,1.9),0,.55))) >= 0 else f[::-1]
    surface(k, paint, V, [face(f) for f in F])
    # glasshouse: rounded frustum; windows sit a few millimetres proud of it
    B = ((.80,-1.66),.755,.925); R = ((.10,-1.06),.60,1.39)
    def rr(x1, x0, w, z, r):
        o = []
        for cx, cy, a0 in ((x1-r,w-r,0),(x0+r,w-r,90),(x0+r,-w+r,180),(x1-r,-w+r,270)):
            for a in (0,30,60,90): t = math.radians(a0+a); o.append((cx+r*math.cos(t), cy+r*math.sin(t), z))
        return o
    L = [rr(B[0][0]+(R[0][0]-B[0][0])*t, B[0][1]+(R[0][1]-B[0][1])*t, B[1]+(R[1]-B[1])*t, B[2]-.03+(R[2]-B[2]+.03)*t, .07) for t in (0,1)]
    L += [rr(R[0][0]-.02,R[0][1]+.02,R[1]-.02,R[2]+.018,.07), rr(R[0][0]-.10,R[0][1]+.10,R[1]-.10,R[2]+.04,.05), rr(R[0][0]-.4,R[0][1]+.4,R[1]-.4,R[2]+.052,.05)]
    V = [p for r in L for p in r]; F = []; N = 16
    for i in range(len(L)-1):
        for j in range(N): a, b = i*N+j, i*N+(j+1)%N; F.append((a, b, b+N, a+N))
    F.append(tuple(range((len(L)-1)*N, len(L)*N))); surface(k, paint, V, F, .5)
    f = lambda t: (B[0][0]+(R[0][0]-B[0][0])*t, B[0][1]+(R[0][1]-B[0][1])*t, B[1]+(R[1]-B[1])*t, B[2]-.03+(R[2]-B[2]+.03)*t)
    def pane(P, mat='car_glass', off=.006):
        P = [np.array(p, float) for p in P]; n = norm(np.cross(P[1]-P[0], P[3]-P[0])); k.emit(mat, [p+n*off for p in P], [n]*4, [(0,0),(1,0),(1,1),(0,1)], [(0,1,2,3)])
    t0, t1 = .13, .93
    def screen(front):
        a, b = f(t0), f(t1); i = 0 if front else 1; s = 1 if front else -1; pts = [(a[i],-s*(a[2]-.09),a[3]),(a[i],s*(a[2]-.09),a[3]),(b[i],s*(b[2]-.09),b[3]),(b[i],-s*(b[2]-.09),b[3])]; pane(pts)
    screen(True); screen(False)
    def side(s, xa, xb, ta=.15, tb=.91):                 # xa..xb: fractions of the side length, 0 front
        p = lambda u, t: (f(t)[0]-.16+(f(t)[1]+.16-f(t)[0]+.16)*u, s*f(t)[2], f(t)[3]); q = [p(xb,ta),p(xa,ta),p(xa,tb),p(xb,tb)]; pane(q[::-1] if s > 0 else q); 
    for s in (-1, 1): side(s, 0, .47); side(s, .52, .95)
    # shut lines, handles, mirrors, trim strip, sills
    for s in (-1, 1):
        yy = lambda x, z: s*(ss(x, WID)*(1-.045*((z-.56)/.42)**2)+.0032)
        for x in (.70, -.36, -1.02):
            for i in range(28): z0, z1 = .34+i*.02034, .34+(i+1)*.02034; k.box(trim, (x+(.0 if x > -1 else .10*max(0,(.55-z0))*2),(yy(x,z0)+yy(x,z1))/2,(z0+z1)/2), (.009,.006,.0245), b=.0004)
        for x in (-.22, -.90): k.box(trim, (x,yy(x,.80)+s*.008,.805), (.15,.022,.024), b=.006)
        k.box(trim, (.62,s*.90,.99), (.10,.17,.115), b=.03); k.box('car_glass', (.565,s*.905,.99), (.006,.14,.085), b=.002)
        for i in range(12):
            x = -.9+i*.16; k.box(trim, (x,yy(x,.52)+s*.006,.52), (.176,.018,.045), b=.004)
        k.box(trim, (0,s*.80,.25), (1.86,.07,.09), b=.02)
        k.box('steel_galv', (1.55,s*.70,.875), (.03,.07,.012), b=.004)
    # nose: grille, lamps, plate. tail: lamps, plate, exhausts
    k.box(trim, (2.29,0,.63), (.03,.62,.13), b=.006); [k.box('steel_galv', (2.307,0,.585+i*.03), (.008,.60,.006), b=.002) for i in range(4)]
    for s in (-1, 1):
        k.box(trim, (2.268,s*.505,.63), (.05,.40,.155), b=.012)
        for i, y in enumerate((.41, .595)): k.lathe('steel_alu', [(.072,-.02),(.066,.03),(.05,.012)], 22, (2.27,s*y,.632), 0); k.lathe('emis_head', [(.064,.018),(.045,.034),(0,.04)], 22, (2.27,s*y,.632), 0)
        k.box('emis_amber', (2.22,s*.745,.63), (.10,.05,.09), b=.01)
        k.box(trim, (-2.292,s*.53,.70), (.03,.36,.15), b=.008); k.box('emis_tail', (-2.305,s*.60,.70), (.02,.18,.11), b=.006); k.box('emis_amber', (-2.305,s*.44,.70), (.02,.10,.11), b=.006)
    k.box('paint_white', (-2.306,0,.70), (.012,.46,.11), b=.003); k.cyl('steel_galv', (-2.36,.45,.27), (-2.1,.45,.27), .032, 12)
    k.box(trim, (0,0,.24), (4.1,1.30,.10), b=.03)
    for c in (-AX, AX):                                 # dark wells behind the wheels
        for s in (-1, 1):
            r = RA-.003; an = [math.radians(d) for d in range(-9, 190, 9)]; V = []
            for t in an: V += [(c+r*math.cos(t), s*.845, RW+r*math.sin(t)), (c+r*math.cos(t), s*.34, RW+r*math.sin(t))]
            q = [(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(an)-1)]; V.append((c, s*.34, RW)); q += [(len(V)-1,2*i+1,2*i+3) for i in range(len(an)-1)]; k.emit('car_well', V, [(0,s,0)]*len(V), [(0,0)]*len(V), [f[::-1] for f in q] if s > 0 else q); k.emit('car_well', V, [(0,s,0)]*len(V), [(0,0)]*len(V), q if s > 0 else [f[::-1] for f in q])
    k.box(trim, (-2.27,0,.45), (.10,1.52,.15), b=.035)     # rear bumper stays on; the front one is a separate part

def stripe(k, mat='car_stripe', bonnet=True):
    """A pair of stripes over bonnet, roof and boot, following the panel crown."""
    for y0, y1 in ((-.25,-.05),(.05,.25)):
        for xa, xb, zf in ((.86,2.12,lambda x,y: ss(x,TOP)+.035*(1-(y/ss(x,WID))**2)),(-2.12,-1.70,lambda x,y: ss(x,TOP)+.035*(1-(y/ss(x,WID))**2)),(-.94,-.02,lambda x,y: 1.4425-(0 if -.64<x<-.32 else .012*min(1,(abs(x+.48)-.16)/.3)))):
            if not bonnet and xa == .86: continue
            n = 16; V = []; 
            for i in range(n+1):
                x = xa+(xb-xa)*i/n
                for y in (y0, y1): V.append((x, y, zf(x, y)+.003))
            surface(k, mat, V, [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(n)])

def crane(k):
    """Roof-mounted camera arm for the tracking car."""
    k.box('steel_black',(-.48,0,1.48),(.9,.9,.05),b=.01); k.lathe('steel_dark',[(0,0),(.2,0),(.17,.16),(.1,.2),(0,.2)],20,(-.48,0,1.5)); k.beam('steel_black',(-.48,0,1.75),(-3.1,0,2.35),.13,.17); k.beam('steel_black',(-.48,0,1.75),(.35,0,1.6),.13,.17); [k.box('steel_dark',(.35+i*.09,0,1.58),(.08,.34,.3),b=.01) for i in range(3)]
    k.cyl('steel_galv',(-3.1,0,2.3),(-3.1,0,1.95),.05,12); k.box('plastic_black',(-3.2,0,1.82),(.36,.2,.24),b=.02); k.cyl('plastic_black',(-3.38,0,1.82),(-3.62,0,1.82),.075,18); k.cyl('car_glass',(-3.61,0,1.82),(-3.625,0,1.82),.064,18); k.box('emis_tally',(-3.2,.105,1.9),(.03,.01,.02),b=.002)
