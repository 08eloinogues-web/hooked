"""El vivero de Villagrís: tres especies que no existen, de la semilla a la flor, sus macetas y lo que dan.
Rescoldo da brasas (piñas de escamas que parecen ascuas), Escarcha da copos (racimos de agujas heladas) y Duermevela da plumas (colgantes que se encienden al caer la tarde).
Mismas convenciones que organ.py: -y es el frente; las plantas nacen en el origen, a ras de tierra; lo suelto va centrado. UV.y de hojas y escamas = 0 en la base y 1 en la punta."""
import math, random
import numpy as np
from kit import norm, smooth
PI = math.pi; GA = 2.39996
def base(d):
    d = norm(d); a = norm(np.cross(d,(0,0,1.0) if abs(d[2]) < .95 else (1.0,0,0))); return d, a, np.cross(a,d)
def hoja(k, m, o, az, L, w, sube=.6, cae=.9, forma='lanza', n=8, pliegue=.35, giro=0., onda=0.):
    """Una hoja con nervio, borde y curva: sale de `o` hacia `az`, sube y luego se vence."""
    o = np.array(o,float); d = np.array([math.cos(az),math.sin(az),0]); P = [o+d*L*(t-.12*t*t)+np.array([0,0,L*(sube*t-cae*t*t)]) for t in np.linspace(0,1,n+1)]; V, N, U, F = [], [], [], []; S0 = np.array([-math.sin(az),math.cos(az),0]); cols = (-1,-.5,0,.5,1)
    for j,p in enumerate(P):
        t = j/n; T = norm(P[min(j+1,n)]-P[max(j-1,0)]); up = norm(np.cross(T,S0)); up = up if up[2] > 0 or t > .6 else -up; g = giro*t; S = S0*math.cos(g)+up*math.sin(g); Un = np.cross(S,T); Un = Un if Un[2] > -.3 else -Un
        a = dict(lanza=math.sin(PI*min(1,t*.9+.07))**.75, remo=(.16 if t < .22 else .16+.84*math.sin(PI*(t-.22)/.80)**.55), lobulo=math.sin(PI*min(1,t*.92+.05))**.6*(.86+.16*math.cos(j*PI)), cinta=min(1,t*5+.35)*(1-t**3)**.6, gorda=math.sin(PI*min(1,t*.78+.2))**.5)[forma]*w
        for c in cols: V.append(p+S*c*a+Un*(abs(c)**1.4*a*pliegue+onda*a*math.sin(t*17+c*3)*abs(c))); N.append(norm(Un-S*c*pliegue*1.1)); U.append((c*.5+.5,t))
    for j in range(n):
        for s in range(4): q = j*5+s; F.append((q,q+5,q+6,q+1))
    k.emit(m,V,N,U,F,raw=True)
def escama(k, m, o, d, L, w, abre=.5, v0=0., v1=1.):
    """Una escama: cuatro caras, punta y panza. d = hacia dónde mira el eje; abre = cuánto se separa."""
    d, a, b = base(d); o = np.array(o,float); mid = o+d*L*.5+b*L*abre*.32; tip = o+d*L*.94+b*L*abre*.75; V = [o-a*w*.35,o+a*w*.35,mid-a*w*.5,mid+b*w*.16,mid+a*w*.5,tip]; n = norm(b+d*.25)
    k.emit(m,V,[norm(n-a*.5),norm(n+a*.5),norm(n-a*.7),n,norm(n+a*.7),norm(n+d*.6)],[(0,v0),(1,v0),(0,(v0+v1)/2),(.5,(v0+v1)/2),(1,(v0+v1)/2),(.5,v1)],[(0,1,3),(0,3,2),(1,4,3),(2,3,5),(3,4,5)],raw=True)
def brasa(k, o, d, s, abre=.8, n=90, r=None):
    """Piña de Rescoldo: escamas en espiral, oscuras por dentro y al rojo en la punta."""
    r = r or random.Random(1); d, a, b = base(d); o = np.array(o,float); k.sweep('tallo_p',[o-d*s*.1,o+d*s*.85],[s*.12,s*.05],7)
    for i in range(n):
        t = (i+.5)/n; A = i*GA; R = s*.36*math.sin(PI*(t*.86+.1))**.75; rad = a*math.cos(A)+b*math.sin(A); p = o+d*s*(t*1.02)+rad*R*.62; q = norm(d*(.55+t*.9)+rad*(1.15-t*.7)*(.5+abre*.35)); L = s*(.34-.12*t)*(1+r.uniform(-.14,.14)); u, e, _ = base(q); V = [p-e*L*.2,p+e*L*.2,p+q*L*.5-e*L*.42,p+q*L*.5+norm(rad+d*.2)*L*.2,p+q*L*.5+e*L*.42,p+q*L+rad*L*.12]; nn = norm(rad+d*.35)
        k.emit('flor_r',V,[norm(nn-e*.4),norm(nn+e*.4),norm(nn-e*.8),nn,norm(nn+e*.8),norm(nn+d*.5)],[(0,0),(1,0),(0,.5),(.5,.55),(1,.5),(.5,1)],[(0,1,3),(0,3,2),(1,4,3),(2,3,5),(3,4,5)],raw=True)
    for i in range(int(n*.4)): A = i*GA+1; t = .2+.75*((i*.618)%1); rad = a*math.cos(A)+b*math.sin(A); p = o+d*s*t+rad*s*.3; k.sweep('pelo_r',smooth([p,p+rad*s*.13+d*s*.05,p+rad*s*.2+d*s*.15],2),[s*.008,s*.006,s*.005,s*.004,s*.003],4)
def copo(k, o, s, n=46, r=None):
    """Racimo de Escarcha: agujas translúcidas que salen de bolitas apretadas."""
    r = r or random.Random(2); o = np.array(o,float)
    for j in range(7):
        A = j*GA; z = -.45+j*.16; c = o+np.array([math.cos(A)*s*.17,math.sin(A)*s*.17,z*s*.8]); m = n//7
        k.lathe('flor_e',[(0,-s*.10),(s*.075,-s*.07),(s*.105,0),(s*.075,s*.07),(0,s*.10)],8,c,crease=2)
        for i in range(m):
            z2 = 1-2*(i+.5)/m; R = math.sqrt(1-z2*z2); q = norm(np.array([math.cos(i*GA+j)*R,math.sin(i*GA+j)*R,z2])+(c-o)/s*1.3); u, e, f = base(q); L = s*r.uniform(.17,.30); w = s*.034; p = c+q*s*.07; V = [p+e*w,p+f*w,p-e*w,p-f*w,p+q*L]; F = [(i2,(i2+1)%4,4) for i2 in range(4)]; k.emit('flor_e',V,[e,f,-e,-f,q],[(0,.1),(.3,.1),(.6,.1),(.9,.1),(.5,1)],F,raw=True)
def pluma(k, o, L, r=None, n=15, d=(0,0,-1.), lado=(0,0)):
    """Colgante de Duermevela: cuentas que menguan entre barbas finas."""
    r = r or random.Random(3); o = np.array(o,float); P = [o+np.array([lado[0]*L*.35*math.sin(t*1.6),lado[1]*L*.35*math.sin(t*1.6),0])+np.array(d,float)*L*t for t in np.linspace(0,1,n+1)]; k.sweep('tallo_d',P,[L*.014*(1-.7*i/n) for i in range(n+1)],5)
    for i in range(n):
        t = i/n; p = P[i]; R = L*.075*(math.sin(PI*(t*.82+.14))**.7); k.lathe('flor_d',[(0,-R),(R*.8,-R*.6),(R*.85,R*.4),(0,R*.95)],7,p,crease=2)
        for q in range(3): A = q*2.0944+i*.7; e = np.array([math.cos(A),math.sin(A),-.55]); escama(k,'barba_d',p+e*R*.6,e,L*(.15-.07*t),L*.03,.5)

GANCHOS = {}
def rescoldo(k, u, seed=1, poda=None):
    r = random.Random(seed); H = .07+.50*u; tr = smooth([(0,0,-.03),(.012*u,.01,H*.3),(-.014*u,-.008,H*.65),(.008,.004,H)],5); k.sweep('tallo_p',tr,[.004+.0105*u*(1-.6*i/(len(tr)-1)) for i in range(len(tr))],9); n = int(4+15*u); at = lambda t: np.array(tr[min(len(tr)-1,int(t*(len(tr)-1)))])
    if u < .2: [hoja(k,'hoja_r',at(.9),a,.06+.03*(i>1),.018,.55,.5,'remo',6) for i,a in enumerate((.3,3.3,1.9,5.0))]; return
    for i in range(n): t = .12+.80*i/n; a = i*GA+r.uniform(-.25,.25); L = (.12+.17*u)*(1.15-.65*t)*r.uniform(.85,1.12); hoja(k,'hoja_r',at(t),a,L,L*.27,.62+t*.5,.62,'lobulo',15,.25,r.uniform(-.3,.3),.10)
    if u < .5: return
    m = 3 if u < .7 else 5 if u < .9 else 7
    for i in range(m):
        t = .5+.5*i/max(1,m-1) if i < m-1 else 1; a = i*GA+.6; o = at(t); q = np.array([math.cos(a),math.sin(a),0]); l = (0 if i == m-1 else .085+.05*u*(1-t)+.03); e = o+q*l+np.array([0,0,l*1.25+.012]); l and k.sweep('tallo_p',smooth([o,o+q*l*.7+np.array([0,0,l*.3]),e],4),[.0052-.0002*j for j in range(9)],7); s = (.028 if u < .7 else .055 if u < .9 else .092)*(1.12 if i == m-1 else r.uniform(.8,1.02)); poda.append((e+norm(q*.22*(l>0)+np.array([0,0,1.]))*.038*s/.092, norm(q*.22*(l>0)+np.array([0,0,1.])))) if poda is not None else brasa(k,e,q*.22*(l>0)+np.array([0,0,1.]),s,.25 if u < .9 else .85,30 if u < .7 else 54 if u < .9 else 84,r); [hoja(k,'hoja_r',e,a+j*2.1,s*1.05,s*.2,.35,.7,'lanza',5) for j in range(3)]
def escarcha(k, u, seed=2, poda=None):
    r = random.Random(seed); k.lathe('tallo_e',[(.010+.012*u,-.03),(.012+.014*u,.01),(.004,.03+.03*u),(0,.035+.03*u)],12); n = int(5+25*u)
    for i in range(n): t = i/n; a = i*GA; L = (.045+.17*u)*(1-.55*t)*r.uniform(.9,1.1); hoja(k,'hoja_e',(math.cos(a)*.01,math.sin(a)*.01,.012+.05*u*t),a,L,L*.20,.35+1.25*t,.42+.2*t,'gorda',9,.55,0,.03)
    if u < .5: return
    m = 3 if u < .7 else 6 if u < .9 else 8
    for i in range(m):
        a = i*GA+.4; h = (.15+.21*u)*(1-.055*i)*r.uniform(.92,1.08); q = np.array([math.cos(a),math.sin(a),0]); R = .035+.105*math.sqrt(i/m); e = q*R+np.array([0,0,h]); k.sweep('tallo_e',smooth([(0,0,.03),q*R*.45+np.array([0,0,h*.5]),e],5),[.0052-.00025*j for j in range(11)],7); [hoja(k,'hoja_e',q*R*.45+np.array([0,0,h*(.42+.2*j)]),a+j*2.6+1,.05,.010,.6,.6,'gorda',5,.5) for j in range(2)]; poda.append((e+np.array([0,0,.006]), np.array([0,0,1.]))) if poda is not None else copo(k,e+np.array([0,0,.01]),.045 if u < .7 else .085 if u < .9 else .125,21 if u < .7 else 42 if u < .9 else 77,r)
def duermevela(k, u, seed=3, poda=None):
    r = random.Random(seed); n = 1 if u < .2 else 3 if u < .5 else 5 if u < .9 else 6
    for i in range(n):
        a = i*GA+.2; q = np.array([math.cos(a),math.sin(a),0]); H = (.09+.62*u)*(1-.09*i)*r.uniform(.94,1.05); R = (.02+.23*u)*(1 if i else .5); P = smooth([(0,0,-.03),q*R*.12+np.array([0,0,H*.5]),q*R*.5+np.array([0,0,H*.94]),q*R+np.array([0,0,H]),q*R*1.38+np.array([0,0,H*.90])],6); m = len(P); k.sweep('tallo_d',P,[(.0042+.0052*u)*(1-.72*j/(m-1)) for j in range(m)],8)
        for j in range(int(3+6*u)): t = .08+.74*j/(3+6*u); hoja(k,'hoja_d',P[int(t*(m-1))],a+j*GA+1,(.08+.17*u)*(1.1-.5*t)*r.uniform(.85,1.1),.011+.011*u,.9,1.05,'cinta',7,.3,r.uniform(1.2,2.6),.05)
        if u >= .5:
            c = 2 if u < .7 else 3
            for j in range(c): p = P[m-1-j*3]; poda.append((p-np.array([0,0,.092]), np.array([0,0,1.]))) if poda is not None and j < 2 else pluma(k,p,(.06 if u < .7 else .12 if u < .9 else .185)*(1-.16*j)*r.uniform(.9,1.1),r,7 if u < .7 else 11 if u < .9 else 15,lado=(q[0]*.3,q[1]*.3))
FASES = (.14,.36,.62,.82,1.0)
def saco(k, m):
    V, N, U, F = [], [], [], []; nx, nz = 14, 18
    for s in (-1,1):
        q0 = len(V)
        for j in range(nz+1):
            for i in range(nx+1): x = i/nx*2-1; z = j/nz*2-1; g = max(0,(1-abs(x)**3.2)*(1-abs(z)**4))**.55; V.append((x*.17*(1-.05*(1-abs(z))),s*(.062*g+.004*math.sin(x*9+z*7)*g+.002),z*.24)); N.append(norm((x*.7*abs(x)**2,s*1.0,z*.5*abs(z)**3))); U.append((x*.5+.5,z*.5+.5))
        for j in range(nz):
            for i in range(nx): q = q0+j*(nx+1)+i; f = (q,q+1,q+nx+2,q+nx+1); F.append(f if s < 0 else f[::-1])
    k.emit(m,V,N,U,F,raw=True)
def add(out, new, label):
    for n, f in (('rescoldo',rescoldo),('escarcha',escarcha),('duermevela',duermevela)):
        for i, u in enumerate(FASES): f(new(f'pl_{n}{i}'),u,7+i)
        g = []; f(new(f'pl_{n}5'),1.0,11,g); GANCHOS[n] = [[round(float(p[0]),4),round(float(p[2]),4),round(float(-p[1]),4),round(float(d[0]),3),round(float(d[2]),3),round(float(-d[1]),3)] for p,d in g]
    import json, os; json.dump(GANCHOS, open(os.path.join(os.path.dirname(__file__),'../../src/play/base/ganchos.json'),'w'))
    r = random.Random(9)
    k = new('brasa'); brasa(k,(0,0,-.038),(0,0,1),.092,.8,110,r); [hoja(k,'hoja_r',(0,0,-.036),j*2.1,.05,.012,-.1,.5,'lanza',5) for j in range(3)]; k.sweep('tallo_p',[(0,0,-.062),(0,0,-.036)],.0045,7)
    k = new('copo'); copo(k,(0,0,.004),.125,77,r); k.sweep('tallo_e',[(0,.004,-.082),(0,0,-.04)],.004,7)
    k = new('pluma'); pluma(k,(0,0,.092),.185,r,15,lado=(.25,0)); k.sweep('tallo_d',smooth([(0,0,.09),(-.012,0,.104),(-.03,0,.104)],4),.003,6)
    # macetas, con el borde a z = 0.0 en la tierra: barro, esmalte y bidón cortado
    k = new('mac0'); k.lathe('terracotta',[(0,-.135),(.078,-.135),(.084,-.128),(.106,.004),(.116,.006),(.120,.012),(.120,.036),(.114,.042),(.106,.040),(.103,.012),(.098,-.008),(0,-.008)],34); k.lathe('terracotta',[(0,-.150),(.110,-.150),(.128,-.128),(.124,-.127),(.108,-.142),(0,-.142)],34)
    k = new('mac1'); k.lathe('glaze',[(0,-.20),(.10,-.20),(.125,-.185),(.158,-.09),(.160,-.02),(.150,.028),(.158,.040),(.156,.050),(.144,.050),(.138,.03),(.144,-.02),(0,-.02)],40,crease=1.2); k.lathe('wood_dark',[(0,-.225),(.13,-.225),(.13,-.202),(0,-.202)],34); [k.cyl('wood_dark',(math.cos(a)*.10,math.sin(a)*.10,-.245),(math.cos(a)*.10,math.sin(a)*.10,-.224),.016,10) for a in (.5,2.6,4.7)]
    k = new('mac2'); k.lathe('paint_navy',[(0,-.27),(.19,-.27),(.196,-.262),(.196,-.19),(.203,-.185),(.203,-.175),(.196,-.17),(.196,-.06),(.203,-.055),(.203,-.045),(.196,-.04),(.196,.05),(.204,.056),(.204,.064),(.190,.064),(.188,-.02),(0,-.02)],44); [k.sweep('canvas_rope',smooth([(s*.196,-.06,.0),(s*.25,-.045,-.03),(s*.25,.045,-.03),(s*.196,.06,.0)],5),.009,8) for s in (-1,1)]
    for i, (R, z) in enumerate(((.100,.0),(.141,.0),(.189,.0))):
        k = new(f'tierra{i}'); k.lathe('soil',[(R,-.012),(R*.86,-.002),(R*.5,.006),(0,.010)],30); [k.lathe('soil',[(0,-s),(s,-s*.2),(s*.7,s*.7),(0,s)],7,(math.cos(a)*q*R,math.sin(a)*q*R,.004)) for a,q,s in ((r.random()*6.3,r.random()**.5*.86,r.uniform(.003,.009)) for _ in range(16+i*10))]; [k.box('gravel' if False else 'concrete',(math.cos(a)*q*R,math.sin(a)*q*R,.006),(.008,.006,.005),b=.002) for a,q in ((r.random()*6.3,r.random()**.5*.85) for _ in range(6))]
    k = new('semilla_r'); k.lathe('flor_r',[(0,-.011),(.006,-.007),(.0075,.0),(.004,.009),(0,.012)],10,crease=2)
    k = new('semilla_e'); [k.lathe('flor_e',[(0,-.006),(.005,-.003),(.005,.003),(0,.006)],6,(x,y,0)) for x,y in ((0,0),(.011,.004),(-.006,.010))]
    k = new('semilla_d'); k.lathe('flor_d',[(0,-.009),(.008,-.004),(.009,.002),(.003,.012),(0,.014)],10,crease=2)
    for n, m, mm in (('sobre_r','flor_r','paper'),('sobre_e','flor_e','paper'),('sobre_d','flor_d','paper')):   # sobres de semillas: papel doblado, ventana y muestra
        k = new(n); k.box(mm,(0,0,0),(.085,.007,.125),b=.003); k.box(mm,(0,-.004,.052),(.087,.003,.024),b=.001); label(k,'sob_'+n[-1],(0,-.0052,-.006),.082,off=0); [k.lathe(m,[(0,-.008),(.005,-.0055),(.0072,-.001),(.006,.005),(0,.010)],14,(x,-.0062,z),crease=2) for x,z in ((-.010,-.004),(.007,-.016),(.004,.006))]
    k = new('saco'); saco(k,'cardboard'); label(k,'turba',(0,-.0675,.03),.24,off=0); [k.sweep('canvas_rope',[(x,-.006,.236),(x+.012,-.010,.243),(x+.024,-.006,.236)],.0016,5) for x in np.arange(-.15,.15,.026)]
    k = new('regadera')                                          # centro del cuerpo; pitorro al frente
    k.lathe('steel_galv',[(0,-.085),(.078,-.085),(.084,-.078),(.084,.05),(.088,.054),(.088,.062),(.079,.062),(.079,-.075),(0,-.075)],30); k.lathe('paint_accent',[(.0845,-.02),(.0855,-.018),(.0855,.012),(.0845,.014)],30); P = smooth([(0,-.078,-.045),(0,-.13,-.02),(0,-.19,.05),(0,-.235,.105)],6); k.sweep('steel_galv',P,[.017-.0005*i for i in range(len(P))],12); k.lathe('brass',[(0,.012),(.030,.010),(.032,.004),(.012,-.03),(0,-.03)],20,(0,-.245,.116)); k.sweep('steel_galv',smooth([(0,-.07,.058),(0,-.03,.135),(0,.05,.13),(0,.105,.06),(0,.085,-.045)],6),.0075,9)
    k = new('cestillo'); k.lathe('wood_pine',[(0,-.09),(.13,-.09),(.135,-.08),(0,-.08)],30)      # cesto de mimbre para la cosecha
    for j in range(7): z = -.075+j*.026; q = .135+.045*(j/6)**.8; k.sweep('mimbre',[(math.cos(a)*(q+.004*(-1)**(i+j)),math.sin(a)*(q+.004*(-1)**(i+j)),z) for i,a in enumerate(np.linspace(0,2*PI,28,endpoint=False))],.0125,6,closed=True)
    k.sweep('leather',[(math.cos(a)*.184,math.sin(a)*.184,.092) for a in np.linspace(0,2*PI,36,endpoint=False)],.0125,8,closed=True); k.sweep('leather',smooth([(-.184,0,.09),(-.15,0,.22),(0,0,.275),(.15,0,.22),(.184,0,.09)],7),.0105,8)
    k = new('pelusa')                                            # la única plaga del pueblo: una bola de pelo con ojos
    k.lathe('steel_black',[(0,-.012),(.013,-.006),(.014,.003),(.007,.013),(0,.014)],12,crease=2); [escama(k,'barba_d',np.array(q)*.010,q,.017,.004,.2) for q in [(math.cos(i*GA)*math.sqrt(1-z*z),math.sin(i*GA)*math.sqrt(1-z*z),z) for i,z in ((i,1-2*(i+.5)/70) for i in range(70))]]; [k.lathe('paint_white',[(0,-.0036),(.0036,0),(0,.0036)],8,(s*.0055,-.0125,.004)) or k.lathe('steel_black',[(0,-.0017),(.0017,0),(0,.0017)],6,(s*.0055,-.0158,.004)) for s in (-1,1)]
    for n, a in (('labelr','etqr'),('labele','etqe'),('labeld','etqd')): k = new(n); k.box('paper',(0,0,0),(.075,.05,.0015),b=.0003); label(k,a,(0,0,.001),.073,(1,0,0),(0,1,0),off=0)
    # el banco de cultivo: tres sitios a x -.62 0 .62, tablero a z .62, bandeja y arco para la lámpara
    k = new('bancal'); k.box('wood_plank',(0,0,.60),(2.0,.60,.045),b=.008); [k.box('wood_pine',(sx*.92,sy*.24,.29),(.07,.07,.58),b=.006) for sx in (-1,1) for sy in (-1,1)]; [k.box('wood_pine',(0,sy*.24,.16),(1.80,.045,.07),b=.006) for sy in (-1,1)]; [k.box('wood_plank',(-.78+i*.195,0,.205),(.165,.52,.022),b=.004) for i in range(9)]
    k.box('steel_galv',(0,0,.628),(1.90,.52,.010),b=.002); [k.box('steel_galv',(0,s*.262,.640),(1.92,.012,.034),b=.002) for s in (-1,1)]; [k.box('steel_galv',(s*.955,0,.640),(.012,.52,.034),b=.002) for s in (-1,1)]
    [k.sweep('steel_black',smooth([(s*.93,.25,.60),(s*.93,.25,1.40),(s*.93,.22,1.66),(s*.93,.02,1.74)],6),.013,10) for s in (-1,1)]; k.cyl('steel_black',(-.96,.02,1.74),(.96,.02,1.74),.013,12); k.sweep('rubber',smooth([(.93,.27,.66),(.96,.27,1.1),(.95,.26,1.5),(.62,.04,1.72)],7),.006,6); k.sweep('rubber',smooth([(.93,.27,.66),(1.0,.28,.4),(.98,.29,.1),(1.02,.29,.02)],6),.006,6)
    k = new('taburete'); k.lathe('wood_pine',[(0,.44),(.17,.44),(.178,.448),(.178,.468),(.17,.476),(0,.476)],34); [k.cyl('wood_pine',(math.cos(a)*.16,math.sin(a)*.16,0),(math.cos(a)*.12,math.sin(a)*.12,.445),.018,10) for a in (.5,2.07,3.64,5.21)]; k.sweep('wood_pine',[(math.cos(a)*.146,math.sin(a)*.146,.17) for a in np.linspace(0,2*PI,24,endpoint=False)],.009,7,closed=True)
    k = new('luna')                                              # la lámpara: una luna de cristal en su aro de latón, colgada de dos cables; cuelga de z = 0
    [k.cyl('steel_black',(x,0,0),(x,0,-.16),.003,6) for x in (-.16,.16)]; k.lathe('brass',[(.262,-.170),(.275,-.176),(.280,-.190),(.275,-.206),(.255,-.212),(.250,-.200)],44); k.lathe('brass',[(0,-.150),(.03,-.152),(.262,-.170),(.258,-.176),(0,-.160)],44); k.lathe('luna_cristal',[(.256,-.196),(.22,-.226),(.14,-.246),(0,-.254)],44,crease=2); k.box('brass',(0,0,-.150),(.36,.022,.010),b=.003); k.lathe('steel_black',[(0,-.150),(.045,-.150),(.045,-.115),(.02,-.10),(0,-.10)],20)
