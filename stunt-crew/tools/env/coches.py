"""Los coches de Villagrís. uso: coches.py <salida.glb> [vista.png modelo ángulo]"""
import sys, os, math, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from kit import Kit, norm, rotz, roty, rotx, smooth
from carro import Coche, dens, lerp, PI
SY = (1,-1)
COMUN = dict(perfil=(.925,.972,.992,1.0,.985,.94))
MODELOS = {
 # berlina compacta de cinco puertas, la que lleva medio pueblo
 'turismo': dict(L=4.28,W=.895,H=1.46,xn=2.16,xt=-2.10,xf=1.32,xr=-1.31,RW=.325,B=-.05,cowl=1.02,head=.30,C=-1.02,rr=-1.52,dk=-1.93,Wr=.60,belt=[(-2.1,.985),(-1.2,.965),(.9,.90)],hood=[(.9,.94),(1.6,.88),(2.0,.79),(2.16,.72)],deck=[(-2.1,1.0),(-1.93,1.03)],
   plan=[(-2.10,.80),(-1.95,.90),(-1.6,.965),(-.8,1),(.9,1),(1.6,.965),(1.95,.87),(2.16,.74)],cara=(-.05,.0,.015,.0,-.03),cola=(-.07,.0,.02,.0,-.05),z=(.19,.33,.50,.585),puertas=5,llanta='diez',caida=.09,nervio=.9),
 # berlina grande y seria
 'berlina': dict(L=4.82,W=.93,H=1.44,xn=2.42,xt=-2.40,xf=1.46,xr=-1.42,RW=.34,B=.02,cowl=1.02,head=.22,C=-.98,rr=-1.12,dk=-1.72,Wr=.62,belt=[(-2.4,.97),(-1.2,.955),(1.0,.90)],hood=[(.9,.945),(1.7,.90),(2.2,.82),(2.42,.74)],deck=[(-2.4,.97),(-1.72,1.02)],
   plan=[(-2.40,.80),(-2.2,.90),(-1.8,.965),(-.8,1),(1.0,1),(1.8,.965),(2.2,.87),(2.42,.74)],cara=(-.05,.0,.012,-.01,-.05),cola=(-.06,.0,.015,.0,-.03),z=(.19,.34,.50,.60),nervio=.9,puertas=5,llanta='cinco',caida=.06),
 # deportivo bajo y ancho
 'deportivo': dict(L=4.45,W=.965,H=1.24,xn=2.22,xt=-2.18,xf=1.34,xr=-1.27,RW=.345,B=-.28,cowl=.94,head=.12,C=-.80,rr=-.92,dk=-1.72,Wr=.545,belt=[(-2.2,.90),(-1.25,.885),(-.4,.82),(.9,.78)],hood=[(.9,.82),(1.35,.81),(1.8,.70),(2.22,.55)],deck=[(-2.2,.90),(-1.72,.935)],
   plan=[(-2.18,.86),(-2.0,.94),(-1.3,1.0),(-.5,.965),(.4,.965),(1.35,1.0),(1.85,.92),(2.22,.76)],cara=(.02,.03,.02,-.03,-.12),cola=(-.10,-.03,.0,.0,-.02),z=(.14,.27,.39,.47),nervio=.6,puertas=3,llanta='turbina',caida=.10,hombro=.06,flare=.035,cubre=.09,bow=.17),
 # gran turismo: capó largo, cabina atrás y cola corta
 'gran': dict(L=4.74,W=.955,H=1.335,xn=2.46,xt=-2.24,xf=1.54,xr=-1.26,RW=.365,B=-.40,cowl=.82,head=-.02,C=-.92,rr=-1.12,dk=-1.80,Wr=.56,belt=[(-2.3,.955),(-1.25,.945),(-.4,.90),(.9,.865)],hood=[(.78,.905),(1.5,.89),(2.05,.80),(2.46,.645)],deck=[(-2.3,.94),(-1.80,.985)],
   plan=[(-2.24,.82),(-2.02,.93),(-1.3,1.0),(-.5,.962),(.5,.958),(1.5,.995),(2.05,.90),(2.46,.72)],cara=(-.02,.02,.02,-.02,-.08),cola=(-.08,-.02,.01,.0,-.03),z=(.155,.30,.44,.545),nervio=.7,puertas=3,llanta='radios',caida=.09,hombro=.055,flare=.03,bow=.15),
 # todocamino
 'suv': dict(L=4.70,W=.955,H=1.74,xn=2.32,xt=-2.32,xf=1.42,xr=-1.42,RW=.385,B=-.02,cowl=1.06,head=.44,C=-1.12,rr=-1.98,dk=-2.22,Wr=.665,belt=[(-2.4,1.16),(-1.2,1.135),(1.0,1.09)],hood=[(.9,1.13),(1.7,1.09),(2.15,1.0),(2.32,.90)],deck=[(-2.4,1.19),(-2.2,1.22)],
   plan=[(-2.32,.84),(-2.15,.93),(-1.7,.98),(-.8,1),(1.0,1),(1.7,.98),(2.12,.89),(2.32,.78)],cara=(-.07,.01,.02,.01,-.02),cola=(-.05,.02,.02,.0,-.04),z=(.29,.46,.64,.745),nervio=.8,puertas=5,llanta='cinco',caida=.05,barras=True,plastico=True),
 # furgoneta de reparto
 'furgoneta': dict(L=5.15,W=.985,H=2.18,xn=2.50,xt=-2.60,xf=1.62,xr=-1.52,RW=.345,B=.42,cowl=1.72,head=1.02,C=-1.10,rr=-2.50,dk=-2.57,Wr=.87,Wrr=1.0,belt=[(-2.6,1.24),(1.0,1.19),(1.7,1.13)],hood=[(1.6,1.16),(2.0,1.07),(2.3,.97),(2.5,.84)],deck=[(-2.60,1.26),(-2.585,1.56),(-2.57,1.90)],fd=(.97,.68,.34,0),
   plan=[(-2.60,.93),(-2.45,.985),(-1.7,1),(1.2,1),(1.9,.965),(2.3,.86),(2.50,.75)],cara=(-.05,.0,.015,.0,-.03),cola=(.0,.0,.0,.0,.0),z=(.24,.42,.60,.70),puertas=2,llanta='chapa',caida=.02,frente=.09,perfil=(.955,.985,.996,1.0,.995,.985),bow=.10,cubre=.16,plastico=True)}

# el que hay siempre a medias en el taller: berlina con el capó suelto y el vano a la vista
TALLER = {**MODELOS['turismo'],'xt':-2.22,'xf':1.33,'xr':-1.33,'RW':.33,'L':4.40,'cowl':.90,'head':.16,'C':-1.04,'rr':-1.62,'dk':-2.05,'belt':[(-2.25,.985),(-1.2,.965),(.8,.925)],'hood':[(.80,.950),(1.3,.943),(1.75,.905),(2.0,.865),(2.16,.775)],'deck':[(-2.22,1.0),(-2.05,1.03)],'plan':[(-2.22,.80),(-2.05,.90),(-1.7,.965),(-.8,1),(.9,1),(1.6,.975),(1.95,.90),(2.16,.76)]}
def capo(k, c):
    """El capó, aparte y con la bisagra en el origen (x .90, z .923): chapa, forro, canto y nervios."""
    H0 = np.array((.90,0,.923)); m = len(k.bufs); R = Kit(); R.seg = 9; c.k = R
    for sy in SY:
        for r in (6,7,8):
            for q in range(5): b = (.5,0,1,1) if q == 0 else (0,0,1,1); c.patch('car_paint',[(q,r,sy)],6,5,.001,b); c.patch('car_inner',[(q,r,sy)],6,5,-.022,b,back=True)
    borde = [c.S((q,6,1),u,0)[0] for q in range(4,-1,-1) for u in np.linspace(1,.5 if q == 0 else 0,6)]+[c.S((0,r,1),.5,v)[0] for r in (6,7,8) for v in np.linspace(0,1,5)]; borde = borde+[p*np.array((1,-1,1)) for p in borde[::-1]]+[c.S((4,r,-1),1,v)[0] for r in (6,7,8) for v in np.linspace(0,1,5)]+[c.S((4,r,1),1,v)[0] for r in (8,7,6) for v in np.linspace(1,0,5)]
    limpio = [borde[0]]; [limpio.append(p) for p in borde if np.linalg.norm(p-limpio[-1]) > .012]
    n = len(limpio); cen = np.mean(limpio,0); V = [p for p in limpio]+[p-np.array((0,0,.023)) for p in limpio]; N = [norm((p-cen)*np.array((1,1,0))) for p in limpio]*2; F = [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    g = np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]]); F = F if np.dot(g,N[0]) > 0 else [f[::-1] for f in F]; R.emit('car_paint',V,N,[(0,0)]*len(V),F)
    [R.beam('car_inner',(1.0,s*.50,.905),(1.92,s*.30,.845),.05,.022) for s in SY]; [R.beam('car_inner',(x,-w,z),(x,w,z),.045,.022) for x,w,z in ((1.05,.50,.902),(1.85,.32,.85))]
    for (g_,mm), b in R.bufs.items():
        k.emit(mm,[p-H0 for p in np.concatenate([np.asarray(v).reshape(-1,3) for v in b.v])],np.concatenate([np.asarray(v).reshape(-1,3) for v in b.n]),np.concatenate([np.asarray(v).reshape(-1,2) for v in b.uv]),b.f)
    c.k = k
MODELOS['camion'] = {**MODELOS['furgoneta'],'xt':-3.25,'xr':-1.95,'L':5.80,'RW':.37,'rr':-3.15,'dk':-3.22,'deck':[(-3.25,1.26),(-3.235,1.56),(-3.22,1.90)],'plan':[(-3.25,.93),(-3.0,.985),(-1.7,1),(1.2,1),(1.9,.965),(2.3,.86),(2.50,.75)],'belt':[(-3.3,1.24),(1.0,1.19),(1.7,1.13)]}
def caja(k, d):
    """La caja del camión, montada sobre el chasis detrás de la cabina."""
    x0, x1, z0, z1, w = d['xt']-.15, d['B']-.12, .86, 3.02, 1.08
    for s in SY: k.sheet('caja_blanca',(x0 if s < 0 else x1,s*w,z0),((x1-x0)*(1 if s < 0 else -1),0,0),(0,0,z1-z0)); [k.box('steel_alu',(x,s*(w+.006),(z0+z1)/2),(.045,.018,z1-z0),b=.004) for x in np.linspace(x0+.03,x1-.03,7)]; [k.box('steel_alu',((x0+x1)/2,s*w,z),(x1-x0+.03,.06,.09),b=.012) for z in (z0,z1)]; k.box('emis_ambar',(x1-.5,s*(w+.02),z0+.10),(.10,.015,.04),b=.004); k.box('emis_ambar',(x0+.8,s*(w+.02),z0+.10),(.10,.015,.04),b=.004); k.box('car_trim',((d['xf']+d['xr'])/2-.3,s*(w-.08),.62),(1.9,.05,.34),b=.01)
    k.sheet('caja_blanca',(x0,-w,z1),(x1-x0,0,0),(0,2*w,0)); k.sheet('car_trim',(x1,-w,z0),(0,2*w,0),(0,0,z1-z0)) ; k.sheet('car_trim',(x0,-w,z0),(0,2*w,0),(x1-x0,0,0)); k.box('caja_blanca',(x1+.02,0,(z0+z1)/2),(.05,2*w,z1-z0),b=.02)
    for s in SY: k.box('caja_blanca',(x0-.012,s*w/2,(z0+z1)/2),(.035,w-.03,z1-z0-.08),b=.008); [k.box('steel_galv',(x0-.05,s*(w*.5+q),(z0+z1)/2),(.03,.03,z1-z0-.16),b=.008) for q in (-.22,.22)]; [k.box('steel_galv',(x0-.05,s*(w*.5+q),z0+.72),(.045,.19,.035),b=.008) for q in (-.22,.22)]; [k.box('steel_dark',(x0-.035,s*(w-.03),z),(.05,.07,.11),b=.008) for z in np.linspace(z0+.25,z1-.25,4)]; k.box('car_trim',(x0+.02,s*.78,.70),(.06,.42,.13),b=.01); k.box('emis_freno',(x0-.014,s*.86,.70),(.012,.18,.09),b=.004); k.box('emis_ambar',(x0-.014,s*.68,.70),(.012,.10,.09),b=.004)
    k.box('car_trim',(x0+.05,0,.55),(.09,1.9,.12),b=.015)

def rueda(k, est, R=.33, w=.21):
    """Rueda centrada en el origen; el eje es y, cara vista hacia +y."""
    h = w/2; r0 = R*.70
    k.lathe('rubber',[(r0,-h*.92),(r0+.012,-h*.98),(R*.86,-h*1.02),(R*.955,-h*.93),(R*.99,-h*.80),(R,-h*.62),(R,-h*.60),(R*.978,-h*.58),(R*.978,-h*.52),(R,-h*.50),(R*1.003,-h*.10),(R*.978,-h*.08),(R*.978,h*.08),(R*1.003,h*.10),(R,h*.50),(R*.978,h*.52),(R*.978,h*.58),(R,h*.60),(R,h*.62),(R*.99,h*.80),(R*.955,h*.93),(R*.86,h*1.02),(r0+.012,h*.98),(r0,h*.92)],44,axis=1)
    k.lathe('llanta',[(r0*.90,-h*.85),(r0*.90,h*.55),(r0*.955,h*.86),(r0,h*.97),(r0+.006,h*.90)],40,axis=1); k.lathe('car_trim',[(0,-h*.5),(r0*.9,-h*.5)],24,axis=1)
    k.lathe('steel_galv',[(0,-.012),(r0*.74,-.012),(r0*.74,.008),(r0*.35,.008),(r0*.35,.03),(0,.03)],30,(0,.0,0),axis=1); k.box('puerta_roja',(r0*.60,.0,.03),(r0*.30,.075,.15),b=.012)
    yf = h*.74
    def radio(a, a1, w0, w1, y0=.0, tw=0.):
        P = []; n = 7
        for i in range(n): t = i/(n-1); r = lerp(.045,r0*.95,t); an = lerp(a,a1,t); P.append((r*math.cos(an),lerp(yf-.018,yf+.006,t)-.012*math.sin(PI*t)+y0,r*math.sin(an),lerp(w0,w1,t),an))
        V, N, U, F = [], [], [], []
        for x,y,z,ww,an in P:
            s = np.array((-math.sin(an),0,math.cos(an))); c = np.array((x,y,z))
            for q in (c-s*ww/2+np.array((0,-.045,0)),c-s*ww/2+np.array((0,-.004,0)),c-s*(ww/2-.005),c+s*(ww/2-.005),c+s*ww/2+np.array((0,-.004,0)),c+s*ww/2+np.array((0,-.045,0))): V.append(q)
            N += [-s,norm(-s+np.array((0,.6,0))),np.array((0,1.,0)),np.array((0,1.,0)),norm(s+np.array((0,.6,0))),s]; U += [(0,0)]*6
        for i in range(n-1):
            for j in range(5): q = i*6+j; F.append((q,q+1,q+7,q+6))
        g = np.cross(V[F[2][1]]-V[F[2][0]],V[F[2][2]]-V[F[2][0]]); F = F if g[1] > 0 else [f[::-1] for f in F]; k.emit('llanta',V,N,U,F)
    if est == 'cinco':
        for i in range(5): a = 2*PI*i/5+PI/2; radio(a,a,.075,.052); [radio(a+s*.10,a+s*.30,.03,.024,-.004) for s in SY]
    elif est == 'diez': [radio(2*PI*i/10,2*PI*i/10,.034,.026) for i in range(10)]
    elif est == 'radios': [radio(2*PI*i/7+q,2*PI*i/7+q*.35,.026,.022) for i in range(7) for q in (-.17,.17)]
    elif est == 'turbina': [radio(2*PI*i/9,2*PI*i/9+.38,.036,.05) for i in range(9)]
    else:
        k.lathe('llanta',[(0,yf-.01),(r0*.42,yf-.01),(r0*.52,yf+.012),(r0*.66,yf-.004),(r0*.93,yf-.03)],36,axis=1); [k.lathe('car_trim',[(0,yf+.006),(.022,yf+.006)],10,(math.cos(a)*r0*.72,0,math.sin(a)*r0*.72),axis=1) for a in np.arange(12)*PI/6]
    k.lathe('llanta',[(.0,yf+.004),(.030,yf+.004),(.034,yf-.004),(.055,yf-.012),(.06,yf-.05)],20,axis=1); k.lathe('car_trim',[(0,yf+.006),(.020,yf+.006)],14,axis=1)
    for i in range(5): a = 2*PI*i/5+.3; k.cyl('steel_galv',(math.cos(a)*.047,yf-.03,math.sin(a)*.047),(math.cos(a)*.047,yf-.006,math.sin(a)*.047),.008,8)

def asiento(k, x, y, w=.50, banco=False, alto=1.):
    def cojin(c, s, R=None):                                   # cojín mullido: elipsoide superpuesto a una caja
        V, N, U, F = [], [], [], []; n, m = 14, 10; e = .42; R = np.eye(3) if R is None else R
        sp = lambda v: math.copysign(abs(v)**e,v)
        for i in range(m+1):
            ph = -PI/2+PI*i/m
            for j in range(n+1): th = 2*PI*j/n; p = np.array((sp(math.cos(ph))*sp(math.cos(th))*s[0]/2,sp(math.cos(ph))*sp(math.sin(th))*s[1]/2,sp(math.sin(ph))*s[2]/2)); nn = norm(np.array((p[0]/s[0]**2,p[1]/s[1]**2,p[2]/s[2]**2))+1e-9); V.append(R@p+np.array(c)); N.append(R@nn); U.append((j*.05,i*.05))
        for i in range(m):
            for j in range(n): q = i*(n+1)+j; F.append((q,q+1,q+n+2,q+n+1))
        k.emit('car_tela',V,N,U,F)
    R = roty(-.28); z = k.asz
    cojin((x,y,z),(.52,w,.17)); cojin((x-.31,y,z+.36*alto),(.16,w*.96,.66*alto),R); [cojin((x+.02,y+s*w*.43,z+.03),(.48,.07,.18)) for s in SY]
    for q in ((0,) if not banco else ()): cojin((x-.31-.13*alto,y+q,z+.77*alto),(.10,.27,.19),R); [k.cyl('steel_galv',(x-.30-.12*alto,y+q+s*.06,z+.60*alto),(x-.31-.13*alto,y+q+s*.06,z+.73*alto),.007,6) for s in SY]

def viste(k, c, kind):
    d = c.d; S = c.S; pick = lambda f: [n for n in c.cells if f(n)]; side = lambda n: n[0] not in ('F','T'); num = d['puertas']; van = kind in ('furgoneta','camion')
    faro = {('F',5,3),('F',6,3),(0,3)}; piloto = {('T',5,3),('T',6,3),(12,3)} if not van else {('T',5,3),('T',5,2)}
    reja = {('F',7,3),('F',8,3)}|({('F',7,2),('F',8,2)} if kind in ('suv','berlina','gran','furgoneta','camion') else set()); toma = {('F',7,0),('F',8,0)}|({('F',6,0)} if kind not in ('turismo','suv','taller') else set())|({('F',7,1),('F',8,1)} if kind in ('turismo','suv','taller') else set())|({('F',5,0),('F',5,1),('F',7,1),('F',8,1)} if kind == 'deportivo' else set())
    V = {'par': [(5,r) for r in (6,7,8)], 'luna': [(10,r) for r in (6,7,8)] if not van else [], 'd1': [(6,5)], 'd2': [(8,5)] if num == 5 else [], 'q': [(9,5)] if kind in ('suv','turismo','berlina','taller') else [], 'd3': [(8,5)] if num == 3 else []}
    win = {q for v in V.values() for q in v}; pil = {(7,5)}|({(5,5)} if True else set())
    RUE = (c.xf,c.xr); bajo = d.get('plastico')
    for n in c.cells:
        b = n[:-1]; 
        if b in win or b in faro or b in piloto or b in reja or b in toma: continue
        lower = (side(n) and n[1] == 0) or (n[0] in 'FT' if isinstance(n[0],str) else False) and n[2] == 0
        tras = (n[0] in ('T','F') and n[2] == 0) or (side(n) and n[0] in (0,1,11,12) and n[1] == 0); mat = 'car_trim' if (lower and bajo) or tras or (b == (7,5) and not van) else 'car_paint'
        if kind == 'taller' and side(n) and n[0] <= 4 and n[1] >= 6:
            if n[0] == 0: c.patch(mat,[n],5,6,0,(0,0,.5,1))
            continue
        if side(n) and n[1] <= 4 and n[0] in (1,2,3,4,8,9,10,11): c.arch(mat,n,RUE); c.arch('car_inner',n,RUE,4,4,-.028,True) if n[1] >= 2 else None
        else:
            hi = 6 if side(n) and n[1] >= 5 else 5; c.patch(mat,[n],hi,hi)
            if side(n): c.patch('car_techo' if n[1] >= 6 and 6 <= n[0] < 10 else 'car_inner',[n],3,3,-.03,back=True)
    # lunas con su goma
    def luna(cs, sy, tint='car_luna'):
        names = [(*q,sy) for q in cs]
        for n in names: c.patch(tint,[n],6,6,-.012)
        lo, hi = min(q[1] for q in cs), max(q[1] for q in cs)
        for n in names:
            e = .045 if n[1] >= 6 else .05; m = 'car_trim'; r = n[1]
            if n[1] >= 6: bx = [(0,0,.05,1),(.95,0,1,1)]+([(0,0,1,.10)] if r == lo else [])
            else: bx = [(0,0,.045,1),(.955,0,1,1),(0,0,1,.05),(0,.93,1,1)]
            for q in bx: c.patch(m,[n],1 if q[2]-q[0] < .2 else 6,1 if q[3]-q[1] < .2 else 6,-.0105,q); 
            for q in bx: c.patch('car_trim',[n],1 if q[2]-q[0] < .2 else 6,1 if q[3]-q[1] < .2 else 6,-.0125,q,back=True)
    for q in V.values():
        for sy in SY:
            if q: luna(q,sy)
    # faros: caja oscura, óptica, tira de día y cristal por delante
    def optica(cs, sy, front):
        for q in cs:
            n = (*q,sy); s0 = side(n); u0 = (lambda a,b: (a,b)); c.patch('car_faro' if front else 'car_pilotob',[n],4,4,-.05 if front else -.03)
            if front:
                c.patch('emis_faro',[n],8,1,-.014,(0,.80,1,.92)) if not s0 else c.patch('emis_faro',[n],4,1,-.014,(0,.80,.9,.92)); c.patch('car_lente',[n],6,6,0)
                if not s0 and kind != 'deportivo' or (not s0 and q[1] == 5): p, nn = S(n,.5,.42,-.034); R = np.stack([np.cross((0,0,1.),nn)/np.linalg.norm(np.cross((0,0,1.),nn)),np.cross(nn,np.cross((0,0,1.),nn)/np.linalg.norm(np.cross((0,0,1.),nn))),nn],1); k.push(p,R=R); k.lathe('llanta',[(.058,.0),(.056,.018),(.046,.010),(.042,.0)],22); k.lathe('emis_optica',[(.043,.002),(.03,.014),(0,.019)],18); k.pop()
            else: c.patch('emis_freno',[n],8,1,-.012,(0,.62,1,.86) if not s0 else (.1,.62,1,.86)); c.patch('emis_ambar',[n],4,1,-.012,(.1,.2,.9,.38)) if not s0 and q[1] == 5 else None; c.patch('car_lenter',[n],6,6,0)
        edge = [(*q,sy) for q in cs]
        for n in edge: c.patch('car_seam',[n],6,1,.0008,(0,0,1,.02)); c.patch('car_seam',[n],6,1,.0008,(0,.98,1,1))
    for sy in SY: optica([q for q in faro],sy,True); optica([q for q in piloto],sy,False)
    for q in reja|toma:
        for sy in SY:
            n = (*q,sy); c.patch('car_trim',[n],4,4,-.045); m = 4 if q in reja else 3
            for i in range(m): v = (i+.5)/m; c.patch('car_cromo' if q in reja and kind in ('berlina','suv','gran') else 'car_trim',[n],6,1,-.006,(0,v-.07,1,v+.07)); c.patch('car_trim',[n],6,1,-.03,(0,v-.10,1,v-.07))
            for e in ((0,0,1,.05),(0,.95,1,1)): c.patch('car_trim',[n],6,1,.001,e)
    # juntas, tiradores, molduras
    xw = c.xf-c.RA-.02; B = d['B']; zb = lambda x: float(np.interp(x,[p[0] for p in d['belt']],[p[1] for p in d['belt']])); z0 = d['z'][0]+.10; xr = c.xr+c.RA; A = xw-.13
    for sy in SY:
        sd = lambda x, z: c.side(x,z,sy); J = lambda P, **q: c.seam(dens(P),sd,**q)
        J([(A,z0),(A-.0,zb(A)-.10),(A-.02,zb(A)-.022)]); J([(A,z0),(B+.02,z0)]); J([(B,z0-.0),(B,zb(B)-.01)]); J([(B,z0),(A,z0)])
        if num == 5: q = xr+.06; J([(B,z0),(q+.03,z0),(q-.02,z0+.16),(q-.05,.62*zb(q)),(min(q-.17,d['C']+.02),zb(q)-.012)])
        if van:
            if sy < 0: J([(B-.03,z0),(-1.0,z0),(-1.0,zb(0)+.62),(B-.05,zb(0)+.62),(B-.03,z0)]); c.seam(dens([(-1.0,zb(0)-.02),(-2.3,zb(0)-.02)]),sd,w=.03)
        for x in ([B+.17]+([xr+.10] if num == 5 else []) if not van else [B+.17]+([-.82] if sy < 0 else [])):
            h = sd(x,zb(x)-.115)
            if h: p, n = h; k.push(p,R=np.stack([np.array((1.,0,0)),norm(np.cross(n,(1.,0,0))) if False else norm(np.array((0,-n[2],n[1]))*(1 if n[1] > 0 else -1)),n*1.],1) if False else None); k.box('car_paint',(0,sy*.020,0),(.185,.016,.026),b=.007); [k.box('car_paint',(e*.080,sy*.008,0),(.022,.026,.022),b=.005) for e in SY]; k.box('car_trim',(0,sy*.001,0),(.13,.006,.034),b=.002); k.pop()
        c.seam(dens([(xw-.05,z0+.10),(xr+.05,z0+.10)]),sd,w=.035 if bajo else .012,mat='car_trim' if bajo else 'car_seam',off=.004)
        # retrovisor
        xm = d['cowl']-.30 if not van else d['cowl']-.42; zm = zb(xm)+.075; h = sd(xm,zb(xm)-.03); y0 = abs(h[0][1]) if h else d['W']; ym = y0+.13
        k.sweep('car_trim',[(xm-.01,sy*(y0-.02),zm-.09),(xm,sy*(y0+.05),zm-.06),(xm,sy*(ym-.03),zm-.02)],[.026,.020,.018],8)
        V0, N0, U0, F0 = [], [], [], []; hh = .155 if van else .072
        for i in range(11):
            ph = -PI/2+PI*i/10
            for j in range(17): th = 2*PI*j/16; sp = lambda v, e=.7: math.copysign(abs(v)**e,v); q = np.array((sp(math.cos(ph))*max(0,math.cos(th))**.8*.10+(-.0),sp(math.cos(ph))*sp(math.sin(th))*.115,sp(math.sin(ph))*hh)); V0.append(q+np.array((xm-.02,sy*ym,zm))); N0.append(norm(np.array((q[0]/.01,q[1]/.0132,q[2]/hh**2))+1e-6)); U0.append((0,0))
        F0 = [(i*17+j,i*17+j+1,i*17+j+18,i*17+j+17) for i in range(10) for j in range(16)]; k.emit('car_paint',V0,N0,U0,F0); k.box('car_trim',(xm-.021,sy*ym,zm),(.010,.19,hh*1.55),b=.004); k.box('car_espejo',(xm-.027,sy*ym,zm),(.004,.172,hh*1.38),b=.001)
        for a, xx in ((c.xf,1),(c.xr,1)):                      # labio del paso de rueda y bajo oscuro
            P = [(a+c.RA*math.cos(t)*1.0+.0,c.RW+c.RA*math.sin(t)) for t in np.linspace(math.asin(max(-1,(d['z'][0]-c.RW)/c.RA)),PI-math.asin(max(-1,(d['z'][0]-c.RW)/c.RA)),30)]; H = [c.side(x+(x-a)*.012,z+(z-c.RW)*.012,sy) for x,z in P]; W = [(p,h) for p,h in zip(P,H) if h]
            if len(W) > 3:
                m = 'car_trim' if bajo else 'car_paint'; V1, N1 = [], []
                for (x,z),(p,n) in W: r = norm(np.array((x-a,0,z-c.RW))); y = abs(p[1]); q = np.array((x,sy*y,z)); V1 += [q+r*(.034 if bajo else .004)+np.array((0,sy*.004,0)),q+np.array((0,sy*.007,0)),q+np.array((0,-sy*.05,0))-r*.0]; N1 += [np.array((0,sy,0))+r*.4,np.array((0,sy,0))-r*.5,-r]
                N1 = [norm(n) for n in N1]; F1 = [t for i in range(len(W)-1) for t in ((3*i,3*i+3,3*i+4,3*i+1),(3*i+1,3*i+4,3*i+5,3*i+2))]; g = np.cross(V1[F1[0][1]]-V1[F1[0][0]],V1[F1[0][2]]-V1[F1[0][0]]); F1 = F1 if g[1]*sy > 0 else [f[::-1] for f in F1]; k.emit(m,V1,N1,[(0,0)]*len(V1),F1)
            T = np.linspace(-.35,PI+.35,18); yi, yo = c.d['W']*(.76 if kind == 'taller' else .60), c.d['W']*.955; V2 = [(a+(c.RA+.002)*math.cos(t),sy*y,c.RW+(c.RA+.002)*math.sin(t)) for t in T for y in (yo,yi)]; V2.append((a,sy*yi,c.RW)); m = len(V2)-1; F2 = [(2*i,2*i+1,2*i+3,2*i+2) for i in range(17)]+[(m,2*i+3,2*i+1) for i in range(17)]; k.emit('car_well',V2,[(0,sy,0)]*len(V2),[(0,0)]*len(V2),F2); k.emit('car_well',V2,[(0,sy,0)]*len(V2),[(0,0)]*len(V2),[f[::-1] for f in F2])
    hx = lambda x, y: c.top(x,y); cw = d['cowl']; xn, xt = d['xn'], d['xt']; W = d['W']
    for sy in SY if kind != 'taller' else (): c.seam(dens([(cw+.02,sy*W*.80),(xn-.42,sy*W*.76),(xn-.22,sy*W*.60)]),hx)
    kind == 'taller' or c.seam(dens([(xn-.22+.06*(1-(y/W/.6)**2),y) for y in np.linspace(-W*.6,W*.6,13)],.1),hx)
    if kind in ('berlina','deportivo','gran'): [c.seam(dens([(d['dk']-.10,sy*W*.72),(xt+.16,sy*W*.70)]),hx) for sy in SY]
    fr = lambda y, z: c.front(y,z,-1)
    if kind in ('turismo','suv','taller'):
        zz = d['belt'][0][1]; c.seam(dens([(-W*.62,zz-.02),(-W*.66,zz*.72),(-W*.5,d['z'][1]+.12),(W*.5,d['z'][1]+.12),(W*.66,zz*.72),(W*.62,zz-.02)]),fr)
    if kind in ('berlina','deportivo','gran'): c.seam(dens([(-W*.62,d['z'][2]+.03),(W*.62,d['z'][2]+.03)]),fr)
    if van: c.seam(dens([(0,d['z'][0]+.1),(0,2.0)]),fr); [c.seam(dens([(sy*W*.86,d['z'][0]+.12),(sy*W*.86,1.98)]),fr) for sy in SY]; (lambda h: h and k.box('car_trim',h[0]+np.array((-.012,0,0)),(.03,.05,.20),b=.01))(fr(-.09,1.06))
    # matrículas
    for sg in (1,-1):
        h = c.front(0,d['z'][1]+(.045 if sg > 0 else .24 if kind in ('turismo','suv','taller') else .06),sg)
        if h: p, n = h; k.box('car_trim',(p[0]+sg*.010,0,p[2]),(.018,.54,.125),b=.004); k.box('matricula',(p[0]+sg*.020,0,p[2]),(.006,.52,.108),b=.002)
    # limpias, antena, escape, bajos
    for y0, y1 in ((.42,-.12),(-.10,-.62)) if not van else ((.55,-.1),(-.12,-.72)):
        Q = [hx(lerp(cw+.03,cw-.04,t),lerp(y0,y1,t)*W) for t in np.linspace(0,1,7)]; Q = [p+n*.018 for p,n in [q for q in Q if q]]; k.sweep('car_trim',Q,.007,6) if len(Q) > 2 else None
    h = hx(d['rr']+.18,0)
    if h: p, n = h; k.lathe('car_paint',[(.05,-.02),(.045,.0),(.018,.045),(0,.05)],12,p)
    for sy in ((1,-1) if kind in ('deportivo','berlina','gran') else (1,)): k.lathe('car_cromo',[(.036,0),(.040,.01),(.040,.14),(.034,.14),(.032,.02)],16,(xt+.10,sy*W*.55,d['z'][0]+.02),axis=0); 
    k.box('car_well',((xn+xt)/2,0,d['z'][0]+.015),(d['L']-.80,W*1.60,.03),b=.004)
    if kind == 'deportivo':
        k.box('car_trim',(xt+.10,0,d['z'][0]+.02),(.22,W*1.3,.05),b=.012); [k.box('car_trim',(xt+.07,y,d['z'][0]+.045),(.20,.014,.07),b=.004) for y in (-.45,-.27,-.09,.09,.27,.45)]
        c.seam([(xt+.12+.05*(1-(y/W/.66)**2),y) for y in np.linspace(-W*.66,W*.66,15)],hx,w=.07,mat='car_trim',rise=.012)
    if d.get('barras'): [(lambda A: k.sweep('car_cromo',smooth([A[0]-np.array((0,0,.01))]+[p+np.array((0,0,.04)) for p in A[1:-1]]+[A[-1]-np.array((0,0,.01))],4),.014,8))([hx(x,sy*(d['Wr']-.09))[0] for x in np.linspace(d['head']-.30,d['rr']+.32,8)]) for sy in SY]
    if kind == 'camion': caja(k,d)
    if c.lod: return
    # interior ------------------------------------------------------------------
    k.asz = (d['z'][0]+.27) if not van else .92; f0 = d['z'][0]+.05; xs = d['head']-.42; yw = W*.44
    if van: xs = d['head']-.30
    k.box('car_moqueta',((cw+max(xt+.3,c.xr+.1))/2-.1,0,f0+.02),(cw-max(xt+.3,c.xr+.1)-.2,W*1.62,.03),b=.004)
    al = min(1,(d['H']-(.10 if kind != 'deportivo' else .24)-k.asz)/.90); [asiento(k,xs,sy*yw,alto=al) for sy in SY]
    if num == 5: asiento(k,max(xs-.86,d['rr']+.40),0,W*1.36,True,min(al,.80))
    if van: k.box('car_inner',(d['B']-.32,0,(f0+d['H'])/2),(.03,W*1.72,d['H']-f0-.16),b=.004)
    zd = zb(cw)-.02; dash = [(cw+.02,zd-.02),(cw-.18,zd+.012),(cw-.34,zd-.01),(cw-.42,zd-.075),(cw-.38,zd-.20),(cw-.26,zd-.34),(cw-.05,zd-.40)]; V3 = [(x,sy*W*.83,z) for sy in SY for x,z in dash]; m = len(dash); import car as OLD
    OLD.surface(k,'car_inner',V3,[(i,i+1,i+1+m,i+m) for i in range(m-1)],.7); OLD.surface(k,'car_inner',V3,[(i+m,i+1+m,i+1,i) for i in range(m-1)],.7)
    k.box('car_inner',(xs+.25,0,f0+.20),(.95,.24,.30),b=.03); k.cyl('car_trim',(xs+.38,0,f0+.33),(xs+.34,0,f0+.46),.012,8); k.lathe('car_trim',[(0,-.02),(.024,-.01),(.026,.012),(0,.026)],12,(xs+.335,0,f0+.475))
    k.box('car_pantalla',(cw-.40,0,zd-.02),(.018,.26,.15),R=roty(-.15),b=.006); k.box('car_pantalla',(cw-.385,yw,zd-.015),(.018,.30,.10),R=roty(-.2),b=.006); [k.box('car_trim',(cw-.425,y,zd-.075),(.02,.17,.05),b=.008) for y in (-W*.72,W*.74,-.0)]
    c0 = np.array((cw-.58,yw,zd-.06)); a = norm(np.array((-.90,0,.42))); u = np.array((0,1.,0)); v = np.cross(a,u); k.sweep('car_trim',[c0+(u*math.cos(t)+v*math.sin(t))*.185 for t in np.linspace(0,2*PI,28,endpoint=False)],.0155,8,closed=True); k.cyl('car_trim',c0,c0-a*.24,.03,10); [k.beam('car_trim',c0+(u*math.cos(t)+v*math.sin(t))*.04,c0+(u*math.cos(t)+v*math.sin(t))*.18,.034,.016) for t in (.12,PI-.12,-PI/2 if v[2] > 0 else PI/2)]; k.lathe('car_trim',[(0,-.03),(.06,-.02),(.062,.012),(0,.024)],16,c0)
    r = c.top(d['head']-.02,0); r and k.box('car_trim',r[0]+np.array((-.06,0,-.10)),(.03,.22,.065),b=.012)

def construye(kind, lod=0):
    k = Kit(); k.seg = 9; c = Coche(k,**{**COMUN,**(TALLER if kind == 'taller' else MODELOS[kind])}); c.lod = lod; viste(k,c,kind); return k, c
def main():
    import glb; out = sys.argv[1]; M = []; D = {}
    def suma(n, k): T = 0; [(M.append((f'{n}__{m}',m,dict(POSITION=np.concatenate(b.v),NORMAL=np.concatenate(b.n),TEXCOORD_0=np.concatenate(b.uv)),glb.tris(b.f)))) for (g,m), b in k.bufs.items()]; return sum(len(glb.tris(b.f)) for b in k.bufs.values())
    for kind in (*MODELOS,'taller'):
        k, c = construye(kind); d = c.d; a = suma(kind,k); b = suma(kind+'_l',construye(kind,1)[0]); r = Kit(); r.seg = 9; rueda(r,d['llanta'],d['RW'],.235 if kind == 'deportivo' else .20 if kind == 'turismo' else .22)
        D[kind] = dict(xf=d['xf'],xr=d['xr'],y=round(d['W']-.125,3),RW=d['RW'],L=d['L'],W=d['W'],H=d['H'],xn=d['xn'],xt=d['xt'],asiento=[round(d['head']-(.30 if d['H'] > 2 else .42),2),round(k.asz,3),round(d['W']*.44,2)],volante=[round(d['cowl']-.58,2),round(float(np.interp(d['cowl'],[p[0] for p in d['belt']],[p[1] for p in d['belt']]))-.08,2)],suelo=round(d['z'][0]+.09,2)); print(kind,a,'cerca',b,'lejos',suma(kind+'_r',r),'por rueda')
    c = construye('taller')[1]; k = Kit(); k.seg = 9; capo(k,c); suma('taller_capo',k)
    glb.write(out,M); json.dump(D,open(os.path.splitext(out)[0]+'.json','w'))
if __name__ == '__main__' and len(sys.argv) < 3: main()
