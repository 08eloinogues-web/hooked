"""La mesa de envasado y lo que se compra para uno mismo en la tienda (centrado en su origen, de 25 a 50 cm). Mismos ejes que gear.py: -y es el frente."""
import math, random, numpy as np
from kit import Kit, rotx, roty, rotz, smooth, norm
PI = math.pi

def ball(k, m, c, r, n=18, sq=(1,1,1)):
    """Ellipsoid from a lathe."""
    k.push(c, R=np.diag(sq)); k.lathe(m, [(max(0,math.sin(a)*r), -math.cos(a)*r) for a in np.linspace(0,PI,11)], n, crease=1.6); k.pop()

def mesas(new, label):
    k = new('packbench')                                          # mesa de envasado: tablero a .826, balda de recipientes a 1.335, luz bajo la balda
    k.box('inox',(0,0,.812),(2.70,.86,.028),b=.004); k.box('inox',(0,-.427,.79),(2.70,.008,.05),b=.002); k.box('steel_dark',(0,.05,.25),(2.45,.60,.02),b=.003); [k.box('steel_dark',(0,sy*.36,.74),(2.50,.035,.07),b=.004) for sy in (-1,1)]
    for sx in (-1,1):
        for sy in (-1,1): k.box('steel_dark',(sx*1.25,sy*.36,.40),(.05,.05,.79),b=.004); k.box('case_black',(sx*1.25,sy*.36,.006),(.07,.07,.012),b=.002)
        k.box('steel_dark',(sx*1.30,.52,1.08),(.035,.12,.52),b=.004)
    k.box('steel_dark',(0,.47,1.322),(2.70,.26,.024),b=.004); k.box('steel_alu',(0,.337,1.332),(2.70,.008,.040),b=.002); k.box('steel_dark',(0,.585,1.08),(2.60,.012,.50),b=.002); [k.box('hueco',(x,.578,z),(.010,.002,.026),b=.0004) for x in np.arange(-1.2,1.25,.12) for z in (.95,1.07,1.19)]
    k.box('steel_black',(0,.40,1.300),(2.30,.050,.022),b=.004); k.box('luz_mesa',(0,.40,1.2885),(2.24,.030,.002),b=.0004); k.box('rubber',(-.04,-.12,.8275),(.62,.44,.004),b=.001); k.box('steel_alu',(-.04,.105,.829),(.62,.006,.004),b=.001)
    [k.box(('plastic_grey','steel_black','plastic_grey')[i],(-.80+i*.80,.05,.36),(.62,.46,.20),b=.014) for i in range(3)]; [k.box('steel_black',(-.80+i*.80,.05,.468),(.64,.48,.022),b=.006) for i in range(3)]; k.cyl('case_black',(.92,.30,.826),(.92,.30,1.02),.052,22) if False else None

def store(new, label):                                           # catalogue models, about their centre, 25 to 50 cm tall
    k = new('p_gloves')
    for s in (-1,1):
        k.push((s*.095,0,-.02),ry=s*.12); k.box('canvas_black',(0,0,-.10),(.10,.045,.11),b=.02); k.box('canvas_black',(0,-.004,-.145),(.106,.052,.03),b=.012); k.box('canvas_black',(0,0,-.01),(.105,.042,.10),b=.018); k.box('rubber',(0,-.022,-.012),(.085,.012,.075),b=.006)
        for i in range(4): k.sweep('canvas_black',[(-.039+i*.026,0,.03),(-.041+i*.0272,-.004,.075),(-.042+i*.028,-.016,(.115,.128,.122,.10)[i])],[.0135,.0128,.0105],10); ball(k,'rubber',(-.042+i*.028,-.018,(.112,.125,.119,.097)[i]),.0118,10)
        k.sweep('canvas_black',smooth([(-s*.045,0,-.04),(-s*.075,-.006,0),(-s*.082,-.014,.045)],3),[.018,.018,.017,.016,.0155,.014,.013],10); k.pop()
    k = new('p_boots')
    for s in (-1,1):
        k.push((s*.085,s*.05,-.02),rz=s*.16); k.box('rubber',(0,-.035,-.13),(.10,.29,.028),b=.012); [k.box('rubber',(0,-.15+i*.045,-.148),(.095,.02,.014),b=.003) for i in range(6)]; ball(k,'rubber',(0,-.105,-.085),.052,18,(.93,1.35,.72)); k.sweep('canvas_black',smooth([(0,-.08,-.085),(0,.0,-.075),(0,.045,-.03),(0,.05,.06),(0,.055,.12)],3),[.046,.05,.052,.054,.056,.056,.054,.052,.05,.05,.052,.054,.055],16); k.lathe('canvas_black',[(.05,.0),(.06,.004),(.06,.028),(.045,.03)],18,(0,.055,.105)); [k.beam('canvas_black',(-.03,-.0-.052+i*.017,-.028+i*.03),(.03,-.052+i*.017,-.018+i*.03),.007,.006) for i in range(4)]; k.pop()
    k = new('p_pads'); k.box('canvas_black',(0,0,0),(.36,.16,.44),b=.06); [k.box('steel_black',(s*.082,-.085,.08),(.15,.03,.17),b=.02) for s in (-1,1)]; [k.box('steel_black',(0,-.088,-.05-i*.065),(.26-i*.02,.028,.055),b=.012) for i in range(3)]; [k.box('steel_black',(s*.21,0,.17),(.13,.17,.10),b=.04) for s in (-1,1)]; [k.box('canvas_black',(s*.10,-.01,.225),(.05,.17,.02),b=.008) for s in (-1,1)]; k.box('paint_accent',(0,-.104,.08),(.012,.008,.15),b=.002)
    k = new('p_radio')
    for s in (-1,1): k.push((s*.07,s*.03,0),rz=-s*.3); k.box('plastic_black',(0,0,-.04),(.066,.042,.17),b=.012); k.box('car_glass',(0,-.0215,.0),(.044,.002,.03),b=.0005); [k.box('plastic_grey',(-.014+i*.014,-.022,-.04-j*.014),(.01,.004,.009),b=.001) for i in range(3) for j in range(4)]; k.box('paint_accent',(-.036,0,-.0),(.008,.022,.045),b=.003); k.cyl('rubber',(.018,0,.04),(.018,0,.19),.0065,10,bev=.003); k.cyl('plastic_grey',(-.014,0,.045),(-.014,0,.062),.010,12); k.pop()
    k = new('p_cage'); R = .024; T = 'steel_alu'; [k.sweep(T,smooth([(-.34,s*.27,-.24),(-.31,s*.255,.05),(-.22,s*.21,.2),(.12,s*.21,.2),(.28,s*.25,.02),(.4,s*.27,-.24)],5),R*.8,12) for s in (-1,1)]; [k.cyl(T,(x,-.21,z),(x,.21,z),R*.8,12) for x,z in ((-.2,.2),(.12,.2))]; k.cyl(T,(-.32,-.262,-.05),(-.215,.21,.2),R*.7,10); k.cyl(T,(-.32,.262,-.05),(-.215,-.21,.2),R*.7,10); [k.cyl(T,(-.33,s*.265,-.12),(.35,s*.262,-.12),R*.7,10) for s in (-1,1)]; [k.cyl('rubber',(-.18,s*.215,.2),(.08,s*.215,.2),R*1.05,12,bev=.005) for s in (-1,1)]; [k.box('steel_dark',(x,s*.27,-.245),(.09,.08,.014),b=.003) for x in (-.34,.4) for s in (-1,1)]
    k = new('p_engine'); k.box('steel_alu',(0,0,-.03),(.40,.24,.24),b=.03); k.box('steel_dark',(0,0,-.17),(.38,.2,.07),b=.02)
    for s in (-1,1): k.push((0,s*.10,.11),rx=-s*.6); k.box('steel_alu',(0,0,0),(.40,.13,.09),b=.012); k.box('steel_dark',(0,0,.06),(.38,.10,.045),b=.016); k.pop(); [k.sweep('steel_galv',smooth([(-.14+i*.093,s*.16,.05),(-.14+i*.08,s*.24,.03),(-.12+i*.04,s*.26,-.08),(-.16,s*.24,-.16)],4),.019,10) for i in range(4)]
    for i in range(4): [k.lathe('steel_alu',[(.018,0),(.026,.05),(.034,.058),(.03,.06),(.016,.02)],14,(-.14+i*.093,s*.03,.14)) for s in (-1,1)]
    for y,z,r in ((0,-.09,.06),(-.09,.02,.035),(.09,.02,.035)): k.lathe('steel_black',[(0,-.012),(r,-.012),(r*.9,0),(r,.012),(0,.012)],22,(.225,y,z),0)
    k = new('p_policy'); k.box('steel_dark',(0,0,-.03),(.40,.28,.20),b=.018); k.box('steel_dark',(0,0,.085),(.41,.29,.05),b=.02); k.sweep('steel_galv',smooth([(-.06,0,.108),(-.05,0,.14),(.05,0,.14),(.06,0,.108)],4),.009,10); k.lathe('steel_alu',[(0,0),(.032,0),(.03,.012),(0,.014)][::-1],20,(0,-.142,-.01),1); [k.box('steel_galv',(s*.14,-.142,.05),(.03,.012,.06),b=.004) for s in (-1,1)]; [k.box('steel_galv',(sx*.195,sy*.135,-.12),(.03,.03,.03),b=.008) for sx in (-1,1) for sy in (-1,1)]
    k = new('p_belt'); k.sweep('leather',[(math.cos(a)*.20,math.sin(a)*.14,.04) for a in np.linspace(0,2*PI,36,endpoint=False)],.012,8,closed=True); k.sweep('leather',[(math.cos(a)*.20,math.sin(a)*.14,.06) for a in np.linspace(0,2*PI,36,endpoint=False)],.012,8,closed=True); k.box('steel_alu',(0,-.145,.05),(.06,.016,.055),b=.006)
    for s in (-1,1): k.push((s*.15,-.115,-.03),rz=s*.5); k.box('leather',(0,-.02,0),(.12,.06,.16),b=.018); k.box('leather',(0,-.055,-.02),(.10,.03,.10),b=.012); k.cyl('paint_accent',(-.03,-.02,.07),(-.035,-.02,.15),.012,10,bev=.003); k.cyl('steel_alu',(.02,-.02,.07),(.022,-.02,.13),.007,8); k.pop()
    k = new('p_jersey'); [k.box('jersey',(0,0,-.05+i*.03),(.34-.004*i,.26,.032),b=.014) for i in range(4)]; k.box('jersey',(0,-.045,.062),(.15,.10,.018),b=.008); k.lathe('canvas_black',[(.045,0),(.056,.008),(.045,.016)],20,(0,-.02,.062)); k.box('canvas_black',(0,-.131,.0),(.05,.003,.02),b=.001)

def add(out, new, label):
    for f in (mesas, store): f(new, label)
