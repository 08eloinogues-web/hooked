"""Herramientas y piezas de los oficios: podar, tallar y afinar. Todo inventado para el juego.
-y es el frente. Las tijeras tienen el eje en el origen; el mazo, el centro de la cabeza."""
import math
import numpy as np
from kit import smooth, rotz
from plantas import hoja
PI = math.pi
def aro(r, n=36, y=0.): return [(math.cos(a)*r,y,math.sin(a)*r) for a in np.linspace(0,2*PI,n+1)[:-1]]
def add(out, new, label):
    for n, s in (('tijeras',1),('tijeras_b',-1)):                 # dos mitades iguales que se cruzan en el tornillo
        k = new(n); z = s*.0016
        k.push((0,0,z)); k.prism('steel_alu',[(-s*.0065,.004),(s*.0065,.004),(s*.0070,-.030),(s*.0010,-.088),(-s*.0018,-.088),(-s*.0060,-.030)][::s],.0026,b=.0004); k.pop()
        k.sweep('steel_dark',smooth([(0,.002,z),(-s*.006,.020,z),(-s*.012,.036,z)],4),.0040,8); L = [(-s*(.021+math.cos(a)*.0125),.066+math.sin(a)*.030,z) for a in np.linspace(0,2*PI,25)[:-1]]; k.sweep('rubber',L,.0046,9,closed=True)
        if s > 0: k.cyl('brass',(0,0,-.004),(0,0,.0045),.0046,16,bev=.0008)
    k = new('hojaseca'); hoja(k,'leather',(0,0,0),0,.085,.026,-.25,.55,'lobulo',11,.75,1.1,.22); k.sweep('leather',[(-.014,0,.002),(.004,0,0)],.0011,5)
    k = new('brote'); [hoja(k,'hoja_e',(0,0,0),a,.052,.014,.95,.35,'lanza',7,.4,.2) for a in (-.45,.25,.95)]; k.sweep('tallo_e',[(-.012,0,-.004),(.004,0,.002)],.0022,6)
    k = new('mazo')                                               # maceta de cantero: cabeza de hierro y mango de madera
    k.lathe('steel_dark',[(0,-.040),(.019,-.040),(.0225,-.036),(.0205,-.012),(.0205,.012),(.0225,.036),(.019,.040),(0,.040)],8,axis=1,crease=.4); k.lathe('steel_alu',[(0,-.0406),(.0165,-.0406),(.019,-.0398)],8,axis=1)
    k.lathe('wood_dark',[(0,.026),(.0085,.026),(.0095,.0),(.0088,-.06),(.0110,-.15),(.0135,-.205),(.0120,-.222),(0,-.224)],16); k.lathe('steel_alu',[(0,.027),(.004,.0275),(.004,.026)],10)
    k = new('tambor')                                             # ventana de resonancia: aro mecanizado, fondo negro y brazo a la mesa
    k.lathe('steel_alu',[(.150,-.018),(.168,-.018),(.172,-.012),(.172,.022),(.166,.028),(0,.028),(0,.022),(.150,.022)],64,axis=1,crease=.5); k.cyl('case_black',(0,.014,0),(0,.002,0),.1505,48); [k.cyl('steel_dark',(math.cos(a)*.161,-.021,math.sin(a)*.161),(math.cos(a)*.161,-.016,math.sin(a)*.161),.0042,6) for a in np.linspace(0,2*PI,12,endpoint=False)]
    k.sweep('steel_black',smooth([(0,.03,-.05),(0,.075,-.09),(0,.085,-.22),(0,.085,-.62)],6),.013,12); k.lathe('steel_black',[(0,-.622),(.045,-.622),(.045,-.612),(.018,-.602),(0,-.602)],24,(0,.085,0)); k.lathe('rubber',[(0,.028),(.040,.028),(.034,.052),(0,.052)],24,axis=1)
    k = new('dial'); k.lathe('case_black',[(0,-.040),(.034,-.040),(.038,-.034),(.041,.0),(0,.0)],32,axis=1,crease=.5); [k.box('steel_alu',(math.cos(a)*.0400,-.018,math.sin(a)*.0400),(.0022,.026,.0022),b=.0006) for a in np.linspace(0,2*PI,24,endpoint=False)]; k.box('paint_accent',(0,-.0405,.021),(.0032,.0016,.020),b=.0004); k.lathe('steel_alu',[(.043,.0),(.052,.0),(.052,.006),(0,.006)],36,axis=1)
    k = new('goteo')                                              # un gotero sobre su estaca
    k.cyl('case_black',(0,0,-.03),(0,0,.06),.0035,8); k.lathe('case_black',[(0,.050),(.009,.052),(.011,.060),(.009,.070),(0,.072)],14)
    k = new('costra')                                             # escama de roca mate que cubre el cristal
    P = [(-.021,0,-.027),(.012,.001,-.030),(.025,0,-.004),(.017,.002,.024),(-.010,0,.031),(-.026,.001,.006)]; C = np.array((.001,-.0115,.001)); V=[];N=[];U=[];F=[]
    for i in range(6):
        a, b = np.array(P[i],float), np.array(P[(i+1)%6],float); m = (a+b)/2*.62+np.array((.0,-.0085+.002*(i%3),.0))
        for t in ((a,b,m),(a,m,C),(m,b,C)):
            n = np.cross(t[1]-t[0],t[2]-t[0]); n = n/np.linalg.norm(n); n = n if n[1] < .3 else -n; q = len(V); V += list(t); N += [n]*3; U += [(p[0]*9,p[2]*9) for p in t]; F.append((q,q+1,q+2))
    k.emit('piedra_s',V,N,U,F)
