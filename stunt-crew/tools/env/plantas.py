"""El cultivo: tres especies que no existen, de la semilla a la flor, sus macetas y lo que dan.
Rescoldo da flores compactas de escamas cobrizas, Escarcha racimos pálidos de agujas y Duermevela colgantes largos y oscuros. Cada flor tiene tres calidades.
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
    for j in range(13):
        A = j*GA; z = -.48+j*.083; g = .21*math.sin(PI*(j+.9)/14.5)**.6; c = o+np.array([math.cos(A)*s*g,math.sin(A)*s*g,z*s*.86]); m = max(6,n//13); R0 = s*r.uniform(.066,.088)
        k.lathe('flor_e',[(0,-R0),(R0*.72,-R0*.68),(R0,0),(R0*.72,R0*.68),(0,R0)],8,c,crease=2)
        for i in range(m):
            z2 = 1-2*(i+.5)/m; R = math.sqrt(1-z2*z2); q = norm(np.array([math.cos(i*GA+j)*R,math.sin(i*GA+j)*R,z2])+(c-o)/s*1.5); u, e, f = base(q); L = s*r.uniform(.09,.19); w = s*.019; p = c+q*R0*.8; V = [p+e*w,p+f*w,p-e*w,p-f*w,p+q*L]; F = [(i2,(i2+1)%4,4) for i2 in range(4)]; k.emit('flor_e',V,[e,f,-e,-f,q],[(0,.1),(.3,.1),(.6,.1),(.9,.1),(.5,1)],F,raw=True)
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
def tinta(k, q):
    for (g, m) in [x for x in k.bufs if x[1].startswith(('flor_','pelo_','barba_'))]: k.bufs[(g, m+str(q))] = k.bufs.pop((g, m))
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
    # el género: la misma flor en tres calidades. La mala es pequeña, abierta y seca; la buena, grande, prieta y viva (el material lleva la calidad al final)
    for q,(e,ab,n) in enumerate(((.80,1.15,62),(.92,.80,104),(1.04,.52,150))):
        k = new(f'rescoldo{q}'); brasa(k,(0,0,-.040*e),(0,0,1),.092*e,ab,n,r); [hoja(k,'hoja_r',(0,0,-.036*e),j*2.1,.05,.012,-.1,.5,'lanza',5) for j in range(3 if q else 1)]; k.sweep('tallo_p',[(0,0,-.062*e),(0,0,-.036*e)],.0045,7); tinta(k,q)
        k = new(f'escarcha{q}'); copo(k,(0,0,.004),(.100,.114,.128)[q],(91,182,286)[q],r); [hoja(k,'hoja_e',(0,0,-.05),j*1.7,.055,.010,.2,.4,'gorda',5) for j in range((1,2,3)[q])]; k.sweep('tallo_e',[(0,.004,-.080*e),(0,0,-.04)],.004,7); tinta(k,q)
        k = new(f'duermevela{q}'); pluma(k,(0,0,.092*e),.185*e,r,(10,15,19)[q],lado=(.25,0)); k.sweep('tallo_d',smooth([(0,0,.09*e),(-.012,0,.104*e),(-.03,0,.104*e)],4),.003,6); tinta(k,q)
    # macetas, con la tierra a z = 0: plástico negro, geotextil gris y medio bidón
    k = new('mac0'); k.lathe('plastic_black',[(0,-.150),(.080,-.150),(.108,.026),(.118,.028),(.118,.046),(.108,.046),(.101,-.008),(0,-.008)],36); [k.lathe('plastic_black',[(r0,z),(r0+.003,z+.003),(r0,z+.006)],36) for r0,z in ((.084,-.12),(.100,-.02))]; k.lathe('plastic_grey',[(0,-.158),(.108,-.158),(.122,-.132),(.118,-.132),(.106,-.152),(0,-.152)],34)
    k = new('mac1'); k.lathe('geotextil',[(0,-.245),(.140,-.245),(.156,-.22),(.160,-.05),(.157,.03),(.161,.044),(.152,.046),(.148,.02),(.150,-.02),(0,-.02)],44,crease=1.2); [k.sweep('cincha',smooth([(s*.158,-.05,-.01),(s*.176,-.035,.045),(s*.176,.035,.045),(s*.158,.05,-.01)],5),.006,7) for s in (-1,1)]; k.lathe('steel_black',[(.1575,-.150),(.1610,-.148),(.1610,-.138),(.1575,-.136)],44)
    k = new('mac2'); k.lathe('steel_dark',[(0,-.27),(.19,-.27),(.196,-.262),(.196,-.19),(.203,-.185),(.203,-.175),(.196,-.17),(.196,-.06),(.203,-.055),(.203,-.045),(.196,-.04),(.196,.05),(.204,.056),(.204,.064),(.190,.064),(.188,-.02),(0,-.02)],44); [k.sweep('steel_alu',smooth([(s*.196,-.06,.0),(s*.235,-.045,-.03),(s*.235,.045,-.03),(s*.196,.06,.0)],5),.007,8) for s in (-1,1)]
    for i, (R, z) in enumerate(((.100,.0),(.141,.0),(.189,.0))):
        k = new(f'tierra{i}'); k.lathe('soil',[(R,-.012),(R*.86,-.002),(R*.5,.006),(0,.010)],30); [k.lathe('soil',[(0,-s),(s,-s*.2),(s*.7,s*.7),(0,s)],7,(math.cos(a)*q*R,math.sin(a)*q*R,.004)) for a,q,s in ((r.random()*6.3,r.random()**.5*.86,r.uniform(.003,.009)) for _ in range(16+i*10))]; [k.box('gravel' if False else 'concrete',(math.cos(a)*q*R,math.sin(a)*q*R,.006),(.008,.006,.005),b=.002) for a,q in ((r.random()*6.3,r.random()**.5*.85) for _ in range(6))]
    for n, m, mm in (('sobre_r','flor_r1','case_black'),('sobre_e','flor_e1','case_black'),('sobre_d','flor_d1','case_black')):   # bolsitas de semillas: negras, con ventana y muestra
        k = new(n); k.box(mm,(0,0,0),(.085,.007,.125),b=.003); k.box(mm,(0,-.004,.052),(.087,.003,.024),b=.001); label(k,'sob_'+n[-1],(0,-.0052,-.006),.082,off=0); [k.lathe(m,[(0,-.008),(.005,-.0055),(.0072,-.001),(.006,.005),(0,.010)],14,(x,-.0062,z),crease=2) for x,z in ((-.010,-.004),(.007,-.016),(.004,.006))]
    k = new('saco'); saco(k,'film_gris'); label(k,'turba',(0,-.0675,.03),.24,off=0); [k.sweep('case_black',[(x,-.006,.236),(x+.012,-.010,.243),(x+.024,-.006,.236)],.0016,5) for x in np.arange(-.15,.15,.026)]
    k = new('regadera')                                          # centro del cuerpo; pitorro al frente
    k.lathe('steel_galv',[(0,-.085),(.078,-.085),(.084,-.078),(.084,.05),(.088,.054),(.088,.062),(.079,.062),(.079,-.075),(0,-.075)],30); k.lathe('case_black',[(.0845,-.02),(.0855,-.018),(.0855,.012),(.0845,.014)],30); P = smooth([(0,-.078,-.045),(0,-.13,-.02),(0,-.19,.05),(0,-.235,.105)],6); k.sweep('steel_galv',P,[.017-.0005*i for i in range(len(P))],12); k.lathe('steel_alu',[(0,.012),(.030,.010),(.032,.004),(.012,-.03),(0,-.03)],20,(0,-.245,.116)); k.sweep('steel_galv',smooth([(0,-.07,.058),(0,-.03,.135),(0,.05,.13),(0,.105,.06),(0,.085,-.045)],6),.0075,9)
    k = new('cestillo')                                          # cubeta de acero para la cosecha
    k.lathe('inox',[(0,-.09),(.135,-.09),(.150,-.078),(.182,.078),(.192,.082),(.192,.090),(.180,.090),(.146,-.072),(.133,-.082),(0,-.082)],44,crease=.8); [k.sweep('steel_alu',smooth([(s*.186,-.04,.075),(s*.222,-.03,.066),(s*.222,.03,.066),(s*.186,.04,.075)],5),.0055,8) for s in (-1,1)]
    k = new('pelusa')                                            # la plaga: un insecto gris de caparazón, inventado
    k.push((0,0,-.002),R=np.diag((.72,1.25,.62))); k.lathe('steel_dark',[(0,-.012),(.012,-.008),(.0145,0),(.011,.009),(0,.0125)],16,crease=2); k.pop(); k.lathe('case_black',[(0,-.005),(.0055,-.002),(.0055,.002),(0,.005)],12,(0,-.018,-.003),crease=2); [k.sweep('case_black',smooth([(s*.006,y,-.004),(s*.016,y*1.3,.002),(s*.021,y*1.6,-.009)],3),.0009,5) for s in (-1,1) for y in (-.009,0,.009)]; [k.sweep('case_black',smooth([(s*.002,-.021,-.001),(s*.006,-.030,.004),(s*.011,-.037,.002)],3),.0006,4) for s in (-1,1)]; [k.lathe('steel_black',[(0,-.0008),(.0095-abs(y)*200*.001,0),(0,.0008)],14,(0,y,.0062)) for y in (-.006,.0,.006)]
    # el banco de cultivo: tres sitios a x -.62 0 .62, tablero a z .62, bandeja y arco para la lámpara
    k = new('bancal'); k.box('inox',(0,0,.605),(1.98,.60,.022),b=.003); [k.box('steel_dark',(0,sy*.28,.575),(1.96,.040,.050),b=.004) for sy in (-1,1)]
    for sx in (-1,1):
        for sy in (-1,1): k.box('steel_dark',(sx*.96,sy*.28,.29),(.045,.045,.56),b=.004); k.box('case_black',(sx*.96,sy*.28,.008),(.055,.055,.016),b=.003)
        k.box('steel_dark',(sx*.96,0,.16),(.035,.52,.035),b=.004)
    k.box('steel_galv',(0,0,.205),(1.90,.54,.014),b=.003); [k.box('steel_dark',(0,sy*.275,.19),(1.88,.026,.045),b=.003) for sy in (-1,1)]
    k.box('case_black',(0,0,.620),(1.90,.52,.010),b=.002); [k.box('case_black',(0,s*.262,.636),(1.92,.014,.042),b=.004) for s in (-1,1)]; [k.box('case_black',(s*.955,0,.636),(.014,.52,.042),b=.004) for s in (-1,1)]; [k.box('plastic_black',(-.90+i*.1125,0,.627),(.010,.50,.005),b=.0015) for i in range(17)]
    for s in (-1,1): k.box('steel_dark',(s*.945,.265,1.20),(.036,.036,1.20),b=.004); k.box('steel_dark',(s*.945,.14,1.785),(.036,.28,.036),b=.004); [k.box('hueco',(s*.945,.2465,z),(.012,.0012,.012),b=.0003) for z in np.arange(.72,1.75,.10)]
    k.box('steel_dark',(0,.265,1.785),(1.85,.036,.036),b=.004); k.box('steel_dark',(0,.02,1.785),(1.92,.036,.036),b=.004)
    k.box('case_black',(.80,.275,1.05),(.16,.07,.24),b=.008); k.box('emis_pantalla',(.80,.2385,1.11),(.11,.002,.06),b=.0004); [k.lathe('steel_alu',[(0,-.008),(.010,-.008),(.011,0),(0,0)],16,(.765+i*.035,.2395,1.04),1) for i in range(3)]; k.sweep('rubber',smooth([(.80,.28,.93),(.84,.30,.7),(.98,.30,.4),(.99,.30,.05),(1.04,.30,.02)],6),.006,7); k.sweep('rubber',smooth([(.80,.28,1.17),(.82,.28,1.5),(.70,.24,1.76),(.55,.04,1.76)],7),.006,7)
    k.sweep('plastic_black',smooth([(-.90,.25,.66),(-.90,.262,.90),(-.88,.255,.97)],5),.008,8); k.cyl('plastic_black',(-.92,.225,.655),(.92,.225,.655),.008,10); [k.sweep('plastic_black',smooth([(x,.225,.655),(x,.19,.70),(x,.12,.71)],4),.0045,7) for x in (-.62,0,.62)]
    k = new('taburete'); k.lathe('inox',[(0,.452),(.168,.452),(.176,.458),(.176,.470),(.168,.476),(0,.476)],40); [k.sweep('steel_dark',[(math.cos(a)*.16,math.sin(a)*.16,0),(math.cos(a)*.125,math.sin(a)*.125,.455)],.011,10) for a in (.5,2.07,3.64,5.21)]; k.sweep('steel_dark',[(math.cos(a)*.150,math.sin(a)*.150,.15) for a in np.linspace(0,2*PI,30,endpoint=False)],.008,8,closed=True); [k.lathe('rubber',[(0,0),(.016,0),(.014,.022),(0,.022)],10,(math.cos(a)*.16,math.sin(a)*.16,0)) for a in (.5,2.07,3.64,5.21)]
    k = new('luna')                                              # la luminaria: disipador negro y tres barras de luz fría; cuelga de z = 0
    [k.cyl('steel_alu',(x,y,.02),(x*.98,y,-.165),.0018,5) for x in (-.72,.72) for y in (-.09,.09)]; k.box('case_black',(0,0,-.190),(1.62,.26,.030),b=.005); [k.box('case_black',(-.76+i*.0633,0,-.168),(.008,.24,.030),b=.0015) for i in range(25)]; [k.box('steel_alu',(0,y,-.207),(1.58,.056,.008),b=.002) for y in (-.085,0,.085)]; [k.box('luna_cristal',(0,y,-.2116),(1.54,.034,.002),b=.0004) for y in (-.085,0,.085)]; k.box('steel_black',(.30,0,-.150),(.24,.11,.045),b=.006)
