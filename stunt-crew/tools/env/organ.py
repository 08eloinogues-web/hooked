"""Everything the organisation grows, bottles, traps and packs. Invented from end to end: bells that sing, fog in bottles, night in crystals.
Same conventions as work.py: y towards the viewer is negative, fixtures stand on the floor, loose things are centred."""
import math, random
import numpy as np
from kit import rotx, roty, rotz, smooth
PI = math.pi
def ring(r, n=36, y=0, z=0, ph=0): return [(math.cos(a+ph)*r, y, math.sin(a+ph)*r+z) for a in np.linspace(0,2*PI,n,endpoint=False)]
def flat_ring(r, n=36, z=0): return [(math.cos(a)*r, math.sin(a)*r, z) for a in np.linspace(0,2*PI,n,endpoint=False)]
def legs(k, w, d, h, m='steel_dark', t=.05): [k.box(m,(sx*(w/2-t),sy*(d/2-t),h/2),(t,t,h),b=.005) for sx in (-1,1) for sy in (-1,1)]
def knob(k, m, c, r=.05, l=.05): k.cyl(m,c,(c[0],c[1]-l,c[2]),r,18,bev=.006); k.box('paint_white',(c[0],c[1]-l-.002,c[2]+r*.55),(.008,.004,r*.7),b=.001)

def virelia(new, label):
    k = new('cuna')                                               # the cradle: three cups on a carved bench, z .86, cups at x -.72 0 .72
    k.box('wood_dark',(0,0,.80),(2.3,.62,.06),b=.012); k.box('wood_dark',(0,.02,.30),(2.1,.5,.03),b=.008); legs(k,2.2,.56,.78,'wood_dark',.07); k.box('brass',(0,-.312,.80),(2.3,.008,.03),b=.002)
    for x in (-.72,0,.72):
        k.lathe('brass',[(0,.83),(.10,.83),(.155,.87),(.165,.95),(.172,.955),(.172,.965),(.155,.965),(.145,.89),(0,.885)],34,(x,0,0)); k.lathe('soil',[(.148,.94),(.05,.945),(.035,.915),(0,.915)],24,(x,0,0)); k.sweep('brass',flat_ring(.19,40,.836),.007,8,closed=True)
        for s in (-1,1): k.sweep('steel_galv',smooth([(x+s*.16,.12,.9),(x+s*.2,.18,1.25),(x+s*.12,.2,1.62),(x,.2,1.72)],6),.006,8)
    for i in range(7): k.box('wood_pine',(-.9+i*.3,.02,.36+.02*(i%2)),(.2,.3,.1),b=.01)
    k = new('bulbo'); k.lathe('paper',[(0,-.05),(.022,-.05),(.046,-.022),(.048,.004),(.03,.034),(.012,.052),(0,.056)],20,crease=1.4); [k.sweep('leather',smooth([(math.cos(a)*.02,math.sin(a)*.02,-.046),(math.cos(a)*.03,math.sin(a)*.03,-.058),(math.cos(a)*.045,math.sin(a)*.045,-.055)],3),.003,5) for a in np.arange(5)*1.257]; k.lathe('leaf',[(.011,.048),(.007,.064),(0,.07)],8)
    k = new('tallo')                                              # a grown plant, base at the soil: shepherd's crook with three hooks at x -.17 0 .17, z .62 .74 .56
    H = ((-.19,.0,.52),(0.02,-.03,.66),(.2,.0,.47)); [k.sweep('leaf',smooth([(0,0,0),(x*.15,.03,z*.5),(x*.55,.02,z*1.06),(x*.9,0,z*1.14),(x,y,z+.075)],7),[.0125-.0003*i for i in range(29)],9) for x,y,z in H]
    for i in range(9):
        a = i*2.4; L = .19+.05*(i%3); V, N, U, F = [], [], [], []; side = np.array([-math.sin(a),math.cos(a),0])
        for j in range(7):
            t = j/6; c = np.array([math.cos(a)*L*t,math.sin(a)*L*t,.02+.03*i*.5+L*.75*t*(1-.75*t)]); w = .042*math.sin(PI*min(1,t*.9+.1))**.8
            for s in (-1,0,1): V.append(c+side*s*w+np.array([0,0,abs(s)*w*.4])); N.append((0,0,1)); U.append((s*.5+.5,t))
        for j in range(6): F += [(j*3,j*3+1,j*3+4,j*3+3),(j*3+1,j*3+2,j*3+5,j*3+4)]
        k.emit('leaf',V,N,U,F)
    for n, m in (('campana0','bell_a'),('campana1','bell_b'),('campana2','bell_c')):   # the bells, hanging from the origin of their stalk
        k = new(n); P = [(0,.034),(.014,.032),(.026,.018),(.03,-.004),(.034,-.024),(.047,-.042),(.045,-.043),(.031,-.026),(.026,-.004),(.0,.02)]
        if n[-1] == '1': P = [(r*.86,z*1.22) for r,z in P]
        if n[-1] == '2': P = [(r*1.12,z*.86) for r,z in P]
        k.lathe(m,P,26,crease=1.5); k.lathe('leaf',[(0,.052),(.004,.05),(.005,.036),(.02,.03),(.018,.024)],12); k.lathe('brass',[(0,-.05),(.007,-.045),(.007,-.034),(.002,-.028),(0,.0)],10)
        if n[-1] != '0': [k.lathe('brass',[(.0,-.004),(.0045,0),(0,.004)],8,(math.cos(a)*.043*(1 if n[-1]=='2' else .8),math.sin(a)*.043*(1 if n[-1]=='2' else .8),-.036)) for a in np.arange(6)*PI/3]
    k = new('resonador')                                          # floor; dial centre z 1.16 y -.215; knob z .90; horn towards +y... facing the cradle on its right
    k.box('wood_dark',(0,0,.55),(.52,.40,1.06),b=.016); k.box('wood_dark',(0,0,1.18),(.56,.42,.36),b=.02); k.box('brass',(0,-.212,1.0),(.54,.006,.02),b=.002); label(k,'resona',(0,-.202,.72),.4); k.lathe('paper',[(.13,0),(0,0)][::-1],36,(0,-.213,1.18),1); k.sweep('brass',[(x,-.215,z) for x,_,z in ring(.133,40,0,1.18)],.008,8,closed=True)
    [k.box('steel_black',(math.cos(a)*.108,-.2145,1.18+math.sin(a)*.108),(.003,.001,.02),R=roty(PI/2-a),b=.0002) for a in np.linspace(PI*.1,PI*.9,9)]; [k.box('steel_black',(0,-.203,.30+i*.05),(.34,.006,.018),b=.002) for i in range(6)]
    P = smooth([(.0,.05,1.36),(.0,.08,1.62),(.10,.05,1.86),(.30,-.04,1.94),(.50,-.12,1.88)],8); n = len(P); k.sweep('brass',P,[.03+.0009*i+.17*(i/(n-1))**5 for i in range(n)],26,caps=False); k.sweep('brass',[(p[0],p[1],p[2]) for p in []] or [(.50+math.sin(a)*.06*0,-.12,1.88) for a in (0,)]*1+[(.505,-.122,1.878)],.004,6)
    k = new('aguja'); k.box('paint_accent',(0,-.004,.052),(.006,.004,.104),b=.001); k.lathe('brass',[(0,-.012),(.011,-.01),(.011,.0),(0,.0)],14,axis=1)
    k = new('zona'); k.box('emis_led',(0,0,.117),(.012,.003,.018),b=.001)
    k = new('perilla'); k.lathe('steel_black',[(0,-.05),(.04,-.05),(.046,-.044),(.05,0),(0,0)],26,axis=1); k.box('paint_white',(0,-.052,.026),(.007,.004,.028),b=.001); [k.box('steel_black',(math.cos(a)*.048,-.025,math.sin(a)*.048),(.008,.046,.008),R=roty(-a),b=.002) for a in np.arange(14)*2*PI/14]
    k = new('cuencos')                                            # sorting bench: three bowls at x -.55 0 .55, z .90, and a rail of samples behind
    k.box('wood_plank',(0,0,.80),(2.0,.62,.05),b=.008); legs(k,1.9,.56,.78,'wood_pine',.06); k.box('wood_plank',(0,.27,1.12),(2.0,.03,.34),b=.006); k.box('wood_plank',(0,.02,.28),(1.8,.5,.03),b=.006)
    for i, x in enumerate((-.55,0,.55)):
        k.lathe(('glaze','duck','paint_navy')[i],[(0,.828),(.07,.828),(.09,.84),(.165,.90),(.172,.915),(.166,.916),(.09,.856),(0,.846)],34,(x,-.06,0),crease=1.0); k.box('steel_black',(x,.252,1.14),(.17,.006,.17),b=.004); k.lathe(('bell_a','bell_b','bell_c')[i],[(0,.04),(.016,.036),(.028,.018),(.034,-.012),(.05,-.04),(0,-.03)],20,(x,.235,1.14))

def bruma(new, label):
    k = new('nebulizadora')                                       # floor; nozzle tip (0,-.30,1.10), bottle stands on z .86; valve hub (.26,-.24,1.28)
    k.box('steel_dark',(0,0,.42),(1.0,.62,.84),b=.02); k.box('steel_galv',(0,-.02,.85),(1.04,.66,.02),b=.004); k.lathe('copper',[(0,.86),(.22,.86),(.26,.92),(.27,1.15),(.22,1.36),(.10,1.48),(.055,1.55),(.05,1.7),(0,1.7)],40,(-.2,.12,0),crease=1.0); [k.lathe('brass',[(r,z-.01),(r+.008,z),(r,z+.01)],40,(-.2,.12,0)) for r,z in ((.267,.98),(.271,1.12))]
    k.sweep('copper',smooth([(-.2,.12,1.68),(-.18,.10,1.86),(0,.02,1.9),(.0,-.2,1.72),(0,-.30,1.42),(0,-.30,1.14)],8),.024,14); k.lathe('brass',[(.012,1.10),(.03,1.10),(.034,1.13),(.026,1.17),(.024,1.17)],18,(0,-.30,0)); k.cyl('brass',(0,-.3,1.28),(.23,-.26,1.28),.013,10)
    k.lathe('steel_black',[(0,.86),(.085,.86),(.085,.872),(0,.872)],26,(0,-.24,0)); k.lathe('glass_dark',[(.07,0),(0,0)][::-1],24,(-.2,-.152,1.06),1); k.sweep('brass',[(x-.2,-.155,z) for x,_,z in ring(.075,28,0,1.06)],.009,8,closed=True); [k.box('emis_fog',(.32+i*.05,-.314,.72),(.024,.006,.024),b=.003) for i in range(3)]; [k.box('steel_black',(0,-.312,.2+i*.06),(.7,.006,.02),b=.002) for i in range(6)]
    k = new('botella'); k.lathe('bottle',[(0,-.09),(.034,-.09),(.04,-.082),(.041,.02),(.03,.045),(.014,.06),(.013,.082),(.017,.084),(.017,.09),(.011,.09)],26,crease=1.0); k.lathe('paint_white',[(.0415,-.012),(.0418,-.011),(.0418,-.009),(.0415,-.008)],26)
    k = new('niebla'); k.lathe('emis_fog',[(0,0),(.034,0),(.037,.01),(.037,.99),(.034,1.0),(0,1.0)],22)            # unit height, scaled to the level
    k = new('corcho'); k.lathe('leather',[(0,-.018),(.0105,-.018),(.0135,.016),(.012,.018),(0,.018)],16)
    k = new('cajoncorchos'); k.box('wood_pine',(0,0,.01),(.24,.17,.015),b=.002); [k.box('wood_pine',(s*.115,0,.035),(.012,.17,.06),b=.002) for s in (-1,1)]; [k.box('wood_pine',(0,s*.08,.035),(.24,.012,.06),b=.002) for s in (-1,1)]

def noctis(new, label):
    k = new('condensador')                                        # floor; plate (0,-.14,.95); glass bell above; panel buttons x -.18 -.06 .06 .18 z 1.02 at y -.43; lever right (.62,-.1,1.05); crank left (-.62,-.05,1.0); mirror pivots (0,.1,2.05)
    k.lathe('steel_black',[(0,0),(.62,0),(.62,.06),(.52,.09),(.50,.7),(.56,.76),(.56,.84),(0,.84)],8,(0,0,0),crease=.3); k.lathe('brass',[(.562,.79),(.57,.80),(.57,.82),(.562,.83)],8,crease=.3); k.lathe('steel_alu',[(0,.84),(.22,.84),(.22,.86),(.16,.875),(0,.875)],36,(0,-.02,0)); k.box('steel_black',(0,-.44,.96),(.56,.12,.26),R=rotx(-.35),b=.014); label(k,'condensa',(0,-.462,.56),.52)
    [k.sweep('brass',smooth([(math.cos(a)*.48,math.sin(a)*.48,.82),(math.cos(a)*.46,math.sin(a)*.46,1.4),(math.cos(a)*.34,math.sin(a)*.34,1.9),(math.cos(a)*.24,math.sin(a)*.24,2.02)],7),.02,12) for a in (PI*.25,PI*.75,PI*1.25+.25,PI*1.75-.25)]; k.sweep('brass',flat_ring(.25,40,2.02),.022,12,closed=True); k.sweep('brass',flat_ring(.462,44,1.42),.012,10,closed=True)
    k.lathe('steel_alu',[(.03,1.45),(.07,1.5),(.18,1.95),(.17,1.95),(.06,1.52),(.02,1.45)],32,(0,0,0)); k.box('steel_black',(.56,-.08,.92),(.14,.2,.2),b=.02); k.box('steel_black',(-.56,-.05,.95),(.14,.2,.2),b=.02); [k.sweep('rubber',smooth([(s*.3,.45,.2),(s*.5,.6,.02),(s*.9,.7,.02)],5),.018,8) for s in (-1,1)]
    k = new('espejo'); k.lathe('steel_alu',[(0,.02),(.18,.045),(.27,.10),(.262,.10),(.17,.03),(0,.005)],40); k.sweep('brass',flat_ring(.268,40,.1),.013,10,closed=True); k.sweep('brass',[(math.cos(a)*.30,0,math.sin(a)*.30-.0) for a in np.linspace(PI,2*PI,16)],.013,8); 
    k = new('fanal'); k.lathe('bottle',[(.19,0),(.2,.02),(.2,.30),(.16,.42),(.08,.49),(0,.51)],40,crease=1.4); k.lathe('brass',[(.0,.50),(.02,.51),(.024,.54),(0,.56)],14)
    for i in range(4): k = new(f'tecla{i}'); k.lathe('steel_black',[(0,-.024),(.042,-.024),(.046,-.018),(.046,0),(0,0)],26,axis=1); label(k,f'sym{i}',(0,-.0245,0),.062)
    k = new('teclaluz'); k.sweep('emis_moon',ring(.05,28),.005,7,closed=True)
    k = new('placa'); k.lathe('steel_alu',[(0,-.012),(.085,-.012),(.09,-.006),(.09,.006),(.07,.012),(0,.006)],34); k.lathe('brass',[(.0905,-.004),(.093,0),(.0905,.004)],34)
    def crystal(k, m, s=1.0, rough=False):
        rnd = random.Random(5)
        for i,(x,y,h,r,t) in enumerate(((0,0,.115,.03,0),(.032,.01,.075,.02,.35),(-.03,.014,.08,.021,-.3),(.006,-.03,.06,.018,.1),(-.012,.034,.055,.017,-.1))):
            k.push((x*s,y*s,-.055*s),ry=t,rx=(.3 if y < 0 else -.3)*(i>0)); k.lathe(m,[(0,0),(r*s*.8,0),(r*s,.02*s),(r*s*.92,h*s*.72),(0,h*s)],6,crease=.1); k.pop()
        if rough: [k.lathe('steel_black',[(0,-.012),(.016,-.004),(.014,.008),(0,.012)],6,(rnd.uniform(-.045,.045),rnd.uniform(-.045,.045),-.05+rnd.uniform(0,.05)),crease=.2) for _ in range(12)]
    crystal(new('cristal'),'crystal'); crystal(new('cristalbruto'),'crystal_raw',1.04,True)
    k = new('atril'); k.box('wood_dark',(0,0,.80),(1.3,.6,.05),b=.01); legs(k,1.2,.54,.78,'wood_dark',.06); k.lathe('brass',[(0,.825),(.09,.825),(.07,.84),(.02,.855),(.02,.90),(.05,.915),(.055,.925),(0,.925)],28,(0,-.05,0)); k.box('fabric_accent',(-.42,0,.83),(.3,.4,.012),b=.004); k.sweep('steel_black',smooth([(.5,.2,.82),(.5,.18,1.2),(.36,.08,1.42),(.2,-.0,1.38)],6),.012,8); k.lathe('steel_black',[(.03,.05),(.1,-.04),(.09,-.04),(.02,.04)],22,(.16,-.02,1.36)); k.lathe('emis_warm',[(.08,-.03),(0,-.01)],18,(.16,-.02,1.36))

def packing(new, label):
    k = new('tarro'); k.lathe('bottle',[(0,-.085),(.082,-.085),(.092,-.075),(.092,.055),(.078,.075),(.078,.085),(.074,.085),(.074,.074),(.087,.052),(.087,-.074),(0,-.079)],32,crease=.9)
    k = new('tapa'); k.lathe('brass',[(0,.014),(.07,.014),(.084,.008),(.085,-.014),(.08,-.014),(.079,.004),(0,.006)],34); k.lathe('wood_dark',[(0,.014),(.012,.014),(.016,.026),(0,.034)],16)
    def chest(n, m, trim, hx, hy, hz):
        t = .009; k = new(n); k.box(m,(0,0,-hz+t/2),(hx*2,hy*2,t),b=.002); k.box('fabric_accent',(0,0,-hz+t+.002),(hx*2-t*2,hy*2-t*2,.004),b=.001)
        for s in (-1,1): k.box(m,(0,s*(hy-t/2),0),(hx*2,t,hz*2),b=.002); k.box(m,(s*(hx-t/2),0,0),(t,hy*2-t*2,hz*2),b=.002)
        for sx in (-1,1):
            for sy in (-1,1): k.box(trim,(sx*(hx-.006),sy*(hy-.006),0),(.02,.02,hz*2+.002),b=.003)
        k = new(n+'_t'); k.push((0,-hy,0)); k.box(m,(0,0,.014),(hx*2+.004,hy*2+.004,.028),b=.006); k.box(trim,(0,-hy-.003,.006),(.036,.008,.03),b=.003); [k.box(trim,(sx*(hx-.012),0,.014),(.028,hy*2+.008,.031),b=.003) for sx in (-1,1)]; k.pop()     # hinge on the back edge
    chest('estuche','paint_navy','brass',.13,.10,.062); chest('cofre','wood_dark','brass',.19,.14,.085)
    k = new('bolsa'); k.lathe('fabric_accent',[(0,-.075),(.05,-.075),(.085,-.05),(.09,-.01),(.075,.04),(.062,.07),(.07,.09),(.064,.09),(.056,.07),(.068,.038),(.082,-.01),(.078,-.045),(0,-.066)],22,crease=1.5)
    k = new('cordon'); k.sweep('canvas_rope',flat_ring(.066,26,0),.005,7,closed=True); [k.sweep('canvas_rope',smooth([(s*.008,-.066,0),(s*.03,-.09,.004),(s*.045,-.08,-.03)],4),.004,6) for s in (-1,1)]; [k.lathe('brass',[(0,-.007),(.006,0),(0,.007)],10,(s*.045,-.08,-.036)) for s in (-1,1)]
    for n, l in (('labelv','etqv'),('labelb','etqb'),('labeln','etqn')): k = new(n); k.box('paper',(0,0,0),(.075,.05,.0012),b=.0003); label(k,l,(0,0,.0007),.073,(1,0,0),(0,1,0),off=.0005)
    k = new('estante')                                            # finished orders wait here; shelves z .32 .92 1.52, 1.8 wide
    [k.box('steel_dark',(sx*.92,sy*.24,1.0),(.045,.045,2.0),b=.005) for sx in (-1,1) for sy in (-1,1)]; [k.box('wood_ply',(0,0,z),(1.84,.54,.03),b=.004) for z in (.30,.90,1.50)]; [k.box('paint_accent',(0,-.272,z),(1.84,.012,.05),b=.003) for z in (.30,.90,1.50)]

def machines(new, label):
    for n in ('clasificadora','etiquetadora','precintadora'):
        k = new(n); k.box('paint_grey',(0,0,.09),(.52,.34,.18),b=.02); k.box('steel_black',(0,-.172,.09),(.44,.006,.10),b=.004); k.lathe('steel_dark',[(0,0),(.03,0),(.03,.012),(0,.012)],14,(-.2,-.10,.18)); k.box('brass',(0,0,.183),(.5,.32,.008),b=.002)
        if n == 'clasificadora': k.lathe('steel_alu',[(.03,.30),(.05,.32),(.15,.44),(.155,.45),(.145,.45),(.04,.335),(.02,.30)],28,(0,.03,0)); [k.sweep('steel_galv',smooth([(0,.03,.31),(x*.4,-.02,.27),(x,-.18,.21)],4),.022,10,caps=False) for x in (-.17,0,.17)]
        if n == 'etiquetadora': k.cyl('paper',(-.05,.03,.30),(.05,.03,.30),.10,30); k.box('steel_dark',(0,.05,.25),(.18,.05,.14),b=.008); k.cyl('rubber',(-.08,-.10,.23),(.08,-.10,.23),.025,16); k.box('paint_accent',(.13,-.02,.28),(.05,.16,.18),b=.014)
        if n == 'precintadora': k.cyl('tape',(-.03,.02,.38),(.03,.02,.38),.09,30); [k.box('steel_galv',(s*.05,.02,.31),(.012,.05,.22),b=.003) for s in (-1,1)]; k.box('paint_accent',(0,-.12,.23),(.12,.04,.08),b=.01)
    k = new('piloto'); k.lathe('emis_led',[(0,.02),(.012,.016),(.016,0),(0,0)],14)
    k = new('pilotorojo'); k.lathe('emis_tally',[(0,.02),(.012,.016),(.016,0),(0,0)],14)
    k = new('cuadro')                                             # fuse board on a wall: fuses at x -.09 0 .09, z 0, y -.10; door hinges at x -.2
    k.box('paint_grey',(0,-.03,0),(.42,.06,.52),b=.01); k.box('steel_black',(0,-.062,0),(.36,.006,.46),b=.002); [k.box('paper',(x,-.068,-.0),(.05,.012,.16),b=.004) for x in (-.09,0,.09)]; [k.box('brass',(x,-.078,z),(.03,.012,.012),b=.002) for x in (-.09,0,.09) for z in (-.055,.055)]; label(k,'volt',(0,-.066,.17),.09); k.cyl('steel_galv',(.1,-.03,.26),(.1,-.03,1.4),.014,8)
    k = new('cuadrop'); k.box('paint_grey',(.21,-.006,0),(.42,.012,.52),b=.004); k.box('steel_black',(.38,-.02,0),(.02,.024,.09),b=.004)
    k = new('fusible'); k.cyl('paper',(0,0,-.036),(0,0,.036),.013,14); [k.cyl('brass',(0,0,s*.036),(0,0,s*.052),.014,14) for s in (-1,1)]
    k = new('tablas'); [k.box('wood_plank',(0,-.03,.35+i*.46),(1.75,.03,.17),R=roty((-.05,.07,-.03,.05)[i]),b=.004) for i in range(4)]; k.box('wood_plank',(0,-.06,1.1),(.16,.03,2.1),R=roty(.62),b=.004); label(k,'nolight',(0,-.082,1.32),1.1) 
    k = new('sabana'); V, N, U, F = [], [], [], []; nx, nz = 26, 10
    for j in range(nz+1):
        for i in range(nx+1):
            u, v = i/nx, j/nz; f = math.sin(u*26)*.022*v+math.sin(u*9+2)*.03*v; V.append(((u-.5)*2.5,-.34-.05*v+f,-v*.95)); N.append((-.5*math.cos(u*26),-1,.1)); U.append((u*2.5,v))
    for j in range(nz):
        for i in range(nx): a = j*(nx+1)+i; F.append((a+nx+1,a+nx+2,a+1,a))
    N = [np.array(n)/np.linalg.norm(n) for n in N]; k.emit('fabric_white',V,N,U,F); k.box('fabric_white',(0,-.02,0),(2.5,.66,.012),b=.004)
    k = new('carrito'); k.box('steel_galv',(0,0,.13),(.7,1.0,.03),b=.006); k.sweep('steel_galv',smooth([(-.32,.48,.13),(-.32,.52,.9),(0,.53,.98),(.32,.52,.9),(.32,.48,.13)],5),.016,10); [k.cyl('rubber',(sx*.28-.02,sy*.4,.06),(sx*.28+.02,sy*.4,.06),.06,14) for sx in (-1,1) for sy in (-1,1)]
    k = new('neonluna'); A = np.linspace(PI*.32,PI*1.68,40); k.sweep('emis_moon',[(math.cos(a),0,math.sin(a)) for a in A],.032,10); B = np.linspace(PI*.41,PI*1.59,34); k.sweep('emis_moon',[(math.cos(a)*.86+.50,0,math.sin(a)*.98) for a in B],.032,10)
    k = new('movil'); k.box('case_black',(0,0,0),(.074,.0085,.152),b=.0042); k.box('car_glass',(0,-.0044,0),(.068,.001,.144),b=.0004); k.box('emis_soft',(0,-.0050,.0),(.063,.0005,.136),b=.0002)

def add(out, new, label):
    for f in (virelia, bruma, noctis, packing, machines): f(new, label)
