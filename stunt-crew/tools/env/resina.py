"""El torno de formas y todo lo que pasa por él: masas, piezas, sello, hilo y la bayeta de limpiar. Todo inventado para el juego.
-y es el frente. Tablero a .86; eje del plato en (-.20, 0); prensa en (.24, 0); bandeja de piezas en (.52, 0)."""
import math, random
import numpy as np
from kit import smooth, rotz
PI = math.pi
def patin(k, m, r, c, n=26, **q): k.lathe(m,[(0,-.004),(r*.86,-.004),(r,0),(r*.86,.004),(0,.004)],n,c,**q)
# La silueta de una pieza, de abajo a arriba: (radio, altura) en fracciones de .045 y de la altura de la pieza. La misma tabla vive en src/play/base/Resina.ts
PERFIL = dict(brea=[(.90,0),(1,.12),(1,.88),(.90,1)], laca=[(1,0),(1,.22),(.93,.55),(.76,.82),(.58,1)], bronce=[(1,0),(1,.16),(.80,.40),(.80,.60),(1,.84),(1,1)])
R, H = .045, .042
def cuerpo(k, p, m, q=2, rnd=None):
    P = PERFIL[p]; w = (0,.0014,0)[0 if q == 2 else 1] if q else .0026; rnd = rnd or random.Random(7); L = [(0,-H/2)]+[(R*a+(rnd.uniform(-w,w)),-H/2+H*z) for a,z in P]; k.lathe(m,L+[(0,H/2)],34,crease=.45 if p != 'laca' else .7)
def emblema(k, p, m, z, s=1.):
    """La marca que deja el sello. Un dibujo por producto."""
    r = R*({'brea':.90,'laca':.58,'bronce':1.}[p])*.78*s
    if p == 'brea': k.sweep(m,[(math.cos(a)*r,math.sin(a)*r,z) for a in np.linspace(0,2*PI,41)[:-1]],.0011*s,6,closed=True); [k.sweep(m,smooth([(math.cos(a)*r*.2,math.sin(a)*r*.2,z),(math.cos(a+.5)*r*.55,math.sin(a+.5)*r*.55,z),(math.cos(a+.6)*r*.92,math.sin(a+.6)*r*.92,z)],4),.0011*s,6) for a in np.linspace(0,2*PI,6)[:-1]]
    if p == 'laca': [k.sweep(m,[(math.cos(a)*r*(1 if i%2 else .45),math.sin(a)*r*(1 if i%2 else .45),z) for i,a in enumerate(np.linspace(0,2*PI,9)[:-1])],.0011*s,6,closed=True)]; k.lathe(m,[(0,z),(r*.16,z),(r*.12,z+.0012),(0,z+.0014)],14)
    if p == 'bronce': [k.sweep(m,[(-r*c,y,z),(r*c,y,z)],.0011*s,6) for y,c in ((y,math.sqrt(max(0,1-(y/r)**2))) for y in np.linspace(-r*.6,r*.6,4))]; k.sweep(m,[(math.cos(a)*r,math.sin(a)*r,z) for a in np.linspace(0,2*PI,41)[:-1]],.0014*s,6,closed=True)
def add(out, new, label):
    from organ import patas, tornillos, ranuras, boton, tubo
    k = new('torno')
    k.box('steel_black',(0,.01,.842),(1.30,.62,.036),b=.004); k.box('rubber',(0,.01,.8615),(1.24,.56,.003),b=.001); patas(k.at(0,.01,0),1.24,.56,.82,'steel_black',.05); k.pop(); k.box('steel_black',(0,.03,.22),(1.16,.44,.018),b=.003)
    k.box('steel_black',(0,.312,1.06),(1.30,.016,.40),b=.003); [k.cyl('steel_alu',(x,.300,1.20),(x,.262,1.215),.0045,8) for x in (-.56,-.44,.02,.56)]        # panel trasero con ganchos
    k.lathe('steel_dark',[(0,.60),(.10,.60),(.10,.80),(.055,.82),(.030,.83),(.030,.876),(.050,.878),(.050,.882),(0,.882)],30,(-.20,0,0),crease=.5)                 # cabezal del plato
    k.box('steel_dark',(-.20,-.13,.70),(.10,.30,.10),b=.008); tubo(k,'rubber',[(-.14,.08,.66),(.0,.22,.60),(.2,.30,.5),(.3,.32,.03)],.007,7)
    k.box('steel_alu',(-.20,.205,.878),(.10,.05,.030),b=.004); k.cyl('steel_alu',(-.20,.205,.88),(-.20,.205,1.15),.008,12); k.lathe('case_black',[(0,-.010),(.016,-.010),(.018,.0),(.016,.010),(0,.010)],10,(-.20,.205,1.155))   # poste del gálibo
    k.box('steel_dark',(.24,.02,.875),(.15,.17,.028),b=.005); k.box('steel_dark',(.24,.13,1.03),(.055,.050,.30),b=.006); k.box('steel_dark',(.24,.06,1.175),(.060,.17,.050),b=.008); k.lathe('steel_alu',[(.018,1.140),(.026,1.142),(.026,1.150),(.018,1.206),(0,1.206)],20,(.24,0,0)); k.lathe('steel_alu',[(0,.8885),(.056,.8885),(.056,.8925),(.050,.894),(0,.894)],36,(.24,0,0))
    k.box('paint_accent',(.24,-.053,.8935),(.0035,.010,.0015),b=.0003); [k.box('steel_alu',(.24+s*.05,.02,.892),(.010,.10,.006),b=.002) for s in ()]
    for s in (-1,1): k.box('steel_alu',(.52+s*.068,.0,.876),(.006,.46,.028),b=.002); k.box('steel_alu',(.52,s*.227,.876),(.142,.006,.028),b=.002)
    k.box('foam',(.52,0,.8655),(.130,.45,.006),b=.002); [k.lathe('case_black',[(0,.8688),(.047,.8688),(.050,.8692),(.050,.8698),(0,.8698)],30,(.52,y,0)) for y in (-.165,-.055,.055,.165)]
    [k.box('steel_alu',(-.52+s*.085,-.03,.874),(.005,.34,.024),b=.002) for s in (-1,1)]; [k.box('steel_alu',(-.52,-.03+s*.170,.874),(.175,.005,.024),b=.002) for s in (-1,1)]
    k = new('torno_motor'); k.box('paint_ind',(-.20,.0,.45),(.22,.22,.28),b=.012); k.box('steel_alu',(-.20,.0,.602),(.12,.12,.024),b=.004); ranuras(k,(-.20,-.111,.45),.15,6,.026); boton(k,-.44,-.306,.842,'paint_accent',.012)
    k = new('plato'); k.lathe('steel_alu',[(0,-.004),(.100,-.004),(.104,0),(.104,.010),(.100,.014),(.060,.014),(.058,.0125),(0,.0125)],56,crease=.4); [k.sweep('steel_dark',[(math.cos(a)*r,math.sin(a)*r,.0142) for a in np.linspace(0,2*PI,49)[:-1]],.0007,4,closed=True) for r in (.068,.080,.092)]; k.box('paint_accent',(.094,0,.0145),(.012,.004,.0012),b=.0003)
    k = new('volante')                                            # rueda vertical de impulso; eje a lo largo de y
    k.lathe('steel_dark',[(.150,-.014),(.172,-.014),(.176,-.010),(.176,.010),(.172,.014),(.150,.014),(.146,.010),(.146,-.010),(.150,-.014)],56,axis=1,crease=.6); k.lathe('steel_alu',[(0,-.024),(.022,-.024),(.026,-.018),(.026,.020),(0,.020)],24,axis=1); [k.beam('steel_dark',(math.cos(a)*.02,0,math.sin(a)*.02),(math.cos(a)*.150,0,math.sin(a)*.150),.016,.012) for a in np.linspace(0,2*PI,6)[:-1]]; k.lathe('leather',[(.1765,-.009),(.1785,-.007),(.1785,.007),(.1765,.009)],56,axis=1); k.cyl('steel_alu',(0,.02,0),(0,.16,0),.011,14)
    k = new('sello_v'); k.cyl('steel_alu',(0,0,.012),(0,0,.230),.0125,18); k.lathe('steel_dark',[(0,0),(.034,0),(.038,.004),(.038,.012),(.020,.022),(0,.022)],32,crease=.5); k.lathe('steel_black',[(0,.214),(.014,.214),(.014,.236),(0,.236)],18); k.cyl('steel_black',(-.085,0,.226),(.085,0,.226),.0065,12); [k.lathe('case_black',[(0,-.016),(.012,-.013),(.015,0),(.012,.013),(0,.016)],16,(s*.092,0,.226),0) for s in (-1,1)]; k.box('paint_accent',(0,-.0385,.008),(.004,.002,.008),b=.0004)
    for p in PERFIL: k = new('troquel_'+p); emblema(k,p,'brass',-.0006,1.05)
    for p, M in (('brea','masab'),('laca','masal'),('bronce','masao')):
        r = random.Random(ord(p[0])); m = f'resina_{p}1'
        for q in range(3):
            k = new(f'{p}{q}'); cuerpo(k,p,f'resina_{p}{q}',q,r)
            if q == 1: emblema(k,p,f'resina_{p}2',H/2)
            if q == 2: emblema(k,p,'brass',H/2); k.lathe('case_black',[(R*1.004*{'brea':1,'laca':1,'bronce':.80}[p],-.0050),(R*1.022*{'brea':1,'laca':1,'bronce':.80}[p],-.0045),(R*1.022*{'brea':1,'laca':1,'bronce':.80}[p],.0045),(R*1.004*{'brea':1,'laca':1,'bronce':.80}[p],.0050)],40,(0,0,-.012 if p == 'laca' else 0))
        k = new('tajo_'+p); cuerpo(k,p,m,2)
        k = new(M); V=[];                                          # masa envuelta en papel encerado, atada
        k.lathe(m,[(0,-.060),(.046,-.060),(.055,-.050),(.057,-.010),(.0560,.030),(.050,.052),(.030,.061),(0,.063)],30,crease=1.4); k.lathe('paper',[(.0475,-.0615),(.0575,-.050),(.0595,-.012),(.0590,.012),(.0575,.010)],30,crease=.9); k.sweep('leather',[(math.cos(a)*.0605,math.sin(a)*.0605,-.016) for a in np.linspace(0,2*PI,41)[:-1]],.0016,6,closed=True); k.sweep('leather',smooth([(0,-.061,-.016),(.012,-.066,-.012),(.018,-.064,-.024),(.004,-.062,-.017),(-.014,-.066,-.010),(-.020,-.063,-.026)],4),.0014,5)
    k = new('hilo')                                               # alambre entre dos tiradores
    k.cyl('steel_alu',(-.090,0,0),(.090,0,0),.0009,6); [k.cyl('wood_dark',(s*.098,-.030,0),(s*.098,.030,0),.0085,12,bev=.002) for s in (-1,1)]
    k = new('bayeta')                                             # paño doblado: 16 x 11 cm
    n = 13; V=[];N=[];U=[];F=[]; rr = random.Random(9)
    def z(i,j,t): u, v = i/(n-1)*2-1, j/(n-1)*2-1; return (.0075+.003*math.sin(u*5+v*3)+.002*math.sin(v*9-u*2))*(1-max(abs(u),abs(v))**8*.75)*t
    for t in (1,-.25):
        b = len(V)
        for j in range(n):
            for i in range(n):
                x, y = (i/(n-1)-.5)*.17, (j/(n-1)-.5)*.115; V.append((x+math.sin(y*60)*.002,y+math.sin(x*45)*.0025,z(i,j,t))); e = .002; dx = (z(min(n-1,i+1),j,t)-z(max(0,i-1),j,t))/(2*.17/(n-1)); dy = (z(i,min(n-1,j+1),t)-z(i,max(0,j-1),t))/(2*.115/(n-1)); q = np.array((-dx,-dy,1.))*(1 if t > 0 else -1); N.append(q/np.linalg.norm(q)); U.append((x*6,y*6))
        for j in range(n-1):
            for i in range(n-1): a = b+j*n+i; f = (a,a+1,a+n+1,a+n); F.append(f if t > 0 else f[::-1])
    k.emit('tela_bayeta',V,N,U,F)
