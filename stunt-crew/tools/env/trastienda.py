"""BAJO MANO - La trastienda: the back of a shop that has been "closed for stocktaking" for eleven years. The counter is gone; what is left is a lock-up.
Room x -7..7, y -5..5, ceiling 3.5 m. The inner room (x 3..7, y .6..5) has its own doorway and a skylight. +y is the back wall."""
import math, random
import numpy as np
from kit import Kit, rotx, roty, rotz, smooth
from warehouse import cubeta, bidon, pon, extinguisher
from gear import label
import organ
GROUND = 'cemento_o'; BOUNDS = (-8,-6,16,12); X, Y, H = 7.0, 5.0, 3.5; PX, PY = 3.0, .6; DOOR = (4.0,5.7)
SKYL = (4.1,5.9,2.3,4.1)                                          # skylight over the inner room

def shell(k):
    k.grp = 'lm'; k.sheet('cemento_o',(-X,-Y,0),(2*X,0,0),(0,2*Y,0),4,3)
    def wall(o,u,L,mat,holes=()):
        o, u = np.array(o,float), np.array(u,float); xs = sorted({0,L}|{v for h in holes for v in h[:2]}); zs = sorted({0,1.15,H}|{v for h in holes for v in h[2:]})
        for a,b in zip(xs,xs[1:]):
            for c,d in zip(zs,zs[1:]):
                if any(h[0]<(a+b)/2<h[1] and h[2]<(c+d)/2<h[3] for h in holes): continue
                k.sheet('zocalo_o' if d <= 1.16 and mat != 'brick' else mat, o+u*a+np.array([0,0,c]), u*(b-a), (0,0,d-c), max(1,int((b-a)/2)), 1)
    wall((-X,Y,0),(1,0,0),2*X,'brick',[(1.2,3.6,2.35,3.05),(4.6,7.0,2.35,3.05)]); wall((X,-Y,0),(-1,0,0),2*X,'enlucido',[(1.0,4.0,0,2.75)]); wall((-X,-Y,0),(0,1,0),2*Y,'enlucido',[(3.9,5.1,0,2.3)]); wall((X,Y,0),(0,-1,0),2*Y,'brick')
    # the inner room: two partition walls, plastered both sides
    a0, a1 = DOOR; wall((PX,PY,0),(1,0,0),X-PX,'hormigon_o',[(a0-PX,a1-PX,0,2.3)]); wall((X,PY+.12,0),(-1,0,0),X-PX,'hormigon_o',[(X-a1,X-a0,0,2.3)]); wall((PX,Y,0),(0,-1,0),Y-PY,'hormigon_o'); wall((PX+.12,PY,0),(0,1,0),Y-PY,'hormigon_o')
    def ceil(x0,x1,y0,y1): k.sheet('enlucido',(x1,y0,H),(x0-x1,0,0),(0,y1-y0,0),max(1,int((x1-x0)/2)),max(1,int((y1-y0)/2)))
    sx0,sx1,sy0,sy1 = SKYL; ceil(-X,sx0,-Y,Y); ceil(sx1,X,-Y,Y); ceil(sx0,sx1,-Y,sy0); ceil(sx0,sx1,sy1,Y)
    for o,u in (((sx0,sy0,H),(sx1-sx0,0,0)),((sx1,sy0,H),(0,sy1-sy0,0)),((sx1,sy1,H),(sx0-sx1,0,0)),((sx0,sy1,H),(0,sy0-sy1,0))): k.sheet('enlucido',np.array(o)+np.array([0,0,.55]),u,(0,0,-.55))
    k.grp = 'vc'
    k.sheet('glass_night',(sx1,sy0,H+.5),(sx0-sx1,0,0),(0,sy1-sy0,0),3,3); [k.box('steel_dark',((sx0+sx1)/2,sy0+(sy1-sy0)*q,H+.46),(sx1-sx0,.05,.06)) for q in (0,.5,1)]; [k.box('steel_dark',(sx0+(sx1-sx0)*q,(sy0+sy1)/2,H+.46),(.05,sy1-sy0,.06)) for q in (0,.33,.66,1)]
    for x0,x1 in ((-5.8,-3.4),(-2.4,0)):
        k.sheet('glass_night',(x0,Y+.10,2.35),(x1-x0,0,0),(0,0,.7),4,2); [k.box('steel_dark',((x0+x1)/2,Y-.01,z),(x1-x0+.16,.18,.08)) for z in (2.35,3.05)]; [k.box('steel_dark',(x0+(x1-x0)*q,Y+.02,2.7),(.06,.12,.7)) for q in (0,.25,.5,.75,1)]
    for y in np.arange(-4.2,4.6,1.4): k.box('steel_dark',(-2.0,y,H-.11),(10.0,.18,.22),b=.02); y < PY and k.box('steel_dark',(5.0,y,H-.11),(4.0,.18,.22),b=.02)
    k.box('steel_dark',(-2,0,H-.33),(.24,10,.24),b=.02); [(k.box('steel_dark',(-2,s*4.8,1.65),(.22,.22,3.1),b=.02),k.col((-2,s*4.8,1.6),(.24,.24,3.2))) for s in (-1,1)]
    k.box('hormigon_o',(PX+.06,(PY+Y)/2,H-.01),(.13,Y-PY,.02)); [k.box('steel_dark',(x,PY+.06,1.16),(.12,.20,2.34),b=.01) for x in DOOR]; k.box('steel_dark',(sum(DOOR)/2,PY+.06,2.34),(DOOR[1]-DOOR[0]+.24,.20,.12),b=.01)
    # skirting, dado rail
    for a,b in (((-X,Y-.02),(PX,Y-.02)),((-X,-Y+.02),(3.0,-Y+.02)),((6.0,-Y+.02),(X,-Y+.02)),((-X+.02,-Y),(-X+.02,-1.1)),((-X+.02,.1),(-X+.02,Y)),((X-.02,-Y),(X-.02,PY)),((PX-.02,PY),(PX-.02,Y)),((PX,PY-.02),(DOOR[0]-.06,PY-.02)),((DOOR[1]+.06,PY-.02),(X,PY-.02))):
        c = ((a[0]+b[0])/2,(a[1]+b[1])/2); s = (max(.04,abs(b[0]-a[0])),max(.04,abs(b[1]-a[1]))); k.box('steel_dark',(*c,.08),(*s,.16),b=.008); k.box('steel_dark',(*c,1.16),(*s,.05),b=.008)
    k.col((0,0,-.5),(2*X+2,2*Y+2,1),tag='floor')
    for c,s in (((0,Y+.5,2),(2*X+2,1,5)),((0,-Y-.5,2),(2*X+2,1,5)),((-X-.5,0,2),(1,2*Y,5)),((X+.5,0,2),(1,2*Y,5)),((PX+.06,(PY+Y)/2,1.75),(.14,Y-PY,3.5)),(((PX+DOOR[0])/2,PY+.06,1.75),(DOOR[0]-PX,.14,3.5)),(((X+DOOR[1])/2,PY+.06,1.75),(X-DOOR[1],.14,3.5)),((sum(DOOR)/2,PY+.06,2.9),(1.7,.14,1.2)),((0,0,H+.6),(2*X,2*Y,.2))): k.col(c,s)

def shutter(k):
    y = -Y
    for i in range(27): k.sweep('steel_slat',[(3.05,y+.05,.06+i*.095),(4.5,y+.05,.06+i*.095),(5.95,y+.05,.06+i*.095)],.05,8,caps=False)
    k.box('steel_dark',(4.5,y+.18,2.86),(3.3,.36,.34),b=.02); [k.box('steel_dark',(x,y+.08,1.36),(.12,.16,2.7),b=.01) for x in (3.0,6.0)]; k.box('steel_dark',(4.5,y+.1,.05),(2.9,.08,.09))
    for i in range(9): k.box('paint_white',(3.15+i*.34,-3.02,.003),(.2,.09,.004),b=.001)
    for s in (3.08,5.92): [k.box('paint_white',(s,-4.75+j*.3,.003),(.09,.18,.004),b=.001) for j in range(6)]

def estanteria(k, w, z, seed, d=.42, m='steel_dark'):
    """Slotted-angle shelving, loaded by whoever was in a hurry. Origin at the wall, facing -y."""
    rnd = random.Random(seed); h = z[-1]+.05
    for sx in (-1,1):
        for y in (-.02,-d+.02): k.box(m,(sx*(w/2-.02),y,h/2),(.036,.036,h),b=.002)
    k.beam('steel_galv',(-w/2+.03,-.012,.15),(w/2-.03,-.012,h-.1),.004,.022); k.beam('steel_galv',(w/2-.03,-.012,.15),(-w/2+.03,-.012,h-.1),.004,.022)
    for i,zz in enumerate(z):
        k.box('steel_galv',(0,-d/2,zz),(w-.02,d-.02,.014),b=.002); [k.box(m,(0,q,zz-.018),(w-.05,.012,.045),b=.002) for q in (-.012,-d+.012)]
        if i == len(z)-1: free = .30
        else: free = z[i+1]-zz-.10
        x = -w/2+.08
        while x < w/2-.26:
            q = rnd.uniform(.26,.44); q = min(q, w/2-.06-x); t = rnd.random()
            if t < .62: hh = min(free,rnd.uniform(.17,.28)); cubeta(k,x+q/2,-d/2,zz+.008,q-.02,d-.08,hh,rnd.uniform(-.05,.05),rnd)
            elif t < .80:                                         # five-litre cans
                for j in range(2): j*.17 < q-.12 and (k.box(('plastic_black','plastic_grey')[j],(x+.09+j*.17,-d/2,zz+.008+.115),(.15,.24,.23),b=.02), k.cyl('steel_black',(x+.09+j*.17,-d/2-.06,zz+.23),(x+.09+j*.17,-d/2-.06,zz+.262),.022,12), k.box('steel_black',(x+.09+j*.17,-d/2+.04,zz+.256),(.022,.12,.016),b=.006)) if free > .27 else k.box('steel_black',(x+.09+j*.17,-d/2,zz+.07),(.15,.24,.12),b=.01)
            elif t < .92:                                         # lever files
                for j in range(int(q/.075)): hh = min(free,.31); k.box(('steel_black','paint_grey','case_black')[(j+i)%3],(x+.04+j*.075,-d/2-.02,zz+.008+hh/2),(.068,.27,hh),R=roty(.07*(j==int(q/.075)-1)),b=.003); k.box('paper',(x+.04+j*.075,-d/2-.157,zz+hh*.68),(.042,.002,hh*.30),b=.0004)
            x += q+rnd.uniform(.01,.10)
    k.col((0,-d/2,h/2),(w,d,h))

def fondo(k):
    """West wall: shelving where the counter used to be, and the steel door to the shop."""
    rnd = random.Random(12)
    with k.at(-X+.03,3.9,0,math.pi/2): estanteria(k,1.75,(.14,.62,1.10,1.58,2.06),5)
    with k.at(-X+.03,2.1,0,math.pi/2): estanteria(k,1.75,(.14,.72,1.30,1.88),6)
    with k.at(-X+.03,-3.55,0,math.pi/2): estanteria(k,1.9,(.14,.66,1.18,1.70),7)
    # steel door to the shop, bolted
    with k.at(-X+.02,-.5,0,math.pi/2): pon(k,MOD('puerta_m')); k.box('steel_dark',(0,-.012,2.22),(1.24,.05,.12),b=.004); [k.box('steel_dark',(sx*.58,-.012,1.1),(.09,.05,2.3),b=.004) for sx in (-1,1)]; k.box('steel_alu',(0,-.075,1.24),(1.06,.018,.055),b=.004); [k.box('steel_dark',(sx*.50,-.06,1.24),(.05,.05,.10),b=.004) for sx in (-1,1)]
    with k.at(-X+.02,-1.62,2.62,math.pi/2): pon(k,MOD('camara_s'))
    # drums and cans in the corner past the door
    bidon(k,-6.58,-1.95,0,'steel_dark',.4); k.col((-6.58,-1.95,.44),(.58,.58,.88)); k.box('plastic_black',(-6.55,-1.92,1.0),(.36,.28,.22),R=rotz(.3),b=.02)

_M = {}
def MOD(n):
    if not _M:
        def new(q): _M[q] = Kit(); _M[q].seg = 9; return _M[q]
        organ.local(new,label); organ.almacen(new,label)
    return _M[n]

def corner(k):
    """Where things get decided: sofa, wall of paper, coffee, and the two screens nobody mentions."""
    with k.at(6.55,-2.0,0,-math.pi/2):                            # leather sofa against the east wall, facing in
        k.box('leather',(0,-.42,.27),(1.9,.86,.28),b=.05); k.box('leather',(0,-.10,.66),(1.9,.24,.62),b=.08); [k.box('leather',(s*.93,-.42,.46),(.22,.88,.42),b=.08) for s in (-1,1)]; [k.box('leather',(s*.41,-.50,.46),(.80,.70,.16),b=.06) for s in (-1,1)]; [k.cyl('steel_black',(sx*.8,sy,0),(sx*.8,sy,.14),.018,10) for sx in (-1,1) for sy in (-.12,-.76)]; k.box('jersey',(.52,-.40,.62),(.40,.12,.34),R=rotx(.4)@rotz(.2),b=.05); k.col((0,-.42,.3),(2.1,.88,.6)); k.col((0,-.1,.6),(2.1,.26,.9))
    # board: plan of the city in sheets, notes over it
    k.box('steel_black',(X-.03,-2.0,2.02),(.04,2.2,1.05),b=.004); k.box('fabric_mat',(X-.052,-2.0,2.02),(.004,2.12,.97),b=.001); rnd = random.Random(3)
    [k.box('paper',(X-.057,-2.62+i*.43,2.12+(j-.5)*.40),(.003,.42,.39),b=.0005) for i in range(3) for j in range(2)]
    [k.box('steel_dark',(X-.0592,-2.82+rnd.random()*1.24,1.74+rnd.random()*.76),(.0012,)+((rnd.uniform(.2,.6),.005) if i%2 else (.005,rnd.uniform(.15,.5))),R=rotx(rnd.uniform(-.25,.25)),b=.0002) for i in range(26)]
    for i in range(7): y, z = -1.30+(i%3)*.17+rnd.uniform(-.02,.02), 1.72+(i//3)*.27; k.box('paper',(X-.057,y,z),(.003,.13,.19),R=rotx(rnd.uniform(-.1,.1)),b=.0005); k.lathe('steel_alu',[(0,-.004),(.005,0),(0,.004)],8,(X-.061,y,z+.08))
    with k.at(6.6,-.25,0,-math.pi/2):                             # filing cabinet, screens on top
        k.box('paint_grey',(0,-.24,.42),(.92,.48,.82),b=.008); [k.box('paint_grey',(s*.225,-.487,.30+q*.34),(.43,.014,.32),b=.005) for s in (-1,1) for q in (0,1)]; [k.box('steel_alu',(s*.225,-.500,.38+q*.34),(.12,.014,.020),b=.003) for s in (-1,1) for q in (0,1)]; k.col((0,-.24,.42),(.92,.48,.84))
        with k.at(-.08,-.22,.835): pon(k,MOD('monitores'))
        k.lathe('case_black',[(0,.835),(.032,.835),(.036,.92),(.031,.92),(.028,.845),(0,.845)],18,(.37,-.36,0))
    # radiator, conduit, extinguisher
    for i in range(12): k.box('paint_grey',(1.15+i*.09,Y-.12,.55),(.075,.14,.72),b=.03)
    k.col((1.65,Y-.12,.5),(1.15,.2,1.0)); k.sweep('steel_galv',smooth([(2.35,Y-.10,.25),(2.62,Y-.08,.3),(2.7,Y-.08,.6),(2.7,Y-.08,3.4)],6),.018,8); k.sweep('steel_galv',[(x,-Y+.08,3.12) for x in np.linspace(-6.9,2.8,9)],.022,8); [k.box('steel_dark',(x,-Y+.06,3.12),(.03,.10,.07),b=.003) for x in np.arange(-6.4,2.8,1.5)]
    for x, z in ((-5.2,1.3),(-2.6,1.3),(-.4,1.3)): k.sweep('steel_galv',[(x,-Y+.05,3.1),(x,-Y+.05,z+.05)],.010,6); k.box('paint_grey',(x,-Y+.05,z),(.09,.05,.12),b=.006)
    with k.at(-1.0,-Y+.0,0,0): extinguisher(k)
    label(k,'nopasar',(-3.0,-Y+.01,2.42),1.7,(-1,0,0))
    rnd = random.Random(8); cubeta(k,2.4,-4.55,0,.58,.45,.40,.05,rnd); cubeta(k,2.42,-4.52,.41,.55,.43,.34,-.08,rnd); cubeta(k,1.75,-4.6,0,.55,.45,.42,.02,rnd); k.col((2.1,-4.55,.42),(1.25,.55,.84))
    # inner room: extraction duct, conduit, strip light, a run of low shelving
    k.cyl('steel_galv',(6.72,.9,2.95),(6.72,4.95,2.95),.17,28); [k.lathe('steel_dark',[(.168,-.012),(.182,-.012),(.182,.012),(.168,.012)],28,(6.72,y,2.95),1) for y in np.arange(1.2,4.9,.9)]; [k.box('steel_galv',(6.72,y,3.32),(.02,.02,.42),b=.002) for y in (1.65,3.45)]
    k.box('steel_dark',(6.52,2.6,2.86),(.05,.42,.26),b=.004); [k.box('steel_galv',(6.49,2.6,2.76+i*.045),(.03,.38,.006),R=roty(.6),b=.001) for i in range(5)]
    k.sweep('steel_galv',[(6.95,3.9,2.7),(6.95,3.9,1.36)],.010,6); k.box('paint_grey',(6.95,3.9,1.30),(.05,.09,.12),b=.006)
    k.box('paint_grey',(3.9,2.9,3.40),(.12,1.7,.07),b=.012); k.box('emis_panel',(3.9,2.9,3.362),(.08,1.62,.010),b=.003)

def pendant(k, x, y, z=2.45, r=.20):
    k.cyl('steel_black',(x,y,z+.24),(x,y,H-.02),.004,5); k.lathe('steel_black',[(0,.25),(.035,.25),(.05,.18),(r*.6,.11),(r,0),(r-.006,-.004),(r*.55,.09),(0,.12)],32,(x,y,z)); k.lathe('emis_warm',[(0,-.005),(.026,.01),(.03,.04),(.015,.08),(0,.09)],14,(x,y,z))
def tubo(k, x, y, a=0, L=1.5, z=2.86):
    with k.at(x,y,z,a): k.box('paint_grey',(0,0,0),(L,.12,.055),b=.010); k.box('emis_panel',(0,0,-.030),(L-.08,.078,.010),b=.003); [k.cyl('steel_galv',(s*L*.4,0,.02),(s*L*.4,0,H-z-.01),.003,5) for s in (-1,1)]
LAMPS = [(5.2,-2.6,2.35),(-5.2,.6,2.45)]
TUBOS = [(-3.75,3.1,0),(.05,3.1,0),(-4.2,-3.2,0)]
def lights(k): [pendant(k,*p) for p in LAMPS]; [tubo(k,*t) for t in TUBOS]; k.sweep('rubber',smooth([(-3.0,3.1,2.9),(-1.8,3.0,3.18),(-.8,3.1,2.9)],8),.005,5)

def build():
    k = Kit(); k.seg = .8
    for f in (shell, shutter, fondo, corner, lights): f(k); assert not k.stack, f.__name__
    return k
SUN = dict(type='SUN', dir=(.10,.16,-.98), energy=1.7, color=(.50,.62,1.0), live=True)      # the moon, straight down the skylight
LIVE = [SUN, dict(type='SPOT', pos=(-1.9,1.2,3.05), aim=(-2.2,4.2,.8), energy=460, color=(1,.88,.70), size=.95, blend=.85, live=True), dict(type='SPOT', pos=(3.4,-2.0,3.05), aim=(4.9,-2.5,.6), energy=340, color=(1,.74,.46), size=.80, blend=.9, live=True)]
BAKED = [dict(type='POINT', pos=(x,y,z-.10), energy=58 if x > 0 else 26, color=(1,.72,.44), size=.06) for x,y,z in LAMPS] + [dict(type='AREA', pos=(x,y,2.82), aim=(x,y+.01,0), energy=e, color=(1,.93,.80), size=(1.42,.08)) for (x,y,_),e in zip(TUBOS,(54,54,46))] \
  + [dict(type='AREA', pos=(x,Y-.05,2.7), aim=(x,0,1.2), energy=9, color=(.42,.58,1), size=(2.3,.65)) for x in (-4.6,-1.2)] + [dict(type='AREA', pos=(5.0,3.2,H+.4), aim=(5,3.2,0), energy=34, color=(.45,.56,1), size=(1.7,1.7)), dict(type='AREA', pos=(3.9,2.9,3.34), aim=(3.91,2.9,0), energy=48, color=(.93,.97,1), size=(1.6,.08)), dict(type='AREA', pos=(-.5,-.3,3.3), aim=(-.5,-.3,0), energy=22, color=(1,.88,.74), size=(6,4))]
PROBE = ((-1.0,-.4,1.6),(-1,5,1.6)); VIEWS = dict(a=((1.8,-3.6,1.65),(-4.5,3.6,1.3),70), b=((-5.6,2.2,1.7),(4.5,-4,1.3),70), c=((-1.5,-1.5,1.6),(5.0,3.4,1.4),66), d=((3.4,4.6,1.7),(7,1,1.6),80))
ALB = dict(cemento_o=(.11,.108,.103), zocalo_o=(.055,.062,.064), enlucido=(.27,.262,.245), hormigon_o=(.17,.168,.162), leather=(.05,.026,.014), jersey=(.05,.05,.055), paper=(.7,.68,.62), paint_ind=(.088,.1,.095), glass_night=(.02,.03,.06), decal2=(.4,.4,.4))
