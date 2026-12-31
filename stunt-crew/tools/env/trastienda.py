"""BAJO MANO — La trastienda: the back room of a haberdashery that has been "closed for stocktaking" for eleven years.
Room x -7..7, y -5..5, ceiling 3.5 m. The moon room (x 3..7, y .6..5) has its own doorway and a skylight. +y is the back wall."""
import math, random
import numpy as np
from kit import Kit, rotx, roty, rotz, smooth
from warehouse import carton, extinguisher
from gear import label
GROUND = 'wood_floor'; BOUNDS = (-8,-6,16,12); X, Y, H = 7.0, 5.0, 3.5; PX, PY = 3.0, .6; DOOR = (4.0,5.7)
SKYL = (4.1,5.9,2.3,4.1)                                          # skylight over the condenser
CLOTH = ('fabric_accent','paint_navy','duck','glaze','paper','paint_door','jersey','leather','brass')

def shell(k):
    k.grp = 'lm'; k.sheet('wood_floor',(-X,-Y,0),(2*X,0,0),(0,2*Y,0),4,3)
    def wall(o,u,L,mat,holes=()):
        o, u = np.array(o,float), np.array(u,float); xs = sorted({0,L}|{v for h in holes for v in h[:2]}); zs = sorted({0,1.15,H}|{v for h in holes for v in h[2:]})
        for a,b in zip(xs,xs[1:]):
            for c,d in zip(zs,zs[1:]):
                if any(h[0]<(a+b)/2<h[1] and h[2]<(c+d)/2<h[3] for h in holes): continue
                k.sheet('panel_wood' if d <= 1.16 and mat != 'brick' else mat, o+u*a+np.array([0,0,c]), u*(b-a), (0,0,d-c), max(1,int((b-a)/2)), 1)
    wall((-X,Y,0),(1,0,0),2*X,'brick',[(1.2,3.6,2.35,3.05),(4.6,7.0,2.35,3.05)]); wall((X,-Y,0),(-1,0,0),2*X,'plaster_old',[(1.0,4.0,0,2.75)]); wall((-X,-Y,0),(0,1,0),2*Y,'plaster_old',[(3.9,5.1,0,2.3)]); wall((X,Y,0),(0,-1,0),2*Y,'brick')
    # the moon room: two partition walls, plastered both sides
    a0, a1 = DOOR; wall((PX,PY,0),(1,0,0),X-PX,'plaster_night',[(a0-PX,a1-PX,0,2.3)]); wall((X,PY+.12,0),(-1,0,0),X-PX,'plaster_night',[(X-a1,X-a0,0,2.3)]); wall((PX,Y,0),(0,-1,0),Y-PY,'plaster_night'); wall((PX+.12,PY,0),(0,1,0),Y-PY,'plaster_night')
    def ceil(x0,x1,y0,y1): k.sheet('plaster_old',(x1,y0,H),(x0-x1,0,0),(0,y1-y0,0),max(1,int((x1-x0)/2)),max(1,int((y1-y0)/2)))
    sx0,sx1,sy0,sy1 = SKYL; ceil(-X,sx0,-Y,Y); ceil(sx1,X,-Y,Y); ceil(sx0,sx1,-Y,sy0); ceil(sx0,sx1,sy1,Y)
    for o,u in (((sx0,sy0,H),(sx1-sx0,0,0)),((sx1,sy0,H),(0,sy1-sy0,0)),((sx1,sy1,H),(sx0-sx1,0,0)),((sx0,sy1,H),(0,sy0-sy1,0))): k.sheet('plaster_old',np.array(o)+np.array([0,0,.55]),u,(0,0,-.55))
    k.grp = 'vc'
    k.sheet('glass_night',(sx1,sy0,H+.5),(sx0-sx1,0,0),(0,sy1-sy0,0),3,3); [k.box('steel_dark',((sx0+sx1)/2,sy0+(sy1-sy0)*q,H+.46),(sx1-sx0,.05,.06)) for q in (0,.5,1)]; [k.box('steel_dark',(sx0+(sx1-sx0)*q,(sy0+sy1)/2,H+.46),(.05,sy1-sy0,.06)) for q in (0,.33,.66,1)]
    for x0,x1 in ((-5.8,-3.4),(-2.4,0)):
        k.sheet('glass_night',(x0,Y+.10,2.35),(x1-x0,0,0),(0,0,.7),4,2); [k.box('wood_dark',((x0+x1)/2,Y-.01,z),(x1-x0+.16,.18,.08)) for z in (2.35,3.05)]; [k.box('wood_dark',(x0+(x1-x0)*q,Y+.02,2.7),(.06,.12,.7)) for q in (0,.25,.5,.75,1)]
    for y in np.arange(-4.2,4.6,1.4): k.box('wood_beam',(-2.0,y,H-.11),(10.0,.18,.22),b=.02); y < PY and k.box('wood_beam',(5.0,y,H-.11),(4.0,.18,.22),b=.02)
    k.box('wood_beam',(-2,0,H-.33),(.24,10,.24),b=.02); [(k.box('wood_beam',(-2,s*4.8,1.65),(.22,.22,3.1),b=.02),k.col((-2,s*4.8,1.6),(.24,.24,3.2))) for s in (-1,1)]
    k.box('plaster_night',(PX+.06,(PY+Y)/2,H-.01),(.13,Y-PY,.02)); [k.box('wood_dark',(x,PY+.06,1.16),(.12,.20,2.34),b=.01) for x in DOOR]; k.box('wood_dark',(sum(DOOR)/2,PY+.06,2.34),(DOOR[1]-DOOR[0]+.24,.20,.12),b=.01)
    # skirting, dado rail
    for a,b in (((-X,Y-.02),(PX,Y-.02)),((-X,-Y+.02),(3.0,-Y+.02)),((6.0,-Y+.02),(X,-Y+.02)),((-X+.02,-Y),(-X+.02,-1.1)),((-X+.02,.1),(-X+.02,Y)),((X-.02,-Y),(X-.02,PY)),((PX-.02,PY),(PX-.02,Y)),((PX,PY-.02),(DOOR[0]-.06,PY-.02)),((DOOR[1]+.06,PY-.02),(X,PY-.02))):
        c = ((a[0]+b[0])/2,(a[1]+b[1])/2); s = (max(.04,abs(b[0]-a[0])),max(.04,abs(b[1]-a[1]))); k.box('wood_dark',(*c,.08),(*s,.16),b=.008); k.box('wood_dark',(*c,1.16),(*s,.05),b=.008)
    k.col((0,0,-.5),(2*X+2,2*Y+2,1),tag='floor')
    for c,s in (((0,Y+.5,2),(2*X+2,1,5)),((0,-Y-.5,2),(2*X+2,1,5)),((-X-.5,0,2),(1,2*Y,5)),((X+.5,0,2),(1,2*Y,5)),((PX+.06,(PY+Y)/2,1.75),(.14,Y-PY,3.5)),(((PX+DOOR[0])/2,PY+.06,1.75),(DOOR[0]-PX,.14,3.5)),(((X+DOOR[1])/2,PY+.06,1.75),(X-DOOR[1],.14,3.5)),((sum(DOOR)/2,PY+.06,2.9),(1.7,.14,1.2)),((0,0,H+.6),(2*X,2*Y,.2))): k.col(c,s)

def shutter(k):
    y = -Y
    for i in range(27): k.sweep('steel_slat',[(3.05,y+.05,.06+i*.095),(4.5,y+.05,.06+i*.095),(5.95,y+.05,.06+i*.095)],.05,8,caps=False)
    k.box('steel_dark',(4.5,y+.18,2.86),(3.3,.36,.34),b=.02); [k.box('steel_dark',(x,y+.08,1.36),(.12,.16,2.7),b=.01) for x in (3.0,6.0)]; k.box('steel_dark',(4.5,y+.1,.05),(2.9,.08,.09)); label(k,'cerrado',(4.5,y+.40,2.86),1.7,(-1,0,0))
    for i in range(9): k.box('line_accent',(3.15+i*.34,-3.02,.003),(.2,.09,.004),b=.001)
    for s in (3.08,5.92): [k.box('line_accent',(s,-4.75+j*.3,.003),(.09,.18,.004),b=.001) for j in range(6)]

def spools(k, x0, x1, y, z, rnd, d=1):
    x = x0
    while x < x1:
        r = rnd.uniform(.028,.05); h = rnd.uniform(.09,.17); m = rnd.choice(CLOTH); n = rnd.choice((1,1,2)); 
        for q in range(n): k.lathe(m,[(0,.008),(r*.98,.008),(r,h*.5),(r*.82,h-.008),(0,h-.008)],10,(x+r,y,z+q*h),crease=.8); k.lathe('wood_pine',[(0,h-.008),(r*.7,h-.008),(r*.7,h),(0,h)],8,(x+r,y,z+q*h))
        x += r*2+rnd.uniform(.004,.03)

def haberdashery(k):
    """West wall: the shop's own furniture, still full of stock nobody has counted."""
    rnd = random.Random(12)
    with k.at(-X+.02,3.1,0,math.pi/2):                            # tall drawers with brass knobs, spools above
        k.box('wood_dark',(0,-.22,.62),(3.4,.44,1.24),b=.012); k.box('wood_dark',(0,-.22,1.27),(3.5,.50,.05),b=.012); k.col((0,-.22,.65),(3.4,.46,1.3))
        for i in range(10):
            for j in range(6): c = (-1.53+i*.34,-.446,.14+j*.19); k.box('wood_plank',c,(.315,.016,.17),b=.006); k.lathe('brass',[(0,.016),(.012,.012),(.012,0),(.006,-.004),(0,-.004)],10,(c[0],c[1]-.018,c[2]+.03),1); k.box('paper',(c[0],c[1]-.010,c[2]-.035),(.10,.004,.032),b=.001)
        [k.box('wood_dark',(sx*1.72,-.14,2.2),(.04,.28,1.86),b=.008) for sx in (-1,1)]; k.box('wood_dark',(0,-.012,2.2),(3.44,.02,1.86),b=.004); k.col((0,-.14,2.2),(3.4,.3,1.8))
        for z in (1.30,1.66,2.02,2.38,2.74): z > 1.4 and k.box('wood_plank',(0,-.14,z),(3.4,.27,.025),b=.004); spools(k,-1.64,1.6,-.17,z+.014,rnd)
        k.box('wood_dark',(0,-.14,3.12),(3.5,.32,.05),b=.01); label(k,'puri',(0,-.302,3.28),1.5); k.box('wood_dark',(0,-.28,3.28),(1.56,.03,.30),b=.008)
    # curtain to the shop, light leaking under it
    k.box('wood_dark',(-X+.04,-.5,2.36),(.12,1.4,.10),b=.01); [k.box('wood_dark',(-X+.04,y,1.15),(.12,.10,2.32),b=.01) for y in (-1.14,.14)]; k.cyl('brass',(-X+.12,-1.12,2.28),(-X+.12,.12,2.28),.014,10); V,N,U,F = [],[],[],[]
    for j in range(9):
        for i in range(41): y = -1.1+i*.03; z = 2.27-j*.277; a = i*1.05; V.append((-X+.12+math.sin(a)*(.022+.03*j/8),y,z)); N.append((1,-math.cos(a)*.8,0)); U.append((y,z))
    for j in range(8):
        for i in range(40): a = j*41+i; F.append((a,a+41,a+42,a+1))
    k.emit('fabric_accent',V,[np.array(n)/np.linalg.norm(n) for n in N],U,F); k.box('emis_warm',(-X+.02,-.5,.02),(.02,1.1,.02)); k.sheet('fabric_accent',(-X+.01,.1,0),(0,-1.2,0),(0,0,2.3))
    # tailor's dummy wearing the chain of office of nobody in particular
    with k.at(-6.35,-1.75,0,.8):
        k.lathe('canvas_dummy',[(0,.82),(.10,.82),(.165,.95),(.13,1.12),(.18,1.32),(.17,1.42),(.07,1.50),(.055,1.58),(0,1.58)],24,crease=1.4); k.lathe('wood_dark',[(0,1.58),(.05,1.58),(.03,1.64),(0,1.66)],14); k.cyl('wood_dark',(0,0,.1),(0,0,.84),.024,12); [k.beam('wood_dark',(0,0,.14),(math.cos(a)*.26,math.sin(a)*.26,.02),.03,.03) for a in (0,2.1,4.2)]; k.sweep('tape',smooth([(-.10,-.06,1.47),(-.12,-.15,1.3),(-.07,-.17,1.0)],5),.007,6); k.col((0,0,.8),(.34,.34,1.6))
    with k.at(-6.55,-3.4,0,math.pi/2):                            # bolts of cloth
        [k.box('wood_pine',(sx*.75,-.2,.9),(.05,.4,1.8)) for sx in (-1,1)]; [k.box('wood_pine',(0,-.2,z),(1.5,.42,.03)) for z in (.12,.62,1.12,1.62)]; k.col((0,-.2,.9),(1.55,.44,1.8))
        for z in (.12,.62,1.12):
            for i in range(7): m = CLOTH[(i*5+int(z*9))%9]; m = 'fabric_accent' if m in ('brass','duck') else m; k.cyl(m,(-.62+i*.2,-.38,z+.10),(-.62+i*.2,-.02,z+.10),.082,16); i < 6 and rnd.random() < .7 and k.cyl(CLOTH[(i*7+3)%8],(-.52+i*.2,-.38,z+.255),(-.52+i*.2,-.02,z+.255),.07,16)
        spools(k,-.7,.66,-.2,1.635,rnd)

def corner(k):
    """Where the organisation plans things: sofa, table, kettle, and a board with far too much string."""
    with k.at(-.2,.55,0,0):                                       # rug
        k.sheet('rug',(-1.7,-1.14,.006),(3.4,0,0),(0,2.28,0),6,4); [k.box('rug_edge',(0,s*1.2,.006),(3.4,.10,.012),b=.003) for s in (-1,1)]
    with k.at(6.55,-2.0,0,-math.pi/2):                            # sofa against the east wall, facing in
        k.box('leather',(0,-.42,.27),(1.9,.86,.28),b=.05); k.box('leather',(0,-.10,.66),(1.9,.24,.62),b=.08); [k.box('leather',(s*.93,-.42,.46),(.22,.88,.42),b=.08) for s in (-1,1)]; [k.box('leather',(s*.41,-.50,.46),(.80,.70,.16),b=.06) for s in (-1,1)]; [k.cyl('wood_dark',(sx*.8,sy,0),(sx*.8,sy,.14),.03,10) for sx in (-1,1) for sy in (-.12,-.76)]; k.box('jersey',(.45,-.42,.62),(.40,.14,.36),R=rotx(.4)@rotz(.2),b=.06); k.col((0,-.42,.3),(2.1,.88,.6)); k.col((0,-.1,.6),(2.1,.26,.9))
    k.box('wood_ply',(X-.03,-2.0,2.02),(.04,2.2,1.05),b=.004); [k.box('wood_dark',(X-.04,-2.0,z),(.05,2.28,.05),b=.006) for z in (1.48,2.56)]
    rnd = random.Random(3); P = []
    for i in range(13): y, z = -2.95+(i%5)*.47+rnd.uniform(-.08,.08), 1.68+(i//5)*.33+rnd.uniform(-.04,.04); w = rnd.uniform(.15,.24); P.append((X-.075,y,z+.08)); k.box(('paper','paper','cardboard','duck')[i%4],(X-.056,y,z),(.004,w,w*rnd.uniform(.7,1.2)),R=rotx(rnd.uniform(-.12,.12)),b=.001); k.lathe('paint_accent',[(0,-.008),(.008,0),(0,.008)],8,P[-1])
    [k.sweep('fabric_accent',[P[a],P[b]],.0028,5) for a,b in ((0,6),(6,3),(3,12),(12,8),(8,1),(1,5),(5,11),(11,7),(7,4),(2,9),(9,10))]; label(k,'ord47',(X-.052,-3.45,1.85),.42,(0,1,0))
    with k.at(6.6,.1-.35,0,-math.pi/2):                           # sideboard with the kettle
        k.box('wood_dark',(0,-.22,.42),(.7,.46,.82),b=.012); [k.box('wood_plank',(s*.17,-.458,.42),(.31,.014,.68),b=.006) for s in (-1,1)]; k.lathe('steel_alu',[(0,.83),(.09,.83),(.094,.86),(.08,.95),(.05,1.0),(0,1.02)],24,(-.12,-.22,0)); k.lathe('paint_accent',[(0,.835),(.032,.835),(.036,.92),(.031,.92),(.028,.845),(0,.845)],18,(.14,-.3,0)); k.lathe('glaze',[(0,.835),(.032,.835),(.036,.92),(.031,.92),(.028,.845),(0,.845)],18,(.25,-.2,0)); k.col((0,-.22,.42),(.7,.46,.84))
    # radiator, pipes, extinguisher, a bulb-lit mirror nobody uses
    for i in range(12): k.box('paint_white',(1.15+i*.09,Y-.12,.55),(.075,.14,.72),b=.03)
    k.col((1.65,Y-.12,.5),(1.15,.2,1.0)); k.sweep('copper',smooth([(2.35,Y-.10,.25),(2.62,Y-.08,.3),(2.7,Y-.08,.6),(2.7,Y-.08,3.4)],6),.018,8); k.sweep('copper',[(x,-Y+.08,3.12) for x in np.linspace(-6.9,2.8,9)],.022,8)
    with k.at(2.55,-Y+.14,0,0): k.push((0,0,0),rz=math.pi); k.push((0,.28,0)); k.pop(); k.pop()
    with k.at(-1.0,-Y+.0,0,0): extinguisher(k)
    label(k,'nolight',(-3.0,-Y+.01,2.42),2.3,(-1,0,0))
    rnd = random.Random(8)
    for x,y,z,w in ((2.4,-4.55,0,.6),(2.45,-4.5,.42,.5),(1.75,-4.6,0,.55)): carton(k,x,y,z,w,.45,.42,rnd.uniform(-.1,.1),rnd)
    k.col((2.1,-4.55,.42),(1.25,.55,.84))
    # moon room dressing: star chart, velvet, a globe
    k.sheet('fabric_night',(6.98,4.9,.2),(0,-3.2,0),(0,0,2.9),12,4); [k.lathe('emis_star',[(0,-.012),(.012,0),(0,.012)],6,(6.955,1.9+rnd.random()*2.9,.6+rnd.random()*2.4)) for _ in range(46)]
    k.sweep('brass',[(6.92,3.4+math.cos(a)*.62,1.9+math.sin(a)*.62) for a in np.linspace(0,2*math.pi,40,endpoint=False)],.010,8,closed=True); k.sweep('brass',[(6.92,3.4+math.cos(a)*.62,1.9+math.sin(a)*.25) for a in np.linspace(0,2*math.pi,40,endpoint=False)],.007,8,closed=True)
    [k.lathe('brass',[(0,-.05),(.035,-.035),(.05,0),(.035,.035),(0,.05)],14,(6.9,3.4+math.cos(a)*.62,1.9+math.sin(a)*.62)) for a in (.4,1.9,3.3,5.0)]

def pendant(k, x, y, z=2.45, r=.24):
    k.cyl('steel_black',(x,y,z+.24),(x,y,H-.2),.006,5); k.lathe('paint_door',[(0,.25),(.035,.25),(.05,.18),(r*.6,.10),(r,0),(r-.008,-.004),(r*.55,.085),(0,.12)],28,(x,y,z)); k.lathe('emis_warm',[(0,-.02),(.03,0),(.035,.04),(.015,.09),(0,.1)],14,(x,y,z))
LAMPS = [(-4.6,3.0,2.45),(-.6,3.1,2.45),(-4.4,-3.2,2.45),(-.2,-3.2,2.45),(-.2,.5,2.3),(4.6,-2.6,2.5)]
def lights(k): [pendant(k,*p) for p in LAMPS]; k.sweep('rubber',smooth([(-6.9,1.0,3.2),(-4.6,1.4,3.3),(-2,1.2,3.0),(-.2,.5,3.25)],8),.007,5); k.sweep('rubber',smooth([(-.2,.5,3.25),(2.0,0,3.05),(4.6,-2.6,3.3)],8),.007,5)

def build():
    k = Kit(); k.seg = .8
    for f in (shell, shutter, haberdashery, corner, lights): f(k); assert not k.stack, f.__name__
    return k
SUN = dict(type='SUN', dir=(.10,.16,-.98), energy=2.6, color=(.50,.62,1.0), live=True)      # the moon, straight down the skylight
LIVE = [SUN, dict(type='SPOT', pos=(-2.0,-.6,3.05), aim=(-3.6,3.6,.8), energy=520, color=(1,.78,.52), size=.85, blend=.8, live=True), dict(type='SPOT', pos=(-1.6,.4,3.05), aim=(-3.4,-3.8,.8), energy=460, color=(1,.80,.55), size=.85, blend=.8, live=True)]
BAKED = [dict(type='POINT', pos=(x,y,z-.10), energy=62 if (x,y) != (-.2,.5) else 44, color=(1,.70,.42), size=.06) for x,y,z in LAMPS] + [dict(type='AREA', pos=(x,Y-.05,2.7), aim=(x,0,1.2), energy=26, color=(.45,.60,1), size=(2.3,.65)) for x in (-4.6,-1.2)] \
  + [dict(type='AREA', pos=(5.0,3.2,H+.4), aim=(5,3.2,0), energy=95, color=(.45,.52,1), size=(1.7,1.7)), dict(type='POINT', pos=(3.6,1.4,2.2), energy=9, color=(.55,.42,1), size=.2), dict(type='POINT', pos=(-6.75,-.5,.15), energy=2.4, color=(1,.7,.4), size=.1), dict(type='AREA', pos=(-.5,-.3,3.3), aim=(-.5,-.3,0), energy=34, color=(1,.86,.70), size=(6,4))]
PROBE = ((-1.0,-.4,1.6),(-1,5,1.6)); VIEWS = dict(a=((1.8,-3.6,1.65),(-4.5,3.6,1.3),70), b=((-5.6,2.2,1.7),(4.5,-4,1.3),70), c=((-1.5,-1.5,1.6),(5.0,3.4,1.4),66), d=((2.4,3.6,1.7),(-7,-1,1.3),70))
ALB = dict(wood_floor=(.17,.10,.055), wood_beam=(.10,.06,.035), panel_wood=(.05,.085,.075), plaster_old=(.46,.42,.35), plaster_night=(.045,.05,.11), fabric_night=(.02,.022,.06), rug=(.22,.045,.035), rug_edge=(.42,.30,.12), copper=(.55,.25,.12), glaze=(.045,.16,.2), duck=(.7,.42,.04), paper=(.7,.68,.62), leather=(.17,.075,.03), brass=(.55,.36,.14), paint_navy=(.03,.06,.14), jersey=(.3,.03,.012), canvas_dummy=(.5,.39,.25), decal2=(.4,.4,.4), line_accent=(.5,.08,.03), glass_night=(.02,.03,.06))
