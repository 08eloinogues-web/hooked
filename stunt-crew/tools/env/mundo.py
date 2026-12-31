"""Things for the street and the plants that grow at home. Every plant here is invented: no species, no recipe.
Same conventions as organ.py. The pistol's slide and magazine are separate so they can move; barrel along -y (forward in game), grip at the origin."""
import math, random
import numpy as np
from kit import rotx, roty, rotz, smooth, norm
PI = math.pi

def mano(new, label):
    """The pistol: a polymer frame, a steel slide with serrations, white-dot sights. Shape only."""
    def lado(k, m, poly, w, b=.002):                               # polygon in the y-z plane, given width along x
        P = [(-y,z) for y,z in poly]; k.push((0,0,0),R=np.array([[0,0,-1.0],[-1.0,0,0],[0,1.0,0]])); k.push((0,0,-w/2)); k.prism(m,P,w,b=b); k.pop(); k.pop()
    k = new('glock'); lado(k,'polimero',[(.036,.040),(.045,.034),(.047,.027),(.036,.014),(-.021,.014),(-.026,.040)],.0275,.003); lado(k,'polimero',[(.033,-.006),(.045,-.078),(.042,-.085),(-.006,-.085),(-.009,-.079),(-.021,-.010),(-.022,.020),(.036,.020)],.0285,.0045); lado(k,'polimero',[(-.020,.040),(-.020,.021),(-.070,.0245),(-.148,.0265),(-.152,.031),(-.152,.040)],.0262,.003)
    k.sweep('polimero',smooth([(0,-.020,-.010),(0,-.040,-.016),(0,-.062,-.012),(0,-.066,.004),(0,-.064,.024)],5),.0045,8); k.sweep('steel_black',smooth([(0,-.036,.022),(0,-.040,.008),(0,-.036,-.006)],5),[.0042]*11,8); k.box('steel_black',(0,-.0385,.006),(.0035,.004,.016),b=.001)
    for s in (-1,1):                                              # stipple, pins, slide stop, rail
        [k.box('polimero_r',(s*.0142,.011+.0042*(i%6)+.0035*(j*.55),-.012-j*.0085),(.0012,.0028,.0050),b=.0004,R=rotx(-.18)) for j in range(8) for i in range(6)]; k.cyl('steel_dark',(s*.0135,-.024,.026),(s*.0150,-.024,.026),.0024,10); k.cyl('steel_dark',(s*.0135,.030,.022),(s*.0150,.030,.022),.0020,10); k.box('steel_black',(s*.0148,-.006,.032),(.0022,.030,.0045),b=.0008); k.box('steel_dark',(s*.0142,-.108,.0285),(.0016,.070,.0028),b=.0006)
    k.box('polimero_r',(0,.0425,-.040),(.020,.004,.060),R=rotx(-.18),b=.002); k.cyl('steel_dark',(0,-.158,.056),(0,-.040,.056),.0078,18); k.lathe('hueco',[(.0050,0),(0,0)],16,(0,-.1585,.056),1); k.box('steel_dark',(0,-.158,.034),(.012,.008,.006),b=.001)
    k = new('glock_corredera')
    def sec(k, y0, y1, w, z0, z1, m='pavonado'): k.box(m,(0,(y0+y1)/2,(z0+z1)/2),(w,abs(y1-y0),z1-z0),b=.0026)
    sec(k,.036,-.012,.0255,.0405,.0705); sec(k,-.066,-.156,.0255,.0405,.0705); sec(k,-.012,-.066,.0225,.0405,.0560); k.box('pavonado',(-.0105,-.039,.0600),(.0045,.056,.021),b=.001); k.box('steel_dark',(.004,-.039,.0628),(.017,.052,.010),b=.0015)
    for s in (-1,1): [k.box('polimero',(s*.01285,.031-i*.0052,.0560),(.0008,.0022,.0240),b=.0002) for i in range(7)]
    [k.box('pavonado',(sx*.0055,.026,.0728),(.006,.007,.0050),b=.0008) for sx in (-1,1)]; k.box('pavonado',(0,-.148,.0728),(.0035,.007,.0050),b=.0008); [k.cyl('paint_white',(sx*.0055,.0297,.0730),(sx*.0055,.0301,.0730),.0011,8) for sx in (-1,1)]; k.cyl('paint_white',(0,-.1443,.0732),(0,-.1439,.0732),.0012,8); k.lathe('hueco',[(.0085,0),(0,0)],18,(0,-.1563,.056),1); k.sweep('steel_dark',[(math.cos(a)*.0075,-.1566,.056+math.sin(a)*.0075) for a in np.linspace(0,2*PI,20,endpoint=False)],.0012,6,closed=True); k.box('polimero',(0,.0365,.0555),(.021,.0014,.026),b=.0005)
    k = new('glock_cargador'); k.push((0,.012,-.030),rx=-.18); k.box('steel_black',(0,0,.006),(.0205,.030,.104),b=.003); k.box('polimero',(0,0,-.0500),(.0265,.040,.0095),b=.003); [k.cyl('brass',(sx*.004,.010,.056+i*.004),(sx*.004,-.012,.057+i*.004),.0046,10) for i, sx in ((0,-1),(1,1))]; [k.cyl('hueco',(0,.0152,-.03+i*.012),(0,.0156,-.03+i*.012),.0018,8) for i in range(6)]; k.pop()
    k = new('linterna'); k.lathe('case_black',[(0,-.085),(.0155,-.085),(.0170,-.082),(.0170,-.045),(.0160,-.043),(.0160,.040),(.0215,.062),(.0215,.088),(.0195,.090),(.0185,.084),(.0,.070)],26,axis=1); k.lathe('steel_alu',[(.0184,.083),(.006,.068)],22,axis=1)
    [k.lathe('steel_dark',[(.0163,-.036+i*.008),(.0175,-.034+i*.008),(.0163,-.032+i*.008)],22,axis=1) for i in range(8)]; k.cyl('paint_accent',(0,.05*-0-.052,.0165),(0,-.052,.0190),.0045,12)
    return

def objetos(new, label):
    k = new('cafe'); k.lathe('paper',[(0,-.052),(.026,-.052),(.0365,.045),(.0385,.046),(.0385,.049),(.0355,.049),(.0252,-.049),(0,-.049)],28,crease=.8); k.lathe('case_black',[(.0375,.044),(.0400,.045),(.0400,.052),(.0360,.057),(.0345,.062),(.031,.062),(.030,.058),(0,.058)],28,crease=.8); k.lathe('card',[(.0292,-.022),(.0308,-.022),(.0348,.018),(.0332,.018)],28); k.box('hueco',(.0,-.024,.0585),(.010,.004,.001),b=.0003); k.lathe('steel_black',[(.0322,-.004),(.0329,.004),(.0326,.004),(.0319,-.004)],28)
    k = new('bombones')                                           # botella de reserva, tumbada en su caja
    k.box('case_black',(0,0,-.030),(.15,.36,.030),b=.004); [k.box('case_black',(s*.072,0,-.012),(.006,.36,.050),b=.002) for s in (-1,1)]; [k.box('case_black',(0,s*.177,-.012),(.15,.006,.050),b=.002) for s in (-1,1)]; k.box('fabric_mat',(0,0,-.013),(.137,.347,.012),b=.003); k.push((0,.155,.022),rx=PI/2); k.lathe('licor',[(0,0),(.040,0),(.044,.006),(.044,.165),(.036,.195),(.016,.215),(.0145,.268),(.0175,.270),(.0175,.280),(0,.280)],10,crease=.4); k.lathe('steel_alu',[(.0178,.262),(.0192,.264),(.0192,.302),(.017,.306),(0,.306)],22); k.box('paper',(0,-.0425,.095),(.052,.003,.075),b=.001) if False else k.box('paper',(0,.0405,.095),(.050,.004,.070),b=.001); k.box('hueco',(0,.0428,.105),(.034,.0006,.010),b=.0001); k.box('paint_accent',(0,.0428,.082),(.020,.0006,.004),b=.0001); k.pop()
    k = new('periodico')
    for i in range(5): k.box('paper',(.001*i,.0012*i,-.010+i*.004),(.205-.002*i,.29-.002*i,.0036),b=.0012)
    k.lathe('paper',[(.0125,-.144),(.0125,.144)],14,(-.102,0,-.001),1); k.box('steel_black',(.0,.110,.0098),(.17,.030,.0005),b=.0001); [k.box('hueco',(-.052+.0*i,.075-i*.008,.0098),(.075,.0028,.0004),b=.0001) for i in range(20)]; k.box('foam',(.046,.040,.0098),(.088,.075,.0004),b=.0001); [k.box('hueco',(.046,-.012-i*.008,.0098),(.088,.0028,.0004),b=.0001) for i in range(10)]
    k = new('diana'); k.box('steel_dark',(0,.03,-1.438),(.5,.4,.024),b=.004); [k.box('wood_pine',(sx*.20,.02,-.83),(.04,.03,1.22),b=.004) for sx in (-1,1)]; k.box('card',(0,0,0),(.54,.008,.80),b=.002)   # origin at the bull, 1.45 above the floor
    for i, (r, m) in enumerate(((.23,'steel_black'),(.185,'paper'),(.14,'steel_black'),(.095,'paper'),(.05,'paint_accent'))): k.lathe(m,[(0,0),(r,0)],44,(0,-.0045-i*.0006,0),1); k.lathe(m,[(r,0),(0,0)],44,(0,-.0046-i*.0006,0),1)
    k = new('cartel'); k.box('wood_pine',(0,0,.80),(.07,.07,1.6),b=.006); k.box('wood_pine',(.27,0,1.52),(.60,.05,.05),b=.005); k.box('paint_white',(.30,-.002,1.16),(.50,.022,.50),b=.006); [k.cyl('steel_galv',(x,0,1.41),(x,0,1.50),.004,6) for x in (.12,.48)]; label(k,'sevende',(.30,-.0135,1.16),.46); label(k,'sevende',(.30,.0095,1.16),.46,(-1,0,0)); k.box('soil',(0,0,.02),(.24,.24,.04),b=.02)
    k = new('catre'); rnd = random.Random(9)                       # iron camp bed, head towards +y: 0.86 x 1.95
    for y in (-.96,.96): h = .62 if y < 0 else .92; k.sweep('steel_black',smooth([(-.42,y,0),(-.42,y,h-.12),(-.32,y,h),(.32,y,h),(.42,y,h-.12),(.42,y,0)],5),.016,10); [k.cyl('steel_black',(x,y,.34),(x,y,h),.007,8) for x in (-.24,-.08,.08,.24)]
    [k.box('steel_black',(sx*.41,0,.33),(.03,1.9,.04),b=.004) for sx in (-1,1)]; k.box('canvas_dummy',(0,0,.43),(.82,1.90,.16),b=.05)
    V, N, U, F = [], [], [], []; nx, ny = 26, 30                   # a blanket that has been slept under
    for j in range(ny+1):
        for i in range(nx+1):
            u, v = i/nx*2-1, j/ny; x = u*.50; y = -.95+v*1.35; dz = .035*math.exp(-((x-.1)**2*18+(y+.15)**2*9))+.012*math.sin(x*21+y*7)+.010*math.sin(y*17-x*9)+.03*math.exp(-((v-1)*9)**2); over = max(0,abs(x)-.405); V.append((x if not over else math.copysign(.405+over*.18,x)*1.02,y,.542+dz-over*2.1)); N.append((0,0,1)); U.append((x,y))
    G = np.array(V).reshape(ny+1,nx+1,3); nn = np.cross(np.gradient(G,axis=1),np.gradient(G,axis=0)); nn /= np.linalg.norm(nn,axis=2,keepdims=True); nn *= np.sign(nn[:,nx//2:nx//2+1,2:3])
    for j in range(ny):
        for i in range(nx): a = j*(nx+1)+i; F.append((a,a+1,a+nx+2,a+nx+1))
    k.emit('rug',V,nn.reshape(-1,3),U,F); k.box('fabric_white',(0,.70,.555),(.58,.36,.12),b=.055,seg=4); k.box('fabric_white',(0,.36,.548),(.84,.16,.022),b=.01)

def add(out, new, label):
    for f in (mano, objetos): f(new, label)
