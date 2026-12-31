"""Things for busy hands: what gets packed, what gets repaired, the tools for it, the truck, and the equipment in the store.
Same conventions as gear.py (which calls add()): modelled about the origin noted beside each, Blender axes, -y is the front."""
import math, random, numpy as np
import car
from kit import Kit, rotx, roty, rotz, smooth, norm
PI = math.pi
BOX = dict(s=(.20,.16,.17), m=(.29,.19,.21), l=(.36,.24,.28))          # half extents, x / height / depth. Mirrored in src/physics/Props.ts

def ball(k, m, c, r, n=18, sq=(1,1,1)):
    """Ellipsoid from a lathe."""
    k.push(c, R=np.diag(sq)); k.lathe(m, [(max(0,math.sin(a)*r), -math.cos(a)*r) for a in np.linspace(0,PI,11)], n, crease=1.6); k.pop()

def things(new, label):
    k = new('trophy'); k.lathe('wood_dark',[(0,-.17),(.068,-.17),(.068,-.12),(.055,-.112),(0,-.112)],24); k.box('steel_alu',(0,-.066,-.142),(.06,.004,.024),b=.001)
    k.lathe('brass',[(0,-.112),(.03,-.112),(.012,-.095),(.011,-.03),(.03,-.01),(.055,.05),(.066,.13),(.066,.135),(.06,.13),(.045,.05),(0,.01)],28); [k.sweep('brass',smooth([(s*.058,0,.10),(s*.083-.013*s,0,.09),(s*.07,0,.03),(s*.038,0,.02)],4),.0055,8) for s in (-1,1)]; ball(k,'brass',(0,0,.15),.02)
    k = new('duck'); ball(k,'duck',(0,.012,-.03),.075,20,(1,1.18,.74)); ball(k,'duck',(0,-.045,.042),.046); k.sweep('duck',[(0,.075,-.02),(0,.095,.004),(0,.1,.018)],[.03,.018,.004],10); k.sweep('paint_accent',[(0,-.082,.036),(0,-.1,.034)],[.018,.009],10); [ball(k,'rubber',(s*.022,-.079,.056),.0075,8) for s in (-1,1)]; [ball(k,'duck',(s*.062,.02,-.026),.034,12,(.5,1.2,.8)) for s in (-1,1)]
    k = new('lens'); k.lathe('plastic_black',[(0,-.075),(.034,-.075),(.034,-.06),(.043,-.055),(.043,.02),(.05,.03),(.05,.075),(.043,.075),(.041,.055),(0,.052)],30); k.lathe('steel_alu',[(.0436,-.03),(.0446,-.028),(.0446,-.022),(.0436,-.02)],30); k.lathe('car_glass',[(.041,.056),(.022,.064),(0,.066)],24); [k.box('rubber',(math.cos(a)*.0435,math.sin(a)*.0435,-.003),(.004,.004,.03),R=rotz(a),b=.001) for a in np.linspace(0,2*PI,26,endpoint=False)]
    k = new('vase'); k.lathe('glaze',[(0,-.14),(.045,-.14),(.05,-.13),(.083,-.04),(.082,.02),(.045,.085),(.034,.11),(.05,.14),(.045,.14),(.028,.11),(.028,.08),(0,.06)],32,crease=.9); k.lathe('paint_white',[(.0838,-.035),(.0845,-.03),(.0843,-.005),(.0836,0)],32)
    k = new('phone'); k.box('paint_door',(0,.01,-.035),(.21,.19,.05),b=.02); k.box('paint_door',(0,.02,.0),(.15,.13,.05),b=.02); k.lathe('steel_alu',[(0,.0),(.052,.0),(.05,.01),(0,.012)],24,(0,-.042,.012)); k.push((0,-.045,.018),rx=.45); [k.cyl('plastic_black',(math.cos(a)*.034,math.sin(a)*.034,0),(math.cos(a)*.034,math.sin(a)*.034,.006),.0075,10) for a in np.arange(10)*.55]; k.pop(); k.cyl('plastic_black',(-.07,.04,.05),(.07,.04,.05),.014,12); [ball(k,'plastic_black',(s*.085,.03,.045),.026) for s in (-1,1)]
    k = new('head'+'piece'); k.lathe('canvas_dummy',[(0,-.15),(.05,-.15),(.045,-.1),(.085,-.06),(.098,.03),(.08,.11),(.03,.148),(0,.15)],22,crease=1.6); [k.beam('tape',(s*.04-.018,-.088,.032),(s*.04+.018,-.088,.068),.01,.004) or k.beam('tape',(s*.04+.018,-.088,.032),(s*.04-.018,-.088,.068),.01,.004) for s in (-1,1)]; k.beam('tape',(-.03,-.088,-.045),(.032,-.088,-.035),.009,.004)
    k = new('script'); [k.box('paper',(random.Random(i).uniform(-.003,.003),random.Random(i+9).uniform(-.003,.003),-.02+i*.0085),(.21,.285,.0078),b=.0008) for i in range(5)]; k.box('paint_accent',(0,0,.0225),(.215,.29,.004),b=.001); [k.cyl('brass',(-.09,-.09+i*.09,.022),(-.09,-.09+i*.09,.027),.005,8) for i in range(3)]
    k = new('lunch'); k.box('paint_door',(0,0,-.012),(.235,.155,.1),b=.014); k.box('paint_door',(0,0,.043),(.238,.158,.018),b=.008); k.sweep('steel_galv',smooth([(-.05,0,.05),(-.045,0,.064),(.045,0,.064),(.05,0,.05)],4),.004,8); [k.box('steel_galv',(s*.07,-.08,.03),(.018,.006,.03),b=.002) for s in (-1,1)]
    k = new('gnome'); k.lathe('paint_navy',[(0,-.19),(.06,-.19),(.07,-.17),(.08,-.08),(.055,.01),(0,.02)],20,crease=1.4); k.lathe('rubber',[(.0705,-.125),(.084,-.12),(.084,-.105),(.079,-.1)],20); ball(k,'skin_clay',(0,-.005,.045),.045); k.lathe('paint_accent',[(.056,.05),(.05,.075),(.022,.15),(0,.19)],20,crease=1.4); k.lathe('paper',[(0,-.06),(.03,-.03),(.042,.02),(.03,.04)],14,(0,-.022,.0),crease=1.5); ball(k,'skin_clay',(0,-.05,.05),.014,10); [k.box('wood_dark',(s*.032,-.03,-.18),(.045,.09,.024),b=.01) for s in (-1,1)]
    k = new('alarm'); k.lathe('paint_accent',[(0,-.03),(.06,-.03),(.066,-.024),(.066,.022),(.06,.028),(0,.028)],28,(0,0,-.01),1); k.lathe('paper',[(.055,0),(0,0)][::-1],24,(0,-.0325,-.01),1) ; k.box('rubber',(0,-.036,.008),(.005,.003,.036),b=.001); k.box('rubber',(.012,-.036,-.01),(.028,.003,.005),b=.001); [k.lathe('steel_alu',[(0,.028),(.018,.02),(.026,.004),(.026,0),(0,.004)],16,(s*.035,0,.052)) for s in (-1,1)]; [k.cyl('steel_alu',(s*.03,0,-.06),(s*.044,0,-.09),.006,8) for s in (-1,1)]
    k = new('foam'); k.box('foam',(0,0,0),(.26,.2,.10),b=.018); [k.box('foam',(-.09+i*.06,0,.05),(.03,.19,.012),b=.005) for i in range(4)]

def cartons(new, label):
    for n,(hx,hz,hy) in BOX.items():
        t = .007; k = new('box_'+n); k.box('cardboard',(0,0,-hz+t/2),(hx*2,hy*2,t),b=.001)
        for s in (-1,1): k.box('cardboard',(0,s*(hy-t/2),0),(hx*2,t,hz*2),b=.001); k.box('cardboard',(s*(hx-t/2),0,0),(t,hy*2-t*2,hz*2),b=.001); k.box('cardboard_edge',(0,s*(hy-t/2),hz-.001),(hx*2,t*.9,.003),b=.0005); k.box('cardboard_edge',(s*(hx-t/2),0,hz-.001),(t*.9,hy*2,.003),b=.0005)
        label(k,'thisup',(hx*.45,-hy,-.01),min(hx,hz)*.75,off=.002); label(k,'thisup',(-hx*.45,hy,-.01),min(hx,hz)*.75,(-1,0,0),off=.002)
        k = new('pack_'+n); k.box('cardboard',(0,0,0),(hx*2,hy*2,hz*2),b=.004); label(k,'thisup',(hx*.45,-hy,-.01),min(hx,hz)*.75,off=.002); label(k,'thisup',(-hx*.45,hy,-.01),min(hx,hz)*.75,(-1,0,0),off=.002); k.box('cardboard_edge',(0,0,hz),(hx*1.98,.004,.002),b=.0005)
    k = new('flap'); k.box('cardboard',(0,-.5,0),(1,1,.006),b=.001)          # hinge on the back edge; scaled in the game
    for i in range(3): k = new(f'label{i}'); k.box('paper',(0,0,0),(.15,.1,.0016),b=.0004); label(k,f'ship{i}',(0,0,.0009),.146,(1,0,0),(0,1,0),off=.0006)

def tools(new, label):                                           # each points along -y from the hand at the origin
    k = new('wrench'); k.beam('steel_alu',(0,.09,0),(0,-.12,0),.022,.012); k.lathe('steel_alu',[(.013,-.009),(.026,-.009),(.026,.009),(.013,.009),(.013,-.009)],16,(0,-.14,0)); k.cyl('rubber',(0,.1,0),(0,-.02,0),.0165,12,bev=.004)
    k = new('torque'); k.cyl('steel_alu',(0,.02,0),(0,-.2,0),.011,14); k.lathe('steel_alu',[(.0,-.016),(.03,-.016),(.03,.016),(0,.016)],18,(0,-.215,0)); k.cyl('steel_alu',(0,-.215,-.045),(0,-.215,0),.018,12); k.cyl('rubber',(0,.13,0),(0,.0,0),.019,14,bev=.005); k.lathe('paint_accent',[(.0195,0),(.022,.003),(.022,.017),(.0195,.02)],16,(0,-.01,0),1); k.box('car_glass',(0,-.06,.012),(.014,.05,.005),b=.001)
    k = new('drill'); k.cyl('paint_accent',(0,.06,.06),(0,-.09,.06),.034,20,bev=.008); k.cyl('plastic_black',(0,.06,.06),(0,.085,.06),.03,18,bev=.006); k.lathe('plastic_black',[(.03,0),(.022,.03),(.012,.045),(0,.047)][::-1],16,(0,-.09,.06),1); k.push((0,-.09,.06),rx=PI/2); k.lathe('plastic_black',[(.028,0),(.024,.03),(.013,.045),(0,.046)],16); k.pop(); k.cyl('steel_alu',(0,-.13,.06),(0,-.20,.06),.0045,8); k.box('plastic_black',(0,.012,-.01),(.036,.05,.12),b=.012,R=rotx(-.14)); k.box('plastic_black',(0,.0,-.085),(.07,.1,.05),b=.012); k.box('paint_accent',(0,-.02,.012),(.014,.02,.03),b=.004)
    k = new('tapegun'); k.push((0,-.05,.055),ry=PI/2); k.lathe('tape',[(.032,-.024),(.062,-.024),(.062,.024),(.032,.024)],28); k.lathe('plastic_grey',[(.0,-.02),(.032,-.02),(.032,.02),(0,.02)],20); k.pop(); k.box('paint_accent',(.0315,-.045,.045),(.006,.15,.06),b=.002); k.box('plastic_black',(0,.035,.0),(.032,.042,.13),b=.012,R=rotx(.25)); k.cyl('rubber',(-.028,-.125,.012),(.028,-.125,.012),.013,12); k.box('steel_alu',(0,-.142,.02),(.054,.004,.016),b=.001)
    k = new('screw'); k.cyl('steel_galv',(0,0,-.05),(0,0,0),.0028,6); k.lathe('steel_galv',[(0,-.004),(.0075,.002),(.0075,.004),(0,.005)],12)
    k = new('nut'); k.push((0,0,0),rx=PI/2); k.lathe('steel_galv',[(0,-.012),(.0165,-.012),(.0165,.012),(0,.012)],6,crease=.2); k.pop()
    k = new('duster'); k.box('fabric_accent',(0,-.02,0),(.13,.12,.03),b=.012); k.box('fabric_accent',(.02,-.05,.012),(.09,.08,.03),b=.012,R=rotz(.5))

def engine(new, label):
    k = new('bay')                                                # sits in the car: ground plane, x forward (the car's own axes)
    x0, x1, w, zb = .90, 2.06, .655, .36
    for o,u,v in (((x0,-w,zb),(0,2*w,0),(0,0,.6)),((x1,w,zb),(0,-2*w,0),(0,0,.52)),((x0,w,zb),(x1-x0,0,0),(0,0,.56)),((x1,-w,zb),(x0-x1,0,0),(0,0,.56)),((x0,-w,zb),(x1-x0,0,0),(0,2*w,0))): k.sheet('car_well',o,u,v)
    for s in (-1,1): k.box('car_matte',((x0+x1)/2,s*(w+.0),.895),(x1-x0+.05,.03,.02),b=.006)
    k.box('steel_dark',(1.42,0,.55),(.62,.34,.34),b=.03); k.box('steel_alu',(1.42,0,.73),(.60,.24,.06),b=.012)
    for s in (-1,1): k.box('paint_accent',(1.42,s*.075,.785),(.58,.10,.055),b=.018); [k.cyl('steel_galv',(1.18+i*.24,s*.075,.81),(1.18+i*.24,s*.075,.822),.011,6) for i in range(3)]
    k.lathe('steel_black',[(0,-.045),(.15,-.045),(.155,-.03),(.155,.03),(.15,.045),(.03,.05),(.02,.06),(0,.06)],30,(1.28,0,.86-.02)); k.lathe('steel_alu',[(.1555,-.012),(.158,-.01),(.158,.01),(.1555,.012)],30,(1.28,0,.84))
    k.box('steel_black',(2.0,0,.66),(.06,.9,.40),b=.01); [k.box('steel_galv',(1.966,-.4+i*.05,.66),(.006,.012,.36),b=.001) for i in range(17)]; k.lathe('plastic_black',[(0,0),(.028,0),(.028,.02),(0,.024)],14,(2.0,.3,.862))
    for y,z,r in ((0,.50,.075),(-.13,.70,.045),(.14,.68,.05)): k.lathe('steel_galv',[(0,-.012),(r,-.012),(r*.92,0),(r,.012),(0,.012)],24,(1.78,y,z),0)
    k.box('steel_dark',(1.70,-.20,.68),(.14,.10,.12),b=.02); k.lathe('steel_alu',[(0,-.06),(.06,-.06),(.065,0),(.06,.06),(0,.06)],20,(1.70,.20,.66),0)
    k.box('case_black',(1.10,.43,.60),(.20,.24,.20),b=.012); k.box('plastic_grey',(1.10,.43,.708),(.19,.23,.016),b=.004); [k.cyl('steel_alu',(1.10,y,.715),(1.10,y,.745),.014,12) for y in (.35,.51)]; label(k,'polarity',(1.10,.43,.717),.17,(0,1,0),(-1,0,0),off=.002)
    k.lathe('steel_black',[(0,0),(.055,0),(.055,.07),(.03,.10),(0,.105)],18,(1.02,-.18,.78)); k.box('paint_white',(1.15,-.46,.64),(.18,.18,.18),b=.03); k.lathe('paint_navy',[(0,0),(.035,0),(.035,.022),(0,.026)],16,(1.15,-.46,.73))
    k.lathe('steel_galv',[(.0,0),(.026,0),(.026,.02),(.02,.02),(.02,.004),(0,.004)],16,(1.62,-.075,.81)); [k.cyl('plastic_grey',(1.22+i*.13,-.155,.74),(1.22+i*.13,-.19,.765),.011,10) for i in range(4)]
    k.sweep('rubber',smooth([(1.96,-.3,.80),(1.86,-.28,.86),(1.76,-.14,.84),(1.70,-.08,.78)],6),.026,12); k.sweep('rubber',smooth([(1.96,.32,.50),(1.88,.30,.44),(1.78,.2,.46),(1.7,.17,.5)],6),.024,12)
    k = new('bonnet')                                             # hinge on the origin, along y; skin follows the car's own crown, forward is +x
    xs = np.linspace(x0+.012,x1-.012,12); ys = np.linspace(-.63,.63,13); z0 = car.ss(x0,car.TOP); f = lambda x,y: car.ss(x,car.TOP)+.035*(1-(y/car.ss(x,car.WID))**2)-z0
    V = [(x-x0,y,f(x,y)+.002) for x in xs for y in ys]; F = [(i*13+j,(i+1)*13+j,(i+1)*13+j+1,i*13+j+1) for i in range(11) for j in range(12)]; car.surface(k,'car_paint',V,F); U = [(a,b,c-.022) for a,b,c in V]; car.surface(k,'car_matte',U,[q[::-1] for q in F])
    e = [i*13 for i in range(12)]+[11*13+j for j in range(1,13)]+[i*13+12 for i in range(10,-1,-1)]+[j for j in range(11,0,-1)]; n = len(e); W = [V[i] for i in e]+[U[i] for i in e]; car.surface(k,'car_paint',W,[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)])
    for y0,y1 in ((-.25,-.05),(.05,.25)): car.surface(k,'car_stripe',[(x-x0,y,f(x,y)+.005) for x in xs for y in (y0,y1)],[(2*i,2*i+2,2*i+3,2*i+1) for i in range(11)])
    [k.beam('car_matte',(.1,s*.35,-.035),(1.0,s*.2,-.06),.05,.03) for s in (-1,1)]
    k = new('stay'); k.cyl('steel_galv',(0,0,0),(0,0,.62),.007,8)
    for n,m in (('clampr','paint_accent'),('clampb','rubber')): k = new(n); k.lathe('steel_alu',[(.015,-.014),(.026,-.014),(.026,.014),(.015,.014),(.015,-.014)],16); k.box('steel_alu',(0,.035,0),(.02,.03,.018),b=.003); k.cyl(m,(0,.045,0),(0,.10,0),.013,12,bev=.004); k.box(m,(0,.0,.02),(.05,.06,.012),b=.005)
    k = new('plugcap'); k.cyl('rubber',(0,-.03,0),(0,.035,0),.0155,12,bev=.004); k.cyl('paint_accent',(0,.035,0),(0,.05,0),.010,10)
    k = new('oilcap'); k.lathe('duck',[(0,-.012),(.028,-.012),(.03,-.006),(.03,.012),(.026,.016),(0,.016)],18); k.box('duck',(0,0,.022),(.046,.012,.016),b=.004)
    k = new('smokepot'); k.cyl('paint_door',(0,0,-.10),(0,0,.09),.05,22,bev=.01); k.lathe('steel_alu',[(.03,.088),(.03,.105),(.018,.105),(.018,.09)],16); k.lathe('paint_white',[(.0503,-.03),(.0508,-.028),(.0508,.028),(.0503,.03)],22); k.box('steel_dark',(0,.055,0),(.07,.014,.16),b=.003)
    k = new('bracket'); k.box('steel_dark',(0,0,0),(.10,.02,.18),b=.003); [k.cyl('steel_galv',(0,-.01,s*.062),(0,-.028,s*.062),.006,8) for s in (-1,1)]
    k = new('hub'); k.lathe('steel_dark',[(0,-.03),(.13,-.03),(.13,.0),(.05,.0),(.045,-.03),(0,-.03)][::-1],26,axis=1) ; k.lathe('steel_galv',[(0,0),(.12,0),(.12,.03),(0,.03)],26,(0,0,0),1); k.cyl('steel_dark',(0,.0,0),(0,-.035,0),.034,18); [k.cyl('steel_galv',(math.cos(a)*.075,.0,math.sin(a)*.075),(math.cos(a)*.075,-.05,math.sin(a)*.075),.0065,8) for a in np.arange(5)*2*PI/5+PI/2]
    k = new('axle'+'stand'); [k.beam('steel_dark',(sx*.12,sy*.12,.01),(0,0,.2),.03,.03) for sx in (-1,1) for sy in (-1,1)]; k.cyl('steel_galv',(0,0,.14),(0,0,.33),.02,12); k.box('paint_accent',(0,0,.335),(.10,.05,.03),b=.006)

def shop(new, label):
    k = new('workbench')                                          # floor, against a wall behind; working surface at z .92
    k.box('wood_pine',(0,0,.895),(2.5,.78,.05),b=.006); k.box('wood_ply',(0,.05,.28),(2.3,.62,.03)); [k.box('steel_dark',(sx*1.15,sy*.32,.44),(.07,.07,.87),b=.006) for sx in (-1,1) for sy in (-1,1)]; k.box('steel_dark',(0,-.36,.83),(2.3,.04,.08)); k.box('steel_dark',(0,.36,.83),(2.3,.04,.08))
    k.box('wood_ply',(0,.40,1.45),(2.5,.03,1.05)); [k.box('steel_dark',(sx*1.2,.42,1.45),(.05,.05,1.1)) for sx in (-1,1)]; k.box('emis_soft',(0,.24,2.0),(1.7,.05,.03),b=.004); k.box('steel_black',(0,.27,2.03),(1.9,.16,.05),b=.01); [k.beam('steel_black',(s*.9,.4,2.02),(s*.9,.27,2.03),.03,.03) for s in (-1,1)]
    k = new('packbench'); k.box('wood_ply',(0,0,.80),(2.7,.86,.045),b=.005); k.box('steel_galv',(0,-.432,.80),(2.7,.008,.05),b=.002); [k.box('steel_dark',(sx*1.25,sy*.36,.39),(.06,.06,.78)) for sx in (-1,1) for sy in (-1,1)]; k.box('wood_ply',(0,.05,.25),(2.45,.6,.03)); k.box('steel_dark',(0,.41,1.30),(2.7,.03,.03)); k.box('wood_ply',(0,.47,1.32),(2.7,.26,.03)); [k.box('steel_dark',(sx*1.3,.5,1.05),(.04,.2,.52)) for sx in (-1,1)]; [k.box('cardboard',(-.9+i*.55,.05,.27+.008*j),(.5,.52,.007),b=.001,R=rotz(.03*(j%3-1))) for i in range(3) for j in range(9)]
    k = new('easel'); [k.beam('wood_pine',(s*.33,.0,0),(s*.24,.05,1.75),.04,.03) for s in (-1,1)]; k.beam('wood_pine',(0,.5,0),(0,.06,1.7),.04,.03); k.box('wood_pine',(0,-.0,.82),(.7,.06,.03)); k.box('wood_ply',(0,.0,1.28),(.72,.02,.92),R=rotx(-.05))
    k = new('saw'); k.box('steel_alu',(0,0,.03),(.62,.34,.05),b=.012); k.box('steel_dark',(-.19,.09,.085),(.24,.03,.07),b=.004); k.box('steel_dark',(.19,.09,.085),(.24,.03,.07),b=.004); k.box('rubber',(0,-.02,.056),(.012,.28,.003),b=.0005); k.box('steel_dark',(0,.2,.12),(.12,.10,.18),b=.02); k.cyl('steel_galv',(-.075,.2,.2),(.075,.2,.2),.018,14); [k.box('rubber',(sx*.26,sy*.12,.003),(.05,.05,.01)) for sx in (-1,1) for sy in (-1,1)]
    k = new('sawarm')                                             # pivots about x through the origin; blade reaches forward
    k.box('paint_accent',(0,-.08,.03),(.06,.2,.06),b=.015); k.lathe('steel_alu',[(0,-.0016),(.125,-.0016),(.13,0),(.125,.0016),(0,.0016)],44,(0,-.20,-.0),0); [k.box('steel_alu',(0,-.20+math.cos(a)*.13,math.sin(a)*.13),(.004,.012,.008),R=rotx(a),b=.001) for a in np.linspace(0,2*PI,30,endpoint=False)]
    k.push((0,-.20,0)); k.sweep('paint_accent',[(0,math.cos(a)*.137,math.sin(a)*.137) for a in np.linspace(-.1,PI+.1,16)],.02,10); k.pop(); k.cyl('steel_dark',(.03,-.20,0),(.17,-.20,0),.045,18,bev=.01); k.sweep('plastic_black',smooth([(0,-.30,.09),(0,-.36,.13),(0,-.42,.12),(0,-.42,.06)],4),.016,10)
    k = new('plank'); k.box('wood_pine',(0,0,0),(1,.19,.036),b=.003); k = new('plankend'); k.box('wood_plank',(0,0,0),(.004,.19,.036),b=.0005)
    k = new('aframe')                                             # floor; deck beam top at z 1.0: scaled in the game
    k.box('wood_pine',(0,0,.955),(1.5,.09,.09)); [k.beam('wood_pine',(sx*.62,0,.93),(sx*.68,sy*.30,.02),.08,.045) for sx in (-1,1) for sy in (-1,1)]; [k.beam('wood_pine',(sx*.655,-.19,.38),(sx*.655,.19,.38),.05,.03) for sx in (-1,1)]
    k = new('dolly'); k.box('ramp_deck',(0,0,-.02),(.7,1.0,.05),b=.012); [k.box('steel_dark',(sx*.33,0,-.02),(.05,1.02,.065),b=.006) for sx in (-1,1)]; [k.cyl('rubber',(sx*.27-.02,sy*.38,-.085),(sx*.27+.02,sy*.38,-.085),.05,16,bev=.006) or k.box('steel_galv',(sx*.27,sy*.38,-.05),(.06,.05,.03)) for sx in (-1,1) for sy in (-1,1)]; k.box('paint_accent',(0,-.50,-.02),(.66,.03,.09),b=.01)
    k = new('patch'); k.box('case_black',(0,0,0),(.86,.10,.46),b=.015); k.box('steel_dark',(0,-.052,0),(.80,.006,.40),b=.002); [k.cyl('steel_dark',(sx*.34,.05,-.23),(sx*.34,.05,-.98),.022,10) for sx in (-1,1)]; k.box('steel_dark',(0,.05,-.99),(.8,.4,.02))
    for i,(m,s) in enumerate((('paint_accent',4),('duck',3),('paint_navy',6),('paint_white',24))):
        k.lathe(m,[(.034,0),(.056,0),(.056,.02),(.034,.022)],s,(-.27+i*.18,-.074,.05),1); k.lathe('rubber',[(0,0),(.036,0)][::-1],s,(-.27+i*.18,-.0745,.05),1); k.box('emis_led',(-.27+i*.18,-.056,.15),(.016,.006,.016),b=.001)
        q = new(f'pplug{i}'); q.lathe(m,[(0,-.05),(.031,-.05),(.031,.045),(.02,.055),(0,.055)],s,axis=1,crease=.3); q.cyl('rubber',(0,.05,0),(0,.09,0),.014,10); q.lathe('steel_galv',[(0,-.07),(.02,-.07),(.02,-.05),(0,-.05)],s,axis=1)
    k = new('fogger'); k.box('case_black',(0,0,.14),(.30,.42,.22),b=.02); k.cyl('steel_galv',(0,-.2,.15),(0,-.26,.15),.03,14); k.sweep('steel_dark',smooth([(0,.14,.25),(0,.12,.33),(0,-.10,.33),(0,-.12,.25)],4),.012,8)
    k = new('truck')                                              # ground, x forward; deck from x -3.0 to .55 at z .92, 2.1 wide
    L0, L1, Z, W = -3.0, .55, .92, 1.05
    [k.box('steel_dark',(-.55,s*.38,.66),(5.0,.09,.17),b=.01) for s in (-1,1)]; k.box('wood_plank',((L0+L1)/2,0,Z-.03),(L1-L0,2*W,.06),b=.006); [k.box('steel_galv',((L0+L1)/2,s*(W+.012),Z-.05),(L1-L0,.03,.12),b=.006) for s in (-1,1)]; k.box('steel_galv',(L0-.01,0,Z-.05),(.03,2*W+.05,.12),b=.006); [k.box('steel_dark',(L0+.25+i*.5,s*(W+.035),Z-.07),(.06,.03,.05),b=.004) for i in range(7) for s in (-1,1)]
    k.box('steel_dark',(L1+.02,0,Z+.42),(.05,2*W,.06)); [k.box('steel_dark',(L1+.02,y,Z+.2),(.04,.04,.45)) for y in np.linspace(-W+.03,W-.03,7)]
    P = [(.72,.50),(2.42,.50),(2.50,.62),(2.50,1.10),(2.40,1.26),(2.02,1.98),(1.92,2.05),(.80,2.05),(.72,1.98)]; n = len(P); V, F = [], []       # cab: side profile, tucked in towards the roof
    for s in (-1,1): V += [(x,s*(.98-.10*max(0,(z-1.25)/.8)),z) for x,z in P]
    for i in range(n): a, b = i, (i+1)%n; F.append((b,a,a+n,b+n))
    F.append(tuple(range(n))); F.append(tuple(range(2*n-1,n-1,-1))); car.surface(k,'truck_paint',V,F,.5)
    g = lambda x0,x1,z0,z1,s: [(x,s*(.985-.10*max(0,(z-1.25)/.8)),z) for x,z in ((x0,z0),(x1,z0),(x1-(z1-z0)*.52,z1),(x0,z1))]
    for s in (-1,1): q = g(1.0,2.24,1.32,1.86,s); q = q if s < 0 else q[::-1]; k.emit('car_glass',q,[(0,s,0)]*4,[(0,0),(1,0),(1,1),(0,1)],[(0,1,2,3)]); k.box('car_trim',(1.15,s*.99,1.17),(.17,.02,.03),b=.006); k.box('car_trim',(1.62,s*.985,.46),(1.7,.06,.10),b=.02); k.box('car_trim',(2.10,s*1.12,1.42),(.08,.14,.24),b=.03); label(k,'northgate',(1.55,s*.985,.92),.95,(1,0,0) if s < 0 else (-1,0,0),off=.004)
    d = norm((.72,0,.38)); c = np.array((2.21,0,1.62)); u = np.array((0,1,0.)); v = np.array((-.38,0,.72))/np.hypot(.38,.72); q = [c-u*.80-v*.31,c+u*.80-v*.31,c+u*.76+v*.31,c-u*.76+v*.31]; k.emit('car_glass',[p+d*.006 for p in q],[d]*4,[(0,0),(1,0),(1,1),(0,1)],[(0,1,2,3)])
    k.box('car_trim',(2.51,0,.86),(.04,1.1,.22),b=.02); k.box('car_trim',(2.52,0,.52),(.12,1.96,.18),b=.04); [k.lathe('emis_head',[(0,.02),(.06,.016),(.075,0)][::-1],18,(2.52,s*.72,.87),0) for s in (-1,1)]; [k.box('emis_tail',(L0-.03,s*.85,Z-.16),(.03,.2,.08),b=.006) for s in (-1,1)]; [k.box('car_trim',(1.55,s*.78,.52),(.98,.5,.22),b=.04) for s in (-1,1)]
    k = new('bump')                                               # a cable ramp across the lane
    V = [(math.cos(a)*-.42,s*1.35,max(.004,math.sin(a)*.085)) for s in (-1,1) for a in np.linspace(0,PI,9)]; car.surface(k,'rubber',V,[(i,i+1,i+10,i+9) for i in range(8)],.6); [k.box('duck',(x,y*.3,.083 if x==0 else .066),(.09,.12,.012),b=.003) for x in (0,) for y in range(-4,5)]
    k = new('truckwheel'); from_tyre(k)
    k = new('ratchet'); k.box('steel_galv',(0,0,0),(.055,.12,.02),b=.004); [k.lathe('steel_galv',[(0,-.004),(.03,-.004),(.03,.004),(0,.004)],16,(s*.03,-.02,.012),0) for s in (-1,1)]; k = new('ratcharm'); [k.box('steel_galv',(s*.024,-.075,.0),(.006,.15,.022),b=.002) for s in (-1,1)]; k.cyl('paint_accent',(-.032,-.145,0),(.032,-.145,0),.012,12,bev=.003)

def from_tyre(k):
    from warehouse import tyre
    tyre(k,(0,0,0),1,.38,.22,rim=True); k.lathe('steel_dark',[(0,-.05),(.07,-.05),(.07,.03),(0,.03)],16,axis=1)

def store(new, label):                                           # catalogue models, about their centre, 25 to 50 cm tall
    k = new('p_gloves')
    for s in (-1,1):
        k.push((s*.095,0,-.02),ry=s*.12); k.box('canvas_black',(0,0,-.10),(.10,.045,.11),b=.02); k.box('fabric_accent',(0,-.004,-.145),(.106,.052,.03),b=.012); k.box('canvas_black',(0,0,-.01),(.105,.042,.10),b=.018); k.box('rubber',(0,-.022,-.012),(.085,.012,.075),b=.006)
        for i in range(4): k.sweep('canvas_black',[(-.039+i*.026,0,.03),(-.041+i*.0272,-.004,.075),(-.042+i*.028,-.016,(.115,.128,.122,.10)[i])],[.0135,.0128,.0105],10); ball(k,'rubber',(-.042+i*.028,-.018,(.112,.125,.119,.097)[i]),.0118,10)
        k.sweep('canvas_black',smooth([(-s*.045,0,-.04),(-s*.075,-.006,0),(-s*.082,-.014,.045)],3),[.018,.018,.017,.016,.0155,.014,.013],10); k.pop()
    k = new('p_boots')
    for s in (-1,1):
        k.push((s*.085,s*.05,-.02),rz=s*.16); k.box('rubber',(0,-.035,-.13),(.10,.29,.028),b=.012); [k.box('rubber',(0,-.15+i*.045,-.148),(.095,.02,.014),b=.003) for i in range(6)]; ball(k,'paint_accent',(0,-.105,-.085),.052,18,(.93,1.35,.72)); k.sweep('paint_accent',smooth([(0,-.08,-.085),(0,.0,-.075),(0,.045,-.03),(0,.05,.06),(0,.055,.12)],3),[.046,.05,.052,.054,.056,.056,.054,.052,.05,.05,.052,.054,.055],16); k.lathe('canvas_black',[(.05,.0),(.06,.004),(.06,.028),(.045,.03)],18,(0,.055,.105)); [k.beam('paper',(-.03,-.0-.052+i*.017,-.028+i*.03),(.03,-.052+i*.017,-.018+i*.03),.007,.006) for i in range(4)]; k.pop()
    k = new('p_pads'); k.box('canvas_black',(0,0,0),(.36,.16,.44),b=.06); [k.box('steel_black',(s*.082,-.085,.08),(.15,.03,.17),b=.02) for s in (-1,1)]; [k.box('steel_black',(0,-.088,-.05-i*.065),(.26-i*.02,.028,.055),b=.012) for i in range(3)]; [k.box('steel_black',(s*.21,0,.17),(.13,.17,.10),b=.04) for s in (-1,1)]; [k.box('fabric_accent',(s*.10,-.01,.225),(.05,.17,.02),b=.008) for s in (-1,1)]; k.box('paint_accent',(0,-.104,.08),(.012,.008,.15),b=.002)
    k = new('p_radio')
    for s in (-1,1): k.push((s*.07,s*.03,0),rz=-s*.3); k.box('plastic_black',(0,0,-.04),(.066,.042,.17),b=.012); k.box('car_glass',(0,-.0215,.0),(.044,.002,.03),b=.0005); [k.box('plastic_grey',(-.014+i*.014,-.022,-.04-j*.014),(.01,.004,.009),b=.001) for i in range(3) for j in range(4)]; k.box('paint_accent',(-.036,0,-.0),(.008,.022,.045),b=.003); k.cyl('rubber',(.018,0,.04),(.018,0,.19),.0065,10,bev=.003); k.cyl('plastic_grey',(-.014,0,.045),(-.014,0,.062),.010,12); k.pop()
    k = new('p_cage'); R = .024; T = 'steel_alu'; [k.sweep(T,smooth([(-.34,s*.27,-.24),(-.31,s*.255,.05),(-.22,s*.21,.2),(.12,s*.21,.2),(.28,s*.25,.02),(.4,s*.27,-.24)],5),R*.8,12) for s in (-1,1)]; [k.cyl(T,(x,-.21,z),(x,.21,z),R*.8,12) for x,z in ((-.2,.2),(.12,.2))]; k.cyl(T,(-.32,-.262,-.05),(-.215,.21,.2),R*.7,10); k.cyl(T,(-.32,.262,-.05),(-.215,-.21,.2),R*.7,10); [k.cyl(T,(-.33,s*.265,-.12),(.35,s*.262,-.12),R*.7,10) for s in (-1,1)]; [k.cyl('rubber',(-.18,s*.215,.2),(.08,s*.215,.2),R*1.05,12,bev=.005) for s in (-1,1)]; [k.box('steel_dark',(x,s*.27,-.245),(.09,.08,.014),b=.003) for x in (-.34,.4) for s in (-1,1)]
    k = new('p_engine'); k.box('steel_alu',(0,0,-.03),(.40,.24,.24),b=.03); k.box('steel_dark',(0,0,-.17),(.38,.2,.07),b=.02)
    for s in (-1,1): k.push((0,s*.10,.11),rx=-s*.6); k.box('steel_alu',(0,0,0),(.40,.13,.09),b=.012); k.box('paint_accent',(0,0,.06),(.38,.10,.045),b=.016); k.pop(); [k.sweep('steel_galv',smooth([(-.14+i*.093,s*.16,.05),(-.14+i*.08,s*.24,.03),(-.12+i*.04,s*.26,-.08),(-.16,s*.24,-.16)],4),.019,10) for i in range(4)]
    for i in range(4): [k.lathe('steel_alu',[(.018,0),(.026,.05),(.034,.058),(.03,.06),(.016,.02)],14,(-.14+i*.093,s*.03,.14)) for s in (-1,1)]
    for y,z,r in ((0,-.09,.06),(-.09,.02,.035),(.09,.02,.035)): k.lathe('steel_black',[(0,-.012),(r,-.012),(r*.9,0),(r,.012),(0,.012)],22,(.225,y,z),0)
    k = new('p_policy'); k.box('steel_dark',(0,0,-.03),(.40,.28,.20),b=.018); k.box('steel_dark',(0,0,.085),(.41,.29,.05),b=.02); k.sweep('steel_galv',smooth([(-.06,0,.108),(-.05,0,.14),(.05,0,.14),(.06,0,.108)],4),.009,10); k.lathe('brass',[(0,0),(.032,0),(.03,.012),(0,.014)][::-1],20,(0,-.142,-.01),1); [k.box('steel_galv',(s*.14,-.142,.05),(.03,.012,.06),b=.004) for s in (-1,1)]; [k.box('steel_galv',(sx*.195,sy*.135,-.12),(.03,.03,.03),b=.008) for sx in (-1,1) for sy in (-1,1)]
    k = new('p_rack'); [k.box('steel_dark',(sx*.30,sy*.12,0),(.025,.025,.62)) for sx in (-1,1) for sy in (-1,1)]; [k.box('wood_ply',(0,0,z),(.62,.27,.018)) for z in (-.26,-.02,.22)]; [k.box('cardboard',(-.19+i*.19,0,-.19),(.16,.2,.12),b=.002) for i in range(3)]; [k.lathe('canvas_rope',[(.05,-.012+j*.018),(.075,-.004+j*.018),(.05,.006+j*.018)],18,(-.2,0,.0)) for j in range(4)]; k.box('canvas_dummy',(.0,0,.02),(.15,.2,.06),b=.028); k.box('canvas_dummy',(.01,0,.07),(.15,.19,.055),b=.026); k.box('case_black',(.2,0,.04),(.15,.2,.10),b=.01)
    k = new('p_belt'); k.sweep('leather',[(math.cos(a)*.20,math.sin(a)*.14,.04) for a in np.linspace(0,2*PI,36,endpoint=False)],.012,8,closed=True); k.sweep('leather',[(math.cos(a)*.20,math.sin(a)*.14,.06) for a in np.linspace(0,2*PI,36,endpoint=False)],.012,8,closed=True); k.box('brass',(0,-.145,.05),(.06,.016,.055),b=.006)
    for s in (-1,1): k.push((s*.15,-.115,-.03),rz=s*.5); k.box('leather',(0,-.02,0),(.12,.06,.16),b=.018); k.box('leather',(0,-.055,-.02),(.10,.03,.10),b=.012); k.cyl('paint_accent',(-.03,-.02,.07),(-.035,-.02,.15),.012,10,bev=.003); k.cyl('steel_alu',(.02,-.02,.07),(.022,-.02,.13),.007,8); k.pop()
    k = new('p_wrap'); k.push(rx=PI/2); k.lathe('bubble',[(.04,-.22),(.13,-.22),(.13,.22),(.04,.22)],34); [k.lathe('bubble',[(.1295,z-.009),(.134,z),(.1295,z+.009)],34) for z in np.linspace(-.2,.2,18)]; k.lathe('cardboard',[(.034,-.225),(.041,-.225),(.041,.225),(.034,.225)],22); k.pop()
    k = new('p_straps'); [k.lathe('fabric_accent',[(.02+i*.0075,-.024),(.026+i*.0075,-.024),(.026+i*.0075,.024),(.02+i*.0075,.024)],26,(s*.09,.02,-.06),1) for i in range(8) for s in (-1,1)]; k.push((0,-.06,.06),rx=.4); k.box('steel_galv',(0,0,0),(.09,.2,.03),b=.006); [k.box('steel_galv',(s*.038,-.05,.05),(.010,.24,.034),R=rotx(-.4),b=.003) for s in (-1,1)]; k.cyl('paint_accent',(-.05,-.155,.095),(.05,-.155,.095),.02,14,bev=.004); k.pop()
    k = new('p_jersey'); [k.box('jersey',(0,0,-.05+i*.03),(.34-.004*i,.26,.032),b=.014) for i in range(4)]; k.box('jersey',(0,-.045,.062),(.15,.10,.018),b=.008); k.lathe('canvas_black',[(.045,0),(.056,.008),(.045,.016)],20,(0,-.02,.062)); k.box('canvas_black',(0,-.131,.0),(.05,.003,.02),b=.001)

def add(out, new, label):
    for f in (things, cartons, tools, engine, shop, store): f(new, label)
