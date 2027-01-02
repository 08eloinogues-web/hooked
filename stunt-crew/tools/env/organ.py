"""El negocio: máquinas, género, envases y lo que se mueve entre las manos. Todo es inventado, de la máquina al producto; lo real es el acero.
Mismas convenciones que gear.py: -y es el frente, lo fijo nace en el suelo y lo suelto va centrado en su origen. Medidas repetidas en src/physics/Props.ts."""
import math, random
import numpy as np
from kit import norm, rotx, roty, rotz, smooth
PI = math.pi
def aro(r, n=36, y=0, z=0): return [(math.cos(a)*r, y, math.sin(a)*r+z) for a in np.linspace(0,2*PI,n,endpoint=False)]
def plano(r, n=36, z=0, x=0, y=0): return [(math.cos(a)*r+x, math.sin(a)*r+y, z) for a in np.linspace(0,2*PI,n,endpoint=False)]
def patas(k, w, d, h, m='steel_dark', t=.04):
    for sx in (-1,1):
        for sy in (-1,1): k.box(m,(sx*(w/2-t/2),sy*(d/2-t/2),h/2+.015),(t,t,h-.03),b=.004); k.lathe('rubber',[(0,0),(.022,0),(.022,.012),(.010,.02),(.010,.05),(0,.05)],12,(sx*(w/2-t/2),sy*(d/2-t/2),0))
def tornillos(k, y, P, r=.005, m='steel_alu'): [k.lathe(m,[(0,-.003),(r*.8,-.003),(r,-.001),(r,.001),(0,.001)],6,(x,y,z),1) for x,z in P]
def ranuras(k, c, w, n, paso, m='hueco', h=.006): [k.box(m,(c[0],c[1],c[2]+(i-(n-1)/2)*paso),(w,.004,h),b=.001) for i in range(n)]
def boton(k, x, y, z, m='steel_black', r=.011): k.lathe('steel_alu',[(0,-.002),(r*1.35,-.002),(r*1.35,.001),(0,.001)],18,(x,y,z),1); k.lathe(m,[(0,-.009),(r*.9,-.009),(r,-.007),(r,0),(0,0)],18,(x,y,z),1)
def pantalla(k, c, w, h, lineas=4): k.box('case_black',c,(w,.012,h),b=.003); k.box('emis_pantalla',(c[0],c[1]-.0064,c[2]),(w-.014,.001,h-.014),b=.0002); [k.box('hueco',(c[0]-w*.12+(i%2)*w*.05,c[1]-.0072,c[2]+h*.28-i*h*.16),(w*(.5-.1*(i%3)),.0006,h*.045),b=.0001) for i in range(lineas)]
def tubo(k, m, P, r, n=12, q=7): k.sweep(m,smooth(P,q),r,n)
def brida(k, m, c, r, eje=2, t=.012): k.lathe(m,[(r*.7,-t),(r,-t),(r,t),(r*.7,t)],22,c,eje); 

# ------------------------------------------------------------------ máquinas
def seleccion(new, label):
    k = new('seleccion')                                          # mesa de selección: x -1.16..1.32, tablero a .86; luz en x 0; bandejas en .46 .78 1.10
    X = .08; k.box('inox',(X,0,.845),(2.48,.66,.03),b=.004); k.box('inox',(X,-.327,.825),(2.48,.008,.05),b=.002); patas(k.at(X,0,0),2.42,.60,.83,'inox',.04); k.pop()
    k.box('inox',(X,.02,.26),(2.34,.54,.018),b=.003); [k.box('inox',(X,sy*.285,.30),(2.34,.012,.035),b=.002) for sy in (-1,1)]; k.box('inox',(X,.312,1.0),(2.48,.018,.30),b=.003); k.box('inox',(X,.300,1.155),(2.48,.05,.014),b=.003)
    k.box('case_black',(0,-.02,.862),(.37,.33,.008),b=.002); k.box('luz_mesa',(0,-.02,.8668),(.33,.29,.002),b=.0004); [k.box('steel_black',(0,-.02+s*.152,.872),(.37,.010,.012),b=.002) for s in (-1,1)]
    for i,(x,w) in enumerate(((-.80,.56),(.46,.29),(.78,.29),(1.10,.29))):    # bandejas de acero con forro de goma
        for s in (-1,1): k.box('steel_alu',(x,-.03+s*.15,.878),(w,.006,.036),b=.002); k.box('steel_alu',(x+s*(w/2-.003),-.03,.878),(.006,.30,.036),b=.002)
        k.box('rubber',(x,-.03,.8635),(w-.01,.29,.005),b=.001)
        if i: label(k,('t_cor','t_sel','t_res')[i-1],(x,-.186,.878),.10)
    for x in (-.62,1.18): k.cyl('steel_black',(x,.30,1.15),(x,.30,1.46),.011,10); tubo(k,'steel_black',[(x,.30,1.45),(x,.27,1.52),(x,.12,1.52)],.011,10,5)
    k.box('steel_black',(.28,.10,1.50),(1.96,.12,.045),b=.008); k.box('luz_mesa',(.28,.10,1.476),(1.86,.08,.004),b=.001); tubo(k,'rubber',[(1.18,.31,1.44),(1.21,.31,1.2),(1.22,.31,.7),(1.26,.32,.03)],.005,6)
    for i,x in enumerate((-.85,-.45,.5,.95)): k.box('plastic_grey' if i%2 else 'steel_black',(x,.0,.34),(.34,.40,.14),b=.012); k.box('steel_black',(x,-.202,.35),(.10,.006,.03),b=.002)
    k.box('paper',(-.36,-.20,.862),(.15,.21,.002),b=.0003,R=rotz(.12)); [k.box('hueco',(-.36,-.13-i*.018,.8632),(.11,.0025,.0004),b=.0001,R=rotz(.12)) for i in range(7)]; k.cyl('steel_black',(-.27,-.25,.867),(-.24,-.12,.867),.0045,8)
    k = new('clasificadora')                                      # cabezal óptico sobre la mesa, 0.34 x 0.30 x 0.46
    k.box('steel_black',(0,.02,.012),(.34,.26,.024),b=.005); k.box('paint_ind',(0,.10,.22),(.20,.10,.40),b=.010); k.box('paint_ind',(0,-.01,.40),(.22,.32,.11),b=.014); k.box('steel_alu',(0,-.01,.342),(.18,.26,.010),b=.002); k.lathe('case_black',[(.020,-.055),(.040,-.055),(.046,-.02),(.046,.02),(0,.02)],26,(0,-.06,.335)); k.lathe('vidrio_lente',[(.034,-.050),(.02,-.054),(0,-.056)][::-1],22,(0,-.06,.335)); k.sweep('luz_mesa',plano(.062,30,.336,0,-.06),.004,6,closed=True)
    ranuras(k,(0,-.171,.40),.14,5,.014); tornillos(k,-.171,[(-.095,.44),(.095,.44),(-.095,.36),(.095,.36)]); k.box('steel_black',(.16,-.14,.10),(.10,.06,.20),b=.008); pantalla(k,(.16,-.172,.145),.076,.052); [boton(k,.135+i*.025,-.171,.085,('steel_black','paint_accent','steel_black')[i],.008) for i in range(3)]
    k.box('rubber',(0,-.07,.030),(.15,.20,.012),b=.004); [k.cyl('steel_alu',(-.085,y,.030),(.085,y,.030),.010,12) for y in (-.165,.025)]; tubo(k,'rubber',[(.07,.15,.30),(.10,.19,.22),(.09,.19,.03),(.02,.21,.01)],.006,6)
    k = new('piloto'); k.lathe('emis_piloto',[(0,.010),(.006,.008),(.008,0),(0,0)],14); k.lathe('steel_alu',[(.008,0),(.012,0),(.012,.003),(.008,.004)],14)

def dosificadora(new, label):
    k = new('dosificadora')                                       # columna en (-.20,.12); boquilla (0,-.29,1.10); válvula (.26,-.24,1.28); bomba (-.20,-.12,1.50); cartucho (-.20,-.12,1.79)
    k.box('paint_ind',(0,.02,.42),(1.02,.60,.80),b=.012); k.box('inox',(0,-.015,.845),(1.06,.70,.03),b=.004); [k.box('steel_black',(sx*.46,sy*.24,.012),(.08,.08,.024),b=.004) for sx in (-1,1) for sy in (-1,1)]
    for s in (-1,1): k.box('paint_ind',(s*.252,-.288,.43),(.48,.016,.68),b=.004); k.box('steel_alu',(s*.06,-.306,.46),(.012,.022,.14),b=.004); tornillos(k,-.298,[(s*.45,.13),(s*.45,.73),(s*.10,.13),(s*.10,.73)])
    ranuras(k,(-.28,-.297,.22),.26,7,.018); label(k,'placa_d',(.28,-.2965,.60),.20); label(k,'aviso',(.28,-.2965,.30),.10); [k.box('steel_alu',(0,sy,.845),(1.06,.006,.034),b=.001) for sy in (-.366,.336)]
    P = [(0,.86),(.17,.86),(.17,.885),(.150,.90),(.150,1.46),(.165,1.475),(.165,1.50),(.120,1.545),(.060,1.58),(.060,1.62),(0,1.62)]; k.lathe('inox',P,44,(-.2,.12,0),crease=.5); [k.lathe('steel_alu',[(.149,z-.012),(.156,z-.009),(.156,z+.009),(.149,z+.012)],44,(-.2,.12,0)) for z in (.98,1.17,1.36)]; [k.lathe('steel_dark',[(0,0),(.009,0),(.009,.014),(0,.016)],6,(-.2+math.cos(a)*.158,.12+math.sin(a)*.158,1.50)) for a in np.linspace(0,2*PI,12,endpoint=False)]
    k.box('steel_black',(-.2,-.035,1.06),(.20,.03,.20),b=.010); k.lathe('steel_alu',[(.074,-.018),(.084,-.016),(.084,.004),(.074,.004)],38,(-.2,-.05,1.06),1); k.lathe('paper',[(.075,0),(0,0)][::-1],36,(-.2,-.062,1.06),1)
    for a in np.linspace(-.72*PI,.72*PI,13): k.box('hueco' if abs(a) < 1.2 else 'paint_accent',(-.2+math.sin(a)*.060,-.0632,1.06+math.cos(a)*.060),(.0022,.0008,.012),R=roty(a),b=.0001)
    for z in (1.03,1.31): k.lathe('steel_alu',[(0,-.02),(.020,-.02),(.020,.02),(0,.02)],14,(-.33,.02,z),1)
    k.cyl('bottle',(-.335,-.012,1.03),(-.335,-.012,1.33),.011,14); [k.lathe('steel_alu',[(0,-.012),(.016,-.012),(.016,.012),(0,.012)],14,(-.335,-.012,z)) for z in (1.02,1.34)]; [k.box('hueco',(-.335,-.0245,1.07+i*.04),(.012,.0006,.0015),b=.0001) for i in range(6)]
    # cabeza: brazo que lleva el porta-cartuchos y el eje de la bomba
    k.box('steel_dark',(-.2,.0,1.62),(.11,.30,.045),b=.008); k.lathe('inox',[(0,1.60),(.050,1.60),(.066,1.625),(.066,1.735),(.060,1.735),(.058,1.70),(0,1.70)],32,(-.2,-.12,0)); [k.box('steel_alu',(-.2+s*.062,-.12,1.71),(.010,.022,.06),b=.002) for s in (-1,1)]; [k.box('steel_dark',(-.2+s*.045,-.10,1.52),(.012,.09,.17),b=.003) for s in (-1,1)]; k.cyl('steel_alu',(-.27,-.12,1.50),(-.13,-.12,1.50),.011,12); k.cyl('steel_alu',(-.2,.0,1.40),(-.2,.0,1.60),.014,14)
    # tubería hasta la boquilla, con llave
    tubo(k,'inox',[(-.05,.12,1.46),(.08,.10,1.50),(.12,-.05,1.47),(.10,-.20,1.40),(.02,-.28,1.36),(0,-.29,1.26)],.017,14,8); brida(k,'steel_alu',(-.045,.12,1.455),.030,0); k.box('steel_dark',(.0,-.29,1.255),(.075,.065,.075),b=.008); k.cyl('steel_alu',(.03,-.29,1.255),(.26,-.255,1.28),.010,10); k.lathe('steel_alu',[(0,-.018),(.020,-.018),(.020,.018),(0,.018)],16,(.26,-.245,1.28),1); k.lathe('steel_alu',[(.007,1.10),(.012,1.10),(.026,1.16),(.026,1.22),(0,1.22)],24,(0,-.29,0)); k.lathe('hueco',[(.007,1.101),(0,1.101)][::-1],14,(0,-.29,0)); k.box('steel_dark',(.12,-.06,1.18),(.03,.03,.60),b=.004); k.box('steel_dark',(.12,-.06,.875),(.09,.09,.012),b=.002); k.beam('steel_dark',(.12,-.06,1.25),(.03,-.28,1.27),.022)
    # peana, rejilla de cuatro y bandeja de goteo
    k.lathe('steel_black',[(0,.86),(.060,.86),(.060,.868),(.050,.871),(0,.871)],30,(0,-.29,0)); k.sweep('steel_alu',plano(.047,26,.873,0,-.29),.0025,6,closed=True); k.box('steel_black',(-.30,-.27,.8605),(.42,.12,.003),b=.0005); [k.sweep('steel_alu',plano(.046,24,.905,-.45+i*.1,-.27),.0025,6,closed=True) for i in range(4)]; [k.cyl('steel_alu',(x,-.27+s*.05,.86),(x,-.27+s*.05,.905),.003,6) for x in (-.50,-.40,-.30,-.20,-.10) for s in (-1,1)]
    k.box('steel_black',(.41,.24,1.02),(.17,.08,.30),b=.010); pantalla(k,(.41,.196,1.10),.13,.075); [boton(k,.365+i*.045,.199,1.00,('steel_black','steel_black','paint_accent')[i],.012) for i in range(3)]; ranuras(k,(.41,.199,.93),.10,4,.012); tubo(k,'rubber',[(.41,.27,.90),(.42,.32,.7),(.40,.36,.3),(.42,.40,.02)],.008,7)
    k = new('aguja'); k.box('paint_accent',(0,-.004,.042),(.005,.003,.096),b=.0008); k.lathe('steel_black',[(0,-.012),(.010,-.010),(.010,.0),(0,.0)],14,axis=1)
    k = new('cajatapones'); k.box('steel_alu',(0,0,.006),(.26,.18,.010),b=.002); [k.box('steel_alu',(s*.127,0,.030),(.006,.18,.055),b=.002) for s in (-1,1)]; [k.box('steel_alu',(0,s*.087,.030),(.26,.006,.055),b=.002) for s in (-1,1)]; k.box('foam',(0,0,.014),(.245,.165,.008),b=.002)
    k = new('palanca')                                            # pivote en el origen; el brazo sube .21
    k.lathe('steel_alu',[(0,-.022),(.022,-.022),(.022,.022),(0,.022)],18,axis=0); k.box('steel_alu',(0,0,.095),(.014,.024,.17),b=.004); k.cyl('case_black',(0,0,.165),(0,0,.232),.0155,16,bev=.005); k.lathe('steel_dark',[(0,-.025),(.010,-.025),(.010,.025),(0,.025)],6,axis=0)
def frasco(k, p):
    """El frasco de cada polvo: redondo, de ocho caras o alto y ahumado. Por dentro caben siempre r .036 y .128 de alto."""
    n = dict(bruma=30,oxido=8,cobalto=30)[p]; m = 'vidrio_ahumado' if p == 'cobalto' else 'bottle'; R = .041; k.lathe(m,[(0,-.09),(R-.004,-.09),(R,-.086),(R,.040),(.034,.052),(.0215,.060),(.0215,.084),(.0245,.086),(.0245,.090),(.018,.090)],n,crease=.7 if n > 8 else .35)
    if p == 'cobalto': [k.lathe('steel_alu',[(R,z-.003),(R+.0012,z-.002),(R+.0012,z+.002),(R,z+.003)],30) for z in (-.078,.034)]
def tapon(k, z=0, m='case_black'): k.lathe(m,[(0,z-.018),(.0165,z-.018),(.0185,z-.002),(.0265,z-.001),(.0265,z+.013),(.024,z+.017),(0,z+.017)],26,crease=.8); [k.box(m,(math.cos(a)*.0265,math.sin(a)*.0265,z+.006),(.002,.0022,.012),b=.0004,R=rotz(a)) for a in np.linspace(0,2*PI,18,endpoint=False)]
def carga(k, m, h, r=.0355, lisa=1., rnd=None):
    """Polvo asentado en un frasco: la superficie de arriba nunca es un plano."""
    rnd = rnd or random.Random(4); P = [(0,0),(r,0),(r,h*.97)]; k.lathe(m,P,26); nr, na = 5, 26; V, N, U, F = [], [], [], []
    for i in range(nr+1):
        for j in range(na): a = j*2*PI/na; q = r*i/nr; z = h*.97+(1-i/nr)*.006+(rnd.uniform(-1,1)*.004*(1-lisa)+math.sin(a*2+i)*.0016)*(0 if i == nr else 1); V.append((math.cos(a)*q,math.sin(a)*q,z)); N.append(norm((rnd.uniform(-.3,.3)*(1.2-lisa),rnd.uniform(-.3,.3)*(1.2-lisa),1))); U.append((V[-1][0],V[-1][1]))
    for i in range(nr):
        for j in range(na): a, b = i*na+j, i*na+(j+1)%na; F.append((a,a+na,b+na,b))
    k.emit(m,V,N,U,F)
def polvos(new, label):
    r = random.Random(3)
    for p, c in (('bruma','cargab'),('oxido','cargao'),('cobalto','cargac')):
        frasco(new('frasco_'+p),p); k = new('carga_'+p); k.lathe('polvo_'+p,[(0,0),(.0355,0),(.0355,.985),(.03,1.0),(0,1.012)],26,crease=1.2)
        for q in range(3):                                        # el producto: más lleno, más fino y mejor tapado según la calidad
            k = new(f'{p}{q}'); k.push((0,0,-.0095)); frasco(k,p); k.push((0,0,-.0855)); h = (.078,.096,.112)[q]; carga(k,f'polvo_{p}{q}',h,.0352,(.0,.55,1.)[q],r)
            if q == 0: [k.lathe(f'polvo_{p}0',[(0,-s*.7),(s,-s*.2),(s*.8,s*.5),(0,s*.8)],6,(math.cos(a)*d,math.sin(a)*d,h+.003),crease=.3) for a,d,s in ((r.random()*6.3,r.random()*.024,r.uniform(.003,.0065)) for _ in range(11))]
            k.pop(); tapon(k,.092,('case_black','steel_alu','steel_alu')[q])
            if q == 2: k.box('case_black',(0,0,.1005),(.006,.052,.019),b=.001); k.box('case_black',(0,-.027,.084),(.006,.003,.034),b=.001); k.lathe('paint_accent',[(0,-.003),(.0075,-.003),(.008,0),(0,0)],14,(0,-.0282,.075),1)
            k.pop()
        k = new(c); k.lathe('steel_alu',[(0,-.09),(.040,-.09),(.047,-.084),(.047,-.052),(.044,-.050),(.044,.046),(.047,.048),(.047,.070),(.040,.078),(.020,.080),(.020,.090),(0,.090)],34,crease=.5); k.lathe('polvo_'+p,[(.0446,-.040),(.0446,.036)],34); [k.box('steel_alu',(math.cos(a)*.045,math.sin(a)*.045,-.002),(.004,.010,.094),b=.001,R=rotz(a)) for a in np.linspace(0,2*PI,6,endpoint=False)]; k.lathe('case_black',[(.0472,-.078),(.0482,-.076),(.0482,-.060),(.0472,-.058)],34)
    k = new('tapon'); tapon(k)

# ------------------------------------------------------------------ cristal
TONO = dict(noctis=(5,.86,1.0),ambar=(8,1.35,.72),glaciar=(6,.62,1.22))        # caras, grosor y altura de cada talla
def cristal(k, p, m, s=1., seed=5, limpio=True, n=None):
    """Un racimo de prismas con punta. Cada producto tiene su talla: Noctis en cuña, Ámbar chato y ancho, Glaciar en agujas."""
    caras, gordo, alto = TONO[p]; r = random.Random(seed); L = [(0,0,.108,.026,0,0)]+[(math.cos(a)*d,math.sin(a)*d,.108*r.uniform(.42,.78),.026*r.uniform(.45,.8),a,r.uniform(.22,.5)) for a,d in ((i*2.399+r.uniform(-.3,.3),.013+.0085*(i%3)) for i in range(n or (6 if p != 'glaciar' else 9)))]
    for x,y,h,rad,a,t in L:
        rad *= gordo*s; h *= alto*s; R = rotz(a)@roty(t)@rotz(r.uniform(0,1)); k.push((x*s,y*s,-.052*s),R=R); q = r.uniform(.60,.80); V = []; 
        for z,w in ((-.006*s,.80),(.004*s,.96),(h*q*.5,1.0),(h*q,.94)): V.append([np.array((math.cos(i*2*PI/caras)*rad*w*(1.12 if i%2 else .92),math.sin(i*2*PI/caras)*rad*w*(1 if i%3 else 1.14),z)) for i in range(caras)])
        punta = np.array((r.uniform(-.3,.3)*rad,r.uniform(-.3,.3)*rad,h)); T, N, U, F = [], [], [], []
        def cara(P):                                              # u y v marcan la arista: el material la enciende
            nn = norm(np.cross(P[1]-P[0],P[2]-P[0])); b = len(T); T.extend(P); N.extend([nn]*len(P)); U.extend(((0,0),(1,0),(1,0),(0,0)) if len(P) == 4 else ((0,0),(1,0),(.5,1))); F.append(tuple(range(b,b+len(P))))
        for j in range(3): [cara([V[j][i],V[j][(i+1)%caras],V[j+1][(i+1)%caras],V[j+1][i]]) for i in range(caras)]
        [cara([V[3][i],V[3][(i+1)%caras],punta]) for i in range(caras)]; k.emit(m,T,N,U,F); k.pop()
def prisma(new, label):
    k = new('prisma')                                             # plato (0,-.02,.876); campana encima; botones x -.195 -.065 .065 .195 a z .965 y -.502; palanca (.56,-.08,1.03); manivela (-.66,-.05,.98); prisma colgado a z 2.05
    k.box('steel_black',(0,.02,.06),(.90,.86,.12),b=.010); k.box('paint_ind',(0,.02,.44),(.96,.92,.66),b=.016); k.box('steel_black',(0,.02,.80),(1.0,.96,.05),b=.010); k.box('inox',(0,.02,.832),(.96,.92,.016),b=.004)
    for s in (-1,1): k.box('paint_ind',(s*.23,-.446,.42),(.43,.014,.52),b=.004); tornillos(k,-.455,[(s*.23-.19,.20),(s*.23+.19,.20),(s*.23-.19,.64),(s*.23+.19,.64)],.007); ranuras(k,(s*.485,.02,.45),.003,0,.02)
    ranuras(k,(-.23,-.455,.33),.30,8,.02); label(k,'placa_p',(.23,-.4545,.54),.24); label(k,'aviso',(.23,-.4545,.32),.13); k.lathe('steel_alu',[(0,.84),(.250,.84),(.250,.856),(.235,.862),(.10,.862),(.10,.876),(0,.876)],48,(0,-.02,0)); k.lathe('rubber',[(.198,.861),(.214,.861),(.214,.866),(.198,.866)],48,(0,-.02,0))
    k.push((0,-.445,.945),rx=-.35); k.box('steel_black',(0,.02,0),(.60,.09,.17),b=.010); k.box('inox',(0,-.026,0),(.56,.004,.135),b=.002); [k.box('hueco',(x,-.0285,-.046),(.05,.001,.008),b=.0002) for x in (-.195,-.065,.065,.195)]; k.pop(); k.box('steel_black',(0,-.40,.87),(.50,.10,.09),b=.008)
    for sx in (-1,1):
        for sy in (-1,1): k.box('steel_dark',(sx*.40,.02+sy*.36,1.50),(.05,.05,1.36),b=.005); k.box('steel_alu',(sx*.40,.02+sy*.36,.848),(.10,.10,.014),b=.003); [k.lathe('steel_alu',[(0,0),(.008,0),(.008,.008),(0,.009)],6,(sx*.40+a*.035,.02+sy*.36+b*.035,.855)) for a in (-1,1) for b in (-1,1)]
        k.box('steel_dark',(sx*.40,.02,2.18),(.05,.77,.05),b=.005); k.box('steel_dark',(0,.02+sx*.36,2.18),(.85,.05,.05),b=.005); k.beam('steel_dark',(sx*.40,.38,1.30),(sx*.40,-.02,2.14),.022)
    k.box('steel_dark',(0,.0,2.18),(.80,.06,.04),b=.004); [k.box('steel_dark',(s*.24,0,2.11),(.014,.05,.14),b=.003) for s in (-1,1)]; k.lathe('case_black',[(0,2.17),(.10,2.17),(.115,2.20),(.115,2.36),(.09,2.40),(0,2.40)],34,(0,.0,0)); [k.lathe('steel_alu',[(.114,z),(.122,z+.004),(.122,z+.010),(.114,z+.014)],34) for z in (2.22,2.25,2.28,2.31)]; k.lathe('vidrio_lente',[(.07,2.168),(0,2.160)][::-1],24)
    k.box('steel_black',(-.60,-.05,.96),(.13,.16,.20),b=.010); k.beam('steel_dark',(-.47,0,.84),(-.60,-.03,.90),.05); k.box('steel_black',(.52,-.06,.97),(.06,.15,.20),b=.010); k.box('steel_dark',(.50,-.04,.86),(.10,.14,.03),b=.004)
    k.box('steel_black',(.40,-.36,1.40),(.17,.05,.24),b=.008); pantalla(k,(.40,-.388,1.45),.14,.095,5); [boton(k,.355+i*.03,-.386,1.345,'steel_black',.009) for i in range(4)]; tubo(k,'rubber',[(.40,-.34,1.28),(.41,-.30,1.1),(.42,-.32,.90)],.008,7); [tubo(k,'inox',[(s*.30,.44,.60),(s*.34,.52,.50),(s*.34,.54,.10),(s*.36,.60,.03)],.016,9) for s in (-1,1)]; tubo(k,'rubber',[(.09,.02,2.38),(.25,.18,2.44),(.40,.36,2.34),(.44,.40,1.9),(.44,.41,1.0)],.011,8)
    k = new('campana'); k.lathe('vidrio_cupula',[(.196,.012),(.200,.03),(.200,.30),(.180,.40),(.120,.468),(0,.492)],46,crease=1.2); k.lathe('steel_alu',[(.190,0),(.212,0),(.212,.026),(.203,.030),(.190,.030)],46); k.lathe('steel_alu',[(0,.486),(.045,.486),(.045,.500),(.018,.505),(.018,.53),(0,.53)],24); [k.box('steel_alu',(s*.075,-.208,.34),(.016,.036,.020),b=.003) for s in (-1,1)]; k.cyl('case_black',(-.09,-.232,.34),(.09,-.232,.34),.012,14,bev=.003); k.sweep('steel_alu',plano(.2025,40,.34),.004,6,closed=True)
    k = new('espejo_m')                                           # un bloque de vidrio en su horquilla; gira alrededor de x
    V = [np.array((x,y,z)) for x in (-.17,.17) for y,z in ((0,.085),(-.082,-.052),(.082,-.052))]; T, N, U, F = [], [], [], []
    for q in ((0,1,4,3),(1,2,5,4),(2,0,3,5),(0,2,1),(3,4,5)): P = [V[i] for i in q]; nn = norm(np.cross(P[1]-P[0],P[2]-P[0])); c = sum(P)/len(P); P, nn = (P,nn) if np.dot(nn,c) > 0 else (P[::-1],-nn); b = len(T); T += P; N += [nn]*len(P); U += ((0,0),(1,0),(1,0),(0,0)) if len(P) == 4 else ((0,0),(1,0),(.5,1)); F.append(tuple(range(b,b+len(P))))
    k.emit('cristal_glaciar2',T,N,U,F); [k.box('steel_alu',(s*.182,0,0),(.022,.20,.19),b=.006) for s in (-1,1)]; [k.cyl('steel_dark',(s*.19,0,0),(s*.235,0,0),.016,14) for s in (-1,1)]; [k.box('steel_alu',(0,s*.093,-.060),(.36,.010,.014),b=.002) for s in (-1,1)]
    k = new('manivela'); k.lathe('steel_alu',[(0,-.030),(.026,-.030),(.026,.050),(0,.050)],20,axis=1); k.sweep('case_black',aro(.115,40),.0125,12,closed=True); [k.cyl('steel_alu',(math.cos(a)*.02,0,math.sin(a)*.02),(math.cos(a)*.11,0,math.sin(a)*.11),.0075,8) for a in (PI/2,PI/2+2.094,PI/2-2.094)]; k.cyl('case_black',(0,-.012,.115),(0,-.085,.115),.0135,14,bev=.004)
    for i in range(4): k = new(f'tecla{i}'); k.lathe('steel_alu',[(.034,-.006),(.040,-.004),(.040,.004),(.034,.004)],26,axis=1); k.lathe('case_black',[(0,-.018),(.030,-.018),(.034,-.014),(.034,0),(0,0)],26,axis=1); label(k,f'rom{i}',(0,-.0185,0),.034,off=.0004)
    k = new('teclaluz'); k.sweep('emis_haz',aro(.037,30),.0028,7,closed=True)
    k = new('banco')                                              # soporte (0,-.05), cristal centrado a z .987; cepillo a la izquierda, matrices a la derecha
    k.box('inox',(0,0,.805),(1.30,.60,.03),b=.004); patas(k,1.24,.54,.79,'steel_dark',.045); k.box('steel_dark',(0,.02,.24),(1.18,.46,.02),b=.003); k.box('steel_dark',(0,.27,.72),(1.18,.03,.10),b=.003); k.box('rubber',(0,-.05,.8215),(.34,.34,.005),b=.001); k.lathe('steel_alu',[(0,.822),(.070,.822),(.070,.830),(.022,.838),(.016,.86),(.016,.900),(.050,.916),(.058,.922),(.058,.930),(.052,.930),(.050,.925),(0,.925)],34,(0,-.05,0)); [k.box('case_black',(math.cos(a)*.054,-.05+math.sin(a)*.054,.936),(.012,.010,.018),b=.003,R=rotz(a)) for a in (.5,2.6,4.7)]
    k.box('foam',(.42,-.02,.826),(.42,.40,.014),b=.004); k.box('foam',(-.42,-.05,.826),(.18,.20,.014),b=.004); tubo(k,'steel_black',[(.16,.24,.82),(.17,.26,1.12),(.10,.18,1.32),(.0,.04,1.34)],.009,10,8); k.lathe('steel_black',[(.075,-.012),(.082,-.010),(.082,.012),(.030,.030),(0,.032)],30,(0,-.02,1.33)); k.sweep('luz_mesa',plano(.066,28,1.322,0,-.02),.006,8,closed=True); k.box('steel_black',(.16,.24,.83),(.10,.08,.02),b=.004)
    [k.box('steel_black',(x,.03,.31),(.32,.36,.12),b=.010) for x in (-.36,.36)]
    r = random.Random(8)
    for p, mm in (('noctis','matrizn'),('ambar','matriza'),('glaciar','matrizg')):
        for q in range(3): cristal(new(f'{p}{q}'),p,f'cristal_{p}{q}',(.78,.90,1.0)[q],5+q*3)
        k = new('bruto_'+p); cristal(k,p,f'cristal_{p}0',1.02,11); [k.lathe('piedra_s',[(0,-s),(s,-s*.3),(s*.8,s*.6),(0,s)],6,(math.cos(a)*d,math.sin(a)*d,z),crease=.3) for a,d,z,s in ((r.random()*6.3,r.uniform(.012,.036),r.uniform(-.055,.01),r.uniform(.004,.011)) for _ in range(20))]
        k = new(mm); k.lathe('steel_dark',[(0,-.012),(.084,-.012),(.089,-.007),(.089,.006),(.084,.010),(.034,.010),(.030,.005),(0,.005)],44,crease=.5); k.lathe('steel_alu',[(.050,.0101),(.052,.0112),(.054,.0101)],40); [k.lathe('steel_alu',[(0,0),(.005,0),(.005,.0025),(0,.003)],6,(math.cos(a)*.070,math.sin(a)*.070,.010)) for a in np.linspace(0,2*PI,6,endpoint=False)]; k.push((0,0,.018)); cristal(k,p,f'cristal_{p}1',.24,2,n=4); k.pop()
    k = new('cepillo'); k.box('wood_dark',(0,.028,.006),(.036,.125,.018),b=.007); k.box('wood_dark',(0,-.060,.006),(.050,.075,.018),b=.006); [k.box('foam',(-.018+i*.009,-.088+j*.0125,-.010),(.006,.007,.018),b=.001) for i in range(5) for j in range(5)]; k.box('steel_alu',(0,-.024,.006),(.047,.006,.0195),b=.001)

# ------------------------------------------------------------------ envases, precintos y petate
def bolsa_forma(t, z0=-.078, z1=.066):
    w = .087-.004*t; d = .056*(1-.38*t**2); return w, d, z0+(z1-z0)*t
def envases(new, label):
    k = new('bolsa'); n = 40                                      # bolsa negra de fondo ancho, abierta
    for dentro in (0,1):
        V, N, U, F = [], [], [], []
        for j in range(9):
            t = j/8; w, d, z = bolsa_forma(t); w -= dentro*.0018; d -= dentro*.0018
            for i in range(n): a = i*2*PI/n; c, s = math.cos(a), math.sin(a); e = .62; x = math.copysign(abs(c)**e,c)*w; y = math.copysign(abs(s)**e,s)*d*(1+.05*math.sin(a*3+t*5)); V.append((x,y,z)); nn = norm((c/w,s/d,.0)); N.append(-nn if dentro else nn); U.append((a*.08,z))
        for j in range(8):
            for i in range(n): a, b = j*n+i, j*n+(i+1)%n; f = (a,b,b+n,a+n); F.append(f[::-1] if dentro else f)
        k.emit('film_negro',V,N,U,F)
    k.push((0,0,-.077),R=np.diag((1.5,1,1))); k.lathe('film_negro',[(0,-.002),(.055,-.002),(.055,.0),(0,.002)],30); k.pop()
    k = new('cordon')                                             # el cierre: la boca se junta en una pestaña
    n = 36; V, N, U, F = [], [], [], []; W, D, _ = bolsa_forma(1)
    for j,(q,z) in enumerate(((1.,.002),(.62,.012),(.12,.022),(.05,.034))):
        for i in range(n): a = i*2*PI/n; c, s = math.cos(a), math.sin(a); e = .62; V.append((math.copysign(abs(c)**e,c)*W*(1-.02*j),math.copysign(abs(s)**e,s)*D*q,z)); N.append(norm((c*.3,math.copysign(1,s)*.8,.5 if j < 2 else .1))); U.append((a*.08,z))
    for j in range(3):
        for i in range(n): a, b = j*n+i, j*n+(i+1)%n; F.append((a,b,b+n,a+n))
    k.emit('film_negro',V,N,U,F); k.box('case_black',(0,0,.030),(.158,.0075,.006),b=.002); k.box('steel_alu',(.066,0,.030),(.012,.011,.011),b=.002)
    k = new('tarro'); k.lathe('bottle',[(0,-.085),(.084,-.085),(.092,-.077),(.092,.052),(.080,.070),(.080,.085),(.075,.085),(.075,.068),(.086,.050),(.086,-.074),(0,-.078)],40,crease=.8); k.lathe('rubber',[(.0802,.070),(.0835,.072),(.0835,.077),(.0802,.079)],36)
    k = new('tapa'); k.lathe('steel_alu',[(0,.014),(.078,.014),(.0845,.009),(.0845,-.013),(.0815,-.013),(.081,.006),(0,.008)],44,crease=.5); [k.box('steel_alu',(math.cos(a)*.0848,math.sin(a)*.0848,-.002),(.0016,.004,.018),b=.0004,R=rotz(a)) for a in np.linspace(0,2*PI,40,endpoint=False)]; k.sweep('steel_dark',plano(.058,36,.0142),.0012,5,closed=True)
    def caja(n, m, hx, hy, hz, canto, r=.008):
        t = .008; k = new(n); k.box(m,(0,0,-hz+t/2),(hx*2,hy*2,t),b=.003); k.box('foam',(0,0,-hz+t+.004),(hx*2-t*2,hy*2-t*2,.010),b=.001)
        for s in (-1,1): k.box(m,(0,s*(hy-t/2),0),(hx*2,t,hz*2),b=.003); k.box(m,(s*(hx-t/2),0,0),(t,hy*2-t*2,hz*2),b=.003)
        for sx in (-1,1):
            for sy in (-1,1): k.cyl(canto,(sx*(hx-.004),sy*(hy-.004),-hz+.001),(sx*(hx-.004),sy*(hy-.004),hz),.0065,10)
        [k.box(canto,(0,s*(hy-.001),hz-.003),(hx*2-.012,.006,.006),b=.002) for s in (-1,1)]; [k.box(canto,(s*(hx-.001),0,hz-.003),(.006,hy*2-.012,.006),b=.002) for s in (-1,1)]
        return k
    k = caja('estuche','alu_estriado',.13,.10,.062,'steel_alu'); [k.box('steel_dark',(sx*.075,-.1015,.050),(.026,.005,.022),b=.002) for sx in (-1,1)]
    k = new('estuche_t'); k.push((0,-.10,0)); k.box('alu_estriado',(0,0,.014),(.262,.202,.026),b=.005); k.box('foam',(0,0,.000),(.240,.180,.008),b=.002); [k.cyl('steel_alu',(sx*.127,-.097,.014),(sx*.127,.097,.014),.0145,10) for sx in (-1,1)]; [k.box('steel_alu',(sx*.075,-.104,.004),(.022,.006,.030),b=.002) for sx in (-1,1)]; k.box('steel_dark',(0,-.106,.010),(.070,.008,.010),b=.003); k.pop()
    k = caja('cofre','leather_black',.19,.14,.085,'leather_black'); [k.box('steel_alu',(sx*.182,sy*.132,-.077),(.024,.024,.020),b=.005) for sx in (-1,1) for sy in (-1,1)]; [k.box('steel_alu',(sx*.11,-.142,.070),(.036,.006,.020),b=.002) for sx in (-1,1)]; tubo(k,'leather_black',[(-.055,-.142,.050),(-.050,-.172,.046),(.050,-.172,.046),(.055,-.142,.050)],.0085,10,5); [k.box('steel_alu',(sx*.055,-.143,.050),(.016,.008,.020),b=.002) for sx in (-1,1)]
    k = new('cofre_t'); k.push((0,-.14,0)); k.box('leather_black',(0,0,.015),(.384,.284,.030),b=.010); k.box('fabric_mat',(0,0,-.001),(.360,.260,.006),b=.002); [k.box('steel_alu',(sx*.182,sy*.132,.020),(.024,.024,.022),b=.006) for sx in (-1,1) for sy in (-1,1)]; [k.box('steel_alu',(sx*.11,-.144,.006),(.030,.006,.034),b=.002) or [k.lathe('steel_dark',[(0,-.004),(.0045,-.004),(.0045,.004),(0,.004)],10,(sx*.11+(i-1)*.009,-.147,.012),0) for i in range(3)] for sx in (-1,1)]; k.box('leather_black',(0,0,.0305),(.33,.23,.002),b=.0008); k.pop()
    for p in ('rescoldo','escarcha','duermevela','bruma','oxido','cobalto','noctis','ambar','glaciar','brea','laca','bronce'): k = new('pre_'+p); k.box('case_black',(0,0,0),(.075,.05,.0014),b=.0003); label(k,'pre_'+p,(0,0,.0008),.0745,(1,0,0),(0,1,0),off=.0002)
def costura(k, m, P, r=.0022): k.sweep(m,smooth(P,4),r,5)
def petate(new, label):
    HX, HY, H = .36, .21, .18
    def cuerpo(k, z1, lleno):
        """Lona sobre un óvalo de esquinas vivas, con caída entre costuras."""
        n = 56; V, N, U, F = [], [], [], []; f = 9
        for j in range(f+1):
            t = j/f; z = -H+(z1+H)*t; b = 1-.05*(1-math.sin(PI*min(1,t*1.3)))+(.0 if lleno else -.02*t)
            for i in range(n): a = i*2*PI/n; c, s = math.cos(a), math.sin(a); e = .42; x = math.copysign(abs(c)**e,c)*HX*b; y = math.copysign(abs(s)**e,s)*HY*b; q = .007*math.sin(a*9+t*4)*math.sin(PI*t)+.004*math.sin(a*17-t*9); nn = norm((c*.7/HX*.3,s*.7/HY*.3,0)); V.append((x+nn[0]*q,y+nn[1]*q,z)); N.append(norm(nn+np.array((0,0,.25*math.sin(t*9+a*4))))); U.append((a*.28,z))
        for j in range(f):
            for i in range(n): a, b = j*n+i, j*n+(i+1)%n; F.append((a,b,b+n,a+n))
        k.emit('nylon',V,N,U,F); k.emit('nylon',V,[-x for x in N],U,[q[::-1] for q in F]); k.box('nylon',(0,0,-H+.006),(HX*1.9,HY*1.86,.012),b=.004); [k.box('case_black',(sx*.27,sy*.14,-H+.002),(.05,.05,.010),b=.004) for sx in (-1,1) for sy in (-1,1)]
        for sx in (-1,1): k.box('cincha',(sx*.15,-HY*.985-.004,(-H+z1)/2),(.038,.006,(z1+H)*.96),b=.002); k.box('cincha',(sx*.15,HY*.985+.004,(-H+z1)/2),(.038,.006,(z1+H)*.96),b=.002); k.box('steel_alu',(sx*.15,-HY-.006,z1*.42),(.046,.008,.030),b=.003)
        k.box('nylon',(0,-HY*.97-.010,-.055),(.24,.022,.13),b=.010); k.box('case_black',(0,-HY-.014,.012),(.22,.004,.006),b=.001)
    k = new('petate_a'); cuerpo(k,H-.008,False); P = [(math.copysign(abs(math.cos(a))**.42,math.cos(a))*HX*.985,math.copysign(abs(math.sin(a))**.42,math.sin(a))*HY*.985,H-.008) for a in np.linspace(0,2*PI,60,endpoint=False)]; k.sweep('cincha',P,.007,7,closed=True)
    for s in (-1,1): tubo(k,'cincha',[(-.15,s*(HY+.004),H-.02),(-.12,s*(HY+.05),H-.05),(0,s*(HY+.07),H-.085),(.12,s*(HY+.05),H-.05),(.15,s*(HY+.004),H-.02)],.010,8,6)
    k = new('petate_c')                                           # la lona de arriba; nace en x = 0 y mide 1: el juego la estira con la cremallera
    V, N, U, F = [], [], [], []
    for i in range(13):
        for j in range(13): x = i/12; y = j/12*2-1; V.append((x,y*HY*.93,.036*(1-abs(y)**2.2)+.004*math.sin(x*19+y*5))); N.append(norm((0,y*.5,1))); U.append((x*.6,y*.2))
    for i in range(12):
        for j in range(12): a = i*13+j; F.append((a,a+13,a+14,a+1))
    k.emit('nylon',V,N,U,F); k.box('case_black',(.5,0,.0375),(1.,.014,.003),b=.0008); k.box('steel_alu',(.5,0,.0392),(1.,.004,.002),b=.0005)
    k = new('petate_z'); k.box('steel_alu',(0,0,.034),(.024,.018,.010),b=.003); k.box('steel_alu',(.026,0,.040),(.034,.010,.003),b=.001); k.box('cincha',(.052,0,.040),(.030,.012,.004),b=.001)
    k = new('petate'); cuerpo(k,.11,True); n = 56; V, N, U, F = [], [], [], []
    for j in range(7):
        t = j/6*PI/2; b = math.cos(t); z = .11+.075*math.sin(t)
        for i in range(n): a = i*2*PI/n; c, s = math.cos(a), math.sin(a); e = .42; x = math.copysign(abs(c)**e,c)*HX*(.985*(.86+.14*b) if j < 6 else .80); y = math.copysign(abs(s)**e,s)*HY*.985*b; V.append((x,y,z+.004*math.sin(a*7))); N.append(norm((c*b*.4,s*b,math.sin(t)+.1))); U.append((x,y))
    for j in range(6):
        for i in range(n): a, b = j*n+i, j*n+(i+1)%n; F.append((a,b,b+n,a+n))
    k.emit('nylon',V,N,U,F); k.box('case_black',(0,0,.186),(.60,.016,.004),b=.001); k.box('steel_alu',(0,0,.1885),(.59,.004,.002),b=.0005); k.box('steel_alu',(.27,0,.190),(.024,.018,.010),b=.003)
    for s in (-1,1): tubo(k,'cincha',[(-.15,s*(HY-.01),.10),(-.10,s*.13,.19),(0,s*.035,.232),(.10,s*.13,.19),(.15,s*(HY-.01),.10)],.010,8,6)
    k.box('leather_black',(0,0,.232),(.10,.10,.028),b=.012)

# ------------------------------------------------------------------ máquinas de envasado y lo que se amontona
def envasadoras(new, label):
    k = new('etiquetadora')                                       # precintadora de lote: bobina, cabezal y salida
    k.box('paint_ind',(0,0,.075),(.44,.30,.15),b=.012); k.box('steel_black',(0,-.152,.075),(.38,.004,.10),b=.002); pantalla(k,(-.10,-.156,.085),.13,.06); [boton(k,.02+i*.035,-.154,.085,('steel_black','steel_black','paint_accent')[i],.010) for i in range(3)]; k.box('steel_alu',(0,0,.153),(.43,.29,.006),b=.002)
    k.box('steel_dark',(-.05,.08,.27),(.012,.12,.24),b=.004); k.push((-.05,.05,.30),ry=PI/2); k.lathe('case_black',[(.03,-.040),(.095,-.040),(.095,.0),(.03,.0)],40,(0,0,.05)); k.lathe('steel_alu',[(0,.045),(.030,.045),(.030,.066),(0,.068)],24); k.lathe('steel_alu',[(.094,.0098),(.104,.0098),(.104,.013),(0,.013)],40); k.pop(); k.box('steel_black',(.09,-.03,.225),(.11,.18,.14),b=.012); k.cyl('rubber',(.02,-.10,.185),(.16,-.10,.185),.018,16); k.box('case_black',(.03,-.09,.165),(.07,.13,.002),b=.0005)
    k = new('selladora')                                          # campana de cierre: cubeta de acero, tapa de vidrio y barra
    k.box('inox',(0,0,.09),(.50,.32,.18),b=.014); [k.lathe('rubber',[(0,-.012),(.018,-.012),(.018,0),(0,0)],12,(sx*.2,sy*.11,.012)) for sx in (-1,1) for sy in (-1,1)]; k.box('steel_black',(0,-.162,.075),(.44,.004,.09),b=.002); pantalla(k,(-.12,-.166,.08),.12,.055); [boton(k,.02+i*.04,-.164,.08,('steel_black','steel_black','paint_accent')[i],.012) for i in range(3)]; k.lathe('steel_alu',[(.026,-.014),(.031,-.012),(.031,0),(.026,0)],24,(.185,-.164,.08),1); k.lathe('paper',[(.027,0),(0,0)][::-1],20,(.185,-.169,.08),1); k.box('paint_accent',(.185,-.1715,.088),(.0022,.001,.020),b=.0003,R=roty(.5))
    k.box('steel_dark',(0,.0,.183),(.44,.26,.006),b=.002); k.box('rubber',(0,-.085,.192),(.36,.020,.014),b=.003); k.push((0,.135,.20),rx=.0); k.push((0,0,0),rx=-.62); k.box('vidrio_ahumado',(0,-.135,.055),(.42,.26,.010),b=.003); [k.box('steel_alu',(s*.215,-.135,.030),(.014,.28,.060),b=.004) for s in (-1,1)]; k.box('steel_alu',(0,-.275,.030),(.44,.014,.060),b=.004); k.cyl('case_black',(-.10,-.295,.040),(.10,-.295,.040),.011,14,bev=.003); k.pop(); k.cyl('steel_alu',(-.20,0,0),(.20,0,0),.010,12); k.pop()
def almacen(new, label):
    k = new('estante')                                            # espera de los pedidos: baldas a z .32 .92 1.52, 1.8 de ancho
    for sx in (-1,1):
        for sy in (-1,1): k.box('steel_dark',(sx*.92,sy*.24,1.0),(.045,.045,2.0),b=.004); [k.box('hueco',(sx*.92,sy*.263,z),(.010,.002,.022),b=.0005) for z in np.arange(.12,1.95,.11)]; k.box('steel_alu',(sx*.92,sy*.24,.006),(.08,.08,.012),b=.002)
        k.beam('steel_dark',(sx*.92,-.22,.40),(sx*.92,.22,1.42),.004,.022)
    for z in (.30,.90,1.50): k.box('steel_galv',(0,0,z+.005),(1.82,.50,.016),b=.003); [k.box('steel_dark',(0,s*.245,z-.014),(1.80,.030,.055),b=.004) for s in (-1,1)]
    k = new('jaba'); hx, hy, h = .285, .19, .315; m = 'plastic_grey'; k.push((0,0,-.158))   # cubeta apilable cerrada con asas; centrada
    k.box(m,(0,0,h*.46),(hx*1.90,hy*1.86,h*.90),b=.014); k.box(m,(0,0,h*.90),(hx*2,hy*2,.030),b=.007); k.box('steel_black',(0,0,h*.96),(hx*2.0,hy*2.0,.026),b=.008); [k.box(m,(x,s*hy*.935,h*.44),(.014,.012,h*.74),b=.003) for x in np.linspace(-.21,.21,7) for s in (-1,1)]; [k.box('steel_black',(s*hx*.985,0,h*.72),(.018,.13,.030),b=.005) for s in (-1,1)]; [k.box('steel_alu',(x,-hy-.004,h*.90),(.030,.008,.050),b=.002) for x in (-.14,.14)]; k.pop()
    k = new('garrafas'); r = random.Random(2)
    for x,y,a,m in ((-.13,.03,.2,'plastic_black'),(.12,.06,-.35,'plastic_grey'),(.0,-.17,.5,'plastic_black')): k.push((x,y,0),rz=a); k.box(m,(0,0,.155),(.19,.15,.31),b=.028); k.box(m,(0,0,.335),(.11,.12,.06),b=.022); tubo(k,m,[(-.06,0,.34),(-.05,0,.40),(.03,0,.405),(.045,0,.35)],.012,9,5); k.lathe('case_black',[(0,0),(.022,0),(.022,.026),(0,.028)],16,(.068,0,.345)); [k.box(m,(0,s*.076,.14),(.13,.006,.012),b=.002) for s in (-1,1)]; k.pop()
    k = new('monitores')                                          # vigilancia: dos pantallas y un grabador
    k.box('steel_black',(0,.05,.03),(.62,.26,.06),b=.006); [k.box('emis_piloto',(.20+i*.02,-.082,.03),(.006,.003,.004),b=.0008) for i in range(4)]; ranuras(k,(-.12,-.081,.03),.26,3,.012,h=.004)
    for s,a in ((-1,.16),(1,-.16)):
        k.push((s*.155,.06,.24),rz=a); k.box('case_black',(0,0,0),(.30,.028,.20),b=.006); [k.box('emis_camara',(sx*.0705,-.0148,sz*.045),(.136,.001,.086),b=.0002) for sx in (-1,1) for sz in (-1,1)]; [k.box('hueco',(sx*.0705+q[0],-.0156,sz*.045+q[1]),(q[2],.0006,q[3]),b=.0001) for sx in (-1,1) for sz in (-1,1) for q in ((r.uniform(-.03,.03),-.022,.06,.03),(r.uniform(-.045,.045),.004,.020,.05),(0,.036,.12,.006))]; k.box('steel_black',(0,.03,-.10),(.04,.03,.16),b=.004); k.pop()
    tubo(k,'rubber',[(.25,.18,.05),(.34,.20,.03),(.40,.14,.004)],.005,6)
    k = new('contadora')                                          # contadora de billetes, con fajos al lado
    k.push((-.10,0,0)); k.box('case_black',(0,0,.07),(.27,.22,.14),b=.014); k.push((0,.04,.17),rx=-.5); k.box('case_black',(0,0,0),(.24,.05,.14),b=.010); k.box('billete',(0,-.034,.02),(.15,.018,.075),b=.002); k.pop(); k.box('steel_alu',(0,-.10,.035),(.18,.05,.010),b=.003); [k.box('billete',(0,-.105,.045+i*.0022),(.15,.07,.0018),b=.0003,R=rotz(r.uniform(-.05,.05))) for i in range(8)]; pantalla(k,(0,-.1115,.108),.10,.034,1); k.pop()
    for i,(x,y,a,n) in enumerate(((.14,-.05,.1,4),(.15,.06,-.12,3),(.31,-.02,.4,2))): [k.box('billete',(x,y,.010+j*.0195),(.15,.068,.018),b=.0015,R=rotz(a+j*.05)) or k.box('paper',(x,y,.010+j*.0195),(.024,.0695,.0188),b=.0005,R=rotz(a+j*.05)) for j in range(n)]
    k = new('depuradora')                                         # torre de filtrado, 0.4 x 0.4 x 1.05
    k.box('steel_black',(0,0,.03),(.42,.42,.06),b=.008); k.lathe('steel_galv',[(0,.06),(.185,.06),(.185,.72),(0,.72)],40); [k.lathe('steel_dark',[(.184,z),(.190,z+.003),(.190,z+.007),(.184,z+.010)],40) for z in np.arange(.10,.68,.036)]; k.lathe('steel_dark',[(.185,.70),(.200,.71),(.200,.76),(.12,.82),(.12,.98),(.10,.98),(.10,.82),(0,.82)],40); k.box('steel_black',(0,-.19,.80),(.14,.06,.10),b=.008); [boton(k,x,-.221,.80,'steel_black',.010) for x in (-.03,.03)]; tubo(k,'steel_alu',[(0,0,.96),(0,.01,1.10),(.04,.10,1.24),(.05,.22,1.28)],.095,20,6); tubo(k,'rubber',[(.06,-.18,.78),(.18,-.20,.5),(.22,-.20,.05),(.32,-.16,.01)],.007,7)
    k = new('alijo'); k.push((0,0,-.03)); k.box('nylon',(0,0,0),(.32,.22,.18),b=.035); k.box('case_black',(0,0,.0905),(.24,.012,.003),b=.0008); [k.box('cincha',(x,0,0),(.030,.226,.186),b=.006) for x in (-.085,.085)]; tubo(k,'cincha',[(-.06,0,.092),(-.04,0,.135),(.04,0,.135),(.06,0,.092)],.008,8,5); k.pop()
    k = new('lona')                                               # funda de trabajo sobre una máquina parada; nace en lo alto
    nx, nz = 34, 14; W, D, Hh = 1.22, .36, 1.05
    for s in (-1,1):
        V, N, U, F = [], [], [], []
        for j in range(nz+1):
            for i in range(nx+1): u = i/nx; v = j/nz; q = math.sin(u*27+s)*.020*v+math.sin(u*11+2*s)*.030*v; V.append(((u-.5)*2*W*(1+.03*v),s*(D+.05*v+q),-v*Hh+.012*math.sin(u*14)*v)); N.append(norm((-.5*math.cos(u*27+s)*v*s,s,.12))); U.append((u*2.4,v))
        for j in range(nz):
            for i in range(nx): a = j*(nx+1)+i; f = (a+nx+1,a+nx+2,a+1,a); F.append(f if s < 0 else f[::-1])
        k.emit('car_cover',V,N,U,F)
    for s in (-1,1):
        V, N, U, F = [], [], [], []
        for j in range(nz+1):
            for i in range(9): u = i/8; v = j/nz; q = math.sin(u*9+s)*.018*v; V.append((s*(W*(1+.03*v)+q),(u-.5)*2*(D+.05*v),-v*Hh)); N.append((s,0,.1)); U.append((u*.7,v))
        for j in range(nz):
            for i in range(8): a = j*9+i; f = (a+9,a+10,a+1,a); F.append(f if s > 0 else f[::-1])
        k.emit('car_cover',V,N,U,F)
    k.box('car_cover',(0,0,-.002),(2*W,2*D,.014),b=.006)
    k = new('cuadro')                                             # cuadro eléctrico en la pared: fusibles x -.09 0 .09, z 0, y -.10; bisagra en x -.2
    k.box('paint_grey',(0,-.03,0),(.42,.06,.52),b=.008); k.box('steel_black',(0,-.062,0),(.36,.006,.46),b=.002); [k.box('plastic_grey',(x,-.068,-.0),(.05,.012,.16),b=.004) for x in (-.09,0,.09)]; [k.box('copper',(x,-.078,z),(.03,.012,.012),b=.002) for x in (-.09,0,.09) for z in (-.055,.055)]; [k.box('case_black',(-.12+i*.04,-.070,-.16),(.030,.016,.070),b=.003) or k.box('steel_alu',(-.12+i*.04,-.080,-.150),(.010,.010,.018),b=.002) for i in range(7)]; label(k,'volt',(0,-.066,.17),.09); k.cyl('steel_galv',(.1,-.03,.26),(.1,-.03,1.4),.014,8)
    k = new('cuadrop'); k.box('paint_grey',(.21,-.006,0),(.42,.012,.52),b=.004); k.box('steel_black',(.38,-.02,0),(.02,.024,.09),b=.004); label(k,'volt',(.20,-.0125,.10),.10)
    k = new('fusible'); k.cyl('plastic_grey',(0,0,-.036),(0,0,.036),.013,14); [k.cyl('copper',(0,0,s*.036),(0,0,s*.052),.014,14) for s in (-1,1)]
    k = new('tablas'); [k.box('wood_plank',(0,-.03,.35+i*.46),(1.75,.03,.17),R=roty((-.05,.07,-.03,.05)[i]),b=.004) for i in range(4)]; k.box('wood_plank',(0,-.06,1.1),(.16,.03,2.1),R=roty(.62),b=.004); label(k,'nopasar',(0,-.082,1.32),1.0)
    k = new('movil')                                              # esquinas redondas; las mismas medidas que la pantalla de la interfaz
    rr = lambda w,h,r,n=7: [(sx*(w/2-r)+r*math.cos(a),sy*(h/2-r)+r*math.sin(a)) for sx,sy,a0 in ((1,1,0),(-1,1,PI/2),(-1,-1,PI),(1,-1,1.5*PI)) for a in [a0+PI/2*t/n for t in range(n+1)]]
    k.push((0,.0043,0),rx=PI/2); k.prism('steel_dark',rr(.0727,.152,.01125),.0084,b=.0012); k.pop(); k.push((0,-.0041,0),rx=PI/2); k.prism('car_glass',rr(.0711,.1504,.0104),.0004,b=.0001); k.pop(); k.push((0,-.0045,0),rx=PI/2); k.prism('emis_pantalla',rr(.0692,.1485,.0096),.0003,b=.0001); k.pop()
    k.box('steel_black',(.0366,0,.0304),(.0012,.0030,.0137),b=.0005); [k.box('steel_black',(-.0366,0,z),(.0012,.0030,.0095),b=.0005) for z in (.0410,.0290)]
    k.push((-.0190,.0043,.0580),rx=-PI/2); k.prism('case_black',rr(.0270,.0270,.0070),.0016,b=.0006); k.pop(); [k.cyl('vidrio_lente',(x,.0055,z),(x,.0067,z),.0046,18) for x,z in ((-.0250,.0640),(-.0130,.0520),(-.0250,.0520))]; k.cyl('emis_tally',(-.0130,.0055,.0640),(-.0130,.0061,.0640),.0016,10)
def local(new, label):
    k = new('camara_s')                                           # cámara de vigilancia de pared; origen en la pared, mira hacia -y y abajo
    k.lathe('paint_grey',[(0,-.02),(.045,-.02),(.050,-.014),(.050,0),(0,0)],24,axis=1); tubo(k,'paint_grey',[(0,-.02,0),(0,-.09,-.005),(0,-.11,-.05)],.013,10,5); k.push((0,-.16,-.075),rx=.32); k.box('paint_grey',(0,0,0),(.075,.20,.070),b=.010); k.box('paint_grey',(0,-.02,.040),(.090,.24,.008),b=.003); k.lathe('case_black',[(0,-.012),(.026,-.012),(.030,-.006),(.030,.004),(0,.004)],24,(0,-.100,0),1); k.lathe('vidrio_lente',[(0,-.0125),(.017,-.0125)],20,(0,-.100,0),1); k.lathe('emis_tally',[(0,-.002),(.003,-.001),(.003,0),(0,0)],8,(.024,-.103,-.022),1); k.pop()
    k = new('persiana_v')                                         # persiana de lamas, 1.2 x 1.1, colgada de z = 0
    k.box('steel_alu',(0,-.02,-.015),(1.22,.045,.030),b=.004); [k.box('lama',(0,-.022,-.05-i*.0275),(1.18,.030,.0016),b=.0004,R=rotx(.55+.10*math.sin(i*1.7)*(i%5==3))) for i in range(37)]; k.box('steel_alu',(0,-.022,-1.075),(1.19,.026,.016),b=.004); [k.cyl('lama',(x,-.022,-.03),(x,-.022,-1.07),.0012,5) for x in (-.42,0,.42)]; k.cyl('lama',(-.54,-.040,-.03),(-.54,-.040,-.62),.0022,6)
    k = new('puerta_m')                                           # puerta de seguridad, 0.96 x 2.08; contra la pared
    k.box('steel_dark',(0,-.012,1.05),(1.08,.030,2.16),b=.004); k.box('paint_ind',(0,-.034,1.04),(.94,.030,2.04),b=.006); [k.box('paint_ind',(0,-.051,z),(.78,.006,.012),b=.002) for z in (.42,.86,1.30,1.74)]; k.box('steel_alu',(.38,-.054,1.02),(.060,.012,.22),b=.004); k.cyl('steel_alu',(.38,-.06,1.06),(.38,-.10,1.06),.010,12); k.cyl('steel_alu',(.38,-.10,1.06),(.27,-.10,1.06),.009,12,bev=.003); [k.cyl('steel_dark',(-.475,-.05,z-.06),(-.475,-.05,z+.06),.014,12) for z in (.30,1.04,1.78)]; k.box('steel_alu',(0,-.052,.10),(.90,.004,.16),b=.001); k.lathe('steel_alu',[(0,-.006),(.012,-.006),(.012,0),(0,0)],16,(0,-.050,1.55),1); [k.box('steel_dark',(.36,-.058,z),(.12,.020,.040),b=.004) for z in (1.36,.70)]
    k = new('papelera'); k.lathe('steel_black',[(0,0),(.105,0),(.13,.32),(.134,.32),(.134,.326),(.126,.326),(.102,.008),(0,.008)],32); r = random.Random(1); [k.lathe('paper',[(0,-s),(s,-s*.4),(s*.8,s*.5),(0,s)],6,(r.uniform(-.06,.06),r.uniform(-.06,.06),.24+r.uniform(0,.05)),crease=.2) for s in (.035,.03,.038,.03)]

def add(out, new, label):
    for f in (seleccion, dosificadora, polvos, prisma, envases, petate, envasadoras, almacen, local): f(new, label)
