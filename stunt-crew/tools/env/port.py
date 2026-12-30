"""STUNT CREW — Pier 9, a container terminal by the sea at the end of the day. Same conventions as warehouse.py.
Yard: x -84..84, y -46 (quay edge) .. 46. A boat slip cuts the quay at x 20..30, y -46..-4: the long way round is north of it."""
import math, random, os
import numpy as np
from kit import Kit, rotz, rotx, roty, norm, smooth
from warehouse import truss, tripod, lamp_stand, sandbag, director_chair, decal, flight_case
from gear import label
GROUND = 'quay'; BOUNDS = (-84, -46, 168, 92)       # x0, y0, width, depth of the ambient grid
SLIP = (20.0, 30.0, -4.0); LANE = -25.0             # x0, x1, north end; y of the jump run
C40, C20, CW, CH = 12.19, 6.06, 2.44, 2.59
COL = ['cont_rust','cont_navy','cont_bone','cont_char','cont_red','cont_grey']

def container(k, x, y, z, L, rz, mat, rnd, near=True):
    """Corrugated box with posts, rails, castings and doors. x,y is the centre."""
    with k.at(x, y, z, rz):
        hx, hy = L/2, CW/2; k.grp = 'lm'; p = .28
        k.corr(mat, (-hx+.1,-hy+.045,.16), (L-.2,0,0), (0,0,CH-.28), p, .036); k.corr(mat, (hx-.1,hy-.045,.16), (-L+.2,0,0), (0,0,CH-.28), p, .036)
        k.corr(mat, (-hx+.04,hy-.1,.16), (0,-CW+.2,0), (0,0,CH-.28), p, .036); k.sheet(mat, (hx-.05,-hy+.1,.16), (0,CW-.2,0), (0,0,CH-.28)); k.sheet(mat, (-hx,-hy,CH-.03), (L,0,0), (0,CW,0)); k.grp = 'vc'
        for sx in (-1,1):
            for sy in (-1,1):
                k.box(mat, (sx*(hx-.05),sy*(hy-.05),CH/2), (.1,.1,CH-.02), b=.01, seg=2.6)
                if near: [k.box('steel_dark', (sx*(hx-.08),sy*(hy-.075),zz), (.18,.165,.118), b=.012) for zz in (.06,CH-.06)]
            for zz in (.08,CH-.07): k.box(mat, (sx*(hx-.045),0,zz), (.09,CW-.1,.13), b=.01, seg=2.6)
        for sy in (-1,1):
            for zz in (.08,CH-.07): k.box(mat, (0,sy*(hy-.045),zz), (L-.1,.09,.13), b=.01, seg=3)
        if near:
            for yy in (-.88,-.38,.38,.88): k.cyl('steel_galv', (hx-.01,yy,.12), (hx-.01,yy,CH-.12), .018, 8, seg=2.6); k.box('steel_galv', (hx+.01,yy+.09,1.05), (.02,.22,.03), b=.004)
            k.box('rubber', (hx-.045,0,CH/2), (.012,.02,CH-.32), b=.002, seg=2.6)
        r = rnd.random()
        if L > 8 and r < .62:
            n, m = ('nord',('cont_bone',)) if mat == 'cont_bone' else (rnd.choice(('tern','halv')),())
            for s in (-1,1): label(k, n, (-L*.18*s,s*(hy+.0),CH*.58), 5.2, (-s,0,0), off=.004)
    k.col((x,y,z+CH/2), (L,CW,CH), R=rotz(rz), tag='metal')

def stack(k, x, y, n, L=C40, rz=0, seed=0):
    rnd = random.Random(seed*977+int(x*7+y*13))
    for i in range(n): container(k, x+rnd.uniform(-.05,.05), y+rnd.uniform(-.04,.04), i*CH, L, rz+(math.pi if rnd.random() < .5 else 0), rnd.choices(COL,(3,3,2.2,2.6,1.0,2.4))[0], rnd, i < 3)

def ground(k):
    x0, x1, yn = SLIP; k.grp = 'lm'
    k.sheet('quay', (-84,-46,0), (84+x0,0,0), (0,46+yn,0), uv=(0,0,1,1)); k.sheet('quay', (x1,-46,0), (84-x1,0,0), (0,46+yn,0), uv=(0,0,1,1)); k.sheet('quay', (-84,yn,0), (168,0,0), (0,46-yn,0), uv=(0,0,1,1))
    # quay walls down to the water, coping stones, slip walls
    def wall(o, u): k.sheet('concrete', (o[0],o[1],-3.2), (u[0],u[1],0), (0,0,3.2))
    wall((-84,-46),(84+x0,0)); wall((x1,-46),(84-x1,0)); wall((x0,-46),(0,46+yn)); wall((x1,yn),(0,-46-yn)); wall((x0,yn),(x1-x0,0)); k.grp = 'vc'
    for a, b in ((-84,x0),(x1,84)):
        for i in range(int((b-a)/4)): k.box('concrete', (a+2+i*4,-45.72,.05), (3.97,.56,.14), b=.03, seg=2)
        for i in range(int((b-a)/8)):
            k.box('rubber', (a+4+i*8,-46.2,-.9), (.9,.36,1.6), b=.06); bx = a+6+i*8; k.lathe('steel_dark', [(0,.0),(.24,0),(.2,.08),(.17,.34),(.27,.42),(.28,.52),(.2,.58),(0,.6)], 16, (bx,-45.0,.0)); k.col((bx,-45,.3),(.45,.45,.6))
    for x, s in ((x0,-1),(x1,1)):
        for i in range(10):
            y = -44+i*4.1
            if abs(y-LANE) < 4.6: continue
            k.box('concrete', (x+s*.2,y,.05), (.4,4.05,.14), b=.03, seg=2)
    for i in range(3): k.box('line_accent', (x0-.35,LANE-3+i*3,.004), (.5,1.6,.004), b=.001)
    # colliders: thick slabs with the slip left open, a shallow floor under the water, the perimeter
    k.col(((-84+x0)/2,-25,-1.6),(84+x0,42,3.2),tag='floor'); k.col(((84+x1)/2,-25,-1.6),(84-x1,42,3.2),tag='floor'); k.col((0,21,-1.6),(168,50,3.2),tag='floor')
    k.col((0,-60,-5),(200,40,1)); k.col((25,-25,-5),(12,44,1))
    for c, s in (((0,-46.4,1),(168,.5,6)),((0,46.3,4),(168,.5,10)),((-84.3,0,4),(.5,92,10)),((84.3,0,4),(.5,92,10))): k.col(c, s, tag='edge')
    # painted lanes
    def line(m, x, y, w, h): k.sheet(m, (x-w/2,y-h/2,.004), (w,0,0), (0,h,0), max(1,int(w/3)), max(1,int(h/3)))
    for i in range(19): line('line_white',-62+i*6.6,30,2.6,.14)
    for y in (LANE-3.4,LANE+3.4): line('line_accent',-14,y,62,.14)
    for i in range(6): line('line_white',-40+i*8,LANE,2.2,.16)
    for i in range(7): line('line_white',-14+(i-3)*.0-.0,LANE,0.01,0.01) if False else None
    for i in range(6): line('line_accent',55+i*1.6,LANE,.7,7)                  # stopping box
    for x in (52.6,65.4): line('line_white',x,LANE,.16,8.4)
    for y in (LANE-4.2,LANE+4.2): line('line_white',59,y,12.96,.16)
    for y in (-36,-41): line('steel_rail',-32,y,104,.09); line('steel_rail',57,y,54,.09)

def ramp(k):
    """Steel kicker, 9 m run to 1.65 m, lip a metre short of the slip."""
    L, H, W, X = 9.0, 1.65, 4.6, SLIP[0]-1.0-9.0; n = 18; pr = [(X+L*i/n, H*(i/n)**1.45) for i in range(n+1)]
    for i in range(n):
        a, b = pr[i], pr[i+1]; an = math.atan2(b[1]-a[1], b[0]-a[0]); d = math.hypot(b[0]-a[0], b[1]-a[1]); c = ((a[0]+b[0])/2, LANE, (a[1]+b[1])/2+.02)
        k.box('ramp_deck', c, (d+.004,W,.04), R=roty(-an), b=.003); k.col((c[0]+math.sin(an)*.12,LANE,c[2]-math.cos(an)*.12+.02), (d+.05,W,.24), R=roty(-an), tag='ramp')
        for s in (-1,1): k.box('paint_accent', (c[0],LANE+s*(W/2+.01),c[2]-.06), (d+.01,.06,.17), R=roty(-an), b=.004)
        if i % 3 == 2: [k.box('steel_dark', (b[0]-.05,LANE+s*(W/2-.08),b[1]/2), (.09,.09,max(.05,b[1]-.04))) for s in (-1,0,1)]
    k.box('steel_dark', (X+L-.03,LANE,H-.13), (.06,W,.22)); decal(k,'chevrons',(X+L+.005,LANE,1.0),4.0,(0,1,0)); k.box('steel_black',(X+L-.03,LANE,1.0),(.03,W,.8)); k.col((X+L-.1,LANE,H/2-.1),(.2,W,H-.3))

def crane(k, x):
    """Ship-to-shore gantry crane."""
    m = 'cont_red'; H = 30
    for sx in (-8,8):
        for y in (-41,-30-6): 
            k.box(m, (x+sx,y,H/2+.7), (1.0,1.2,H), b=.05, seg=3); k.box('steel_dark', (x+sx,y,.55), (3.0,.9,1.0), b=.06); k.col((x+sx,y,3),(2.2,1.2,6)); [k.cyl('steel_galv',(x+sx-1.0+i*.65,y-.3,.3),(x+sx-1.0+i*.65,y+.3,.3),.3,14) for i in range(4)]
        k.box(m, (x+sx,-38.5,9), (.9,6,1.1), b=.05); k.box(m, (x+sx,-38.5,H), (1,7,1.4), b=.05); k.beam(m,(x+sx,-41,9.4),(x+sx,-36,H-.8),.4,.4,seg=3)
    for y in (-41,-36): k.box(m,(x,y,9),(17,.9,1.1),b=.05,seg=3); k.box(m,(x,y,H),(17,1,1.4),b=.05,seg=3)
    for s in (-2.6,2.6):
        k.box(m,(x+s,-52,H+1.2),(.7,62,1.5),b=.05,seg=4); k.beam('steel_dark',(x+s,-38.5,H+12),(x+s,-76,H+2),.22,.22,seg=5); k.beam('steel_dark',(x+s,-38.5,H+12),(x+s,-56,H+2),.22,.22,seg=5); k.beam(m,(x+s,-41,H+.6),(x+s*.4,-38.5,H+12.4),.5,.5,seg=4); k.beam(m,(x+s,-36,H+.6),(x+s*.4,-38.5,H+12.4),.5,.5,seg=4)
    for i in range(12): k.box('steel_dark',(x,-24-i*5,H+1.2),(5.2,.2,.3))
    k.box('cont_bone',(x,-27,H+3.3),(5,7,3.2),b=.05); k.box('cont_bone',(x+1.6,-48,H-1.2),(2,2.4,2.2),b=.05); k.box('glass_dark',(x+1.6,-49.22,H-1.3),(1.7,.04,1.4)); [k.cyl('steel_black',(x+sx,-54,H),(x+sx*.8,-54,15),.035,6,seg=8) for sx in (-1.6,1.6)]; k.box('paint_accent',(x,-54,14.8),(6.1,2.3,.5),b=.04)

def shed(k):
    """Terminal building on the north side: brick below, cladding above, lit windows."""
    x0, x1, y, H = -34, 10, 38, 9.5; k.grp = 'lm'
    k.sheet('brick',(x0,y,0),(x1-x0,0,0),(0,0,3.0),4,1); k.corr('cladding',(x0,y,3.0),(x1-x0,0,0),(0,0,H-3.0),.3,.04); k.sheet('brick',(x0,46,0),(0,-8,0),(0,0,H)); k.sheet('brick',(x1,y,0),(0,8,0),(0,0,H)); k.grp = 'vc'
    k.box('steel_dark',((x0+x1)/2,y-.05,H+.1),(x1-x0+.4,.4,.36),b=.03,seg=3); k.box('steel_dark',((x0+x1)/2,y-.08,3.02),(x1-x0,.14,.12),b=.02,seg=3)
    for i in range(4):
        x = x0+5+i*10.5; k.box('steel_dark',(x,y-.06,2.15),(4.9,.16,4.3),b=.02); n = 26
        for j in range(n): k.box('steel_slat',(x,y-.17,.1+j*.158),(4.5,.04,.15),b=.012)
        k.box('emis_warm',(x,y-.5,4.75),(.5,.14,.08)); k.box('steel_black',(x,y-.32,4.84),(.6,.6,.05)); label(k,'pier',(x+5.2,y-.06,4.6),2.2,(1,0,0)) if i % 2 == 0 else None
        for q in (0,1): k.box('glass_win_warm' if (i+q)%3 else 'glass_dark',(x-1.4+q*2.8,y-.03,6.6),(2.0,.05,1.1),b=.01); k.box('steel_black',(x-1.4+q*2.8,y-.05,6.6),(.05,.05,1.1))
    k.col(((x0+x1)/2,42,H/2),(x1-x0,8,H))

def mast(k, x, y, a):
    k.sweep('steel_galv',[(x,y,0),(x,y,6),(x,y,12),(x,y,18)],[.2,.17,.14,.1],12); k.box('concrete',(x,y,.35),(.9,.9,.7),b=.05); k.col((x,y,3),(.7,.7,6)); k.box('steel_dark',(x,y,18),(2.6,.16,.16),R=rotz(a))
    with k.at(x,y,17.7,a): [k.box('steel_black',(-1.05+i*.7,-.12,-.1),(.52,.16,.42),R=rotx(.7),b=.02) or k.box('emis_soft',(-1.05+i*.7,-.19,-.16),(.44,.02,.34),R=rotx(.7),b=.004) for i in range(4)]

def yard(k):
    H = {}                                              # stack layout; heights vary so the skyline is not a wall
    for i, x in enumerate((-54,-41.4,-28.8)):
        for j, y in enumerate((3.2,6.0,8.8,11.6,16.4,19.2)): stack(k,x,y,[3,2,4,3,2,3,2,1,4,3,2,2,2,3,3,2,3,1][(i*6+j)%18],seed=1)
    for i, x in enumerate((6.4,19,31.6,44.2)):
        for j, y in enumerate((11.4,14.2,17.0,19.8)): stack(k,x,y,[2,3,3,2,3,4,2,3,1,2,3,3,2,3,2,2][(i*4+j)%16],seed=2)
    for i, x in enumerate((-37,-24.4,-11.8)): stack(k,x,-17.4,(2,3,2)[i],seed=3)
    stack(k,-22.6,-14.7,1,C20,seed=4)
    for i in range(6): stack(k,-77+i*12.7-(0 if i < 3 else 0),43.4,(3,2,4)[i%3],seed=5) if i < 3 else None
    for i in range(5): stack(k,18+i*12.8,43.2,(2,4,3,3,2)[i],seed=6)
    for i in range(5): stack(k,-81.6,-36+i*13.2,(2,3,2,4,3)[i],rz=math.pi/2,seed=7)
    for i in range(6): stack(k,81.6,-38+i*13.0,(3,2,3,2,4,2)[i],rz=math.pi/2,seed=8)
    crane(k,-52); crane(k,57+3); shed(k); ramp(k)
    for x, y, a in ((-66,36,0),(-3,34.5,0),(54,34,0),(-66,-31,math.pi),(36,3,math.pi/2),(74,-14,-1.2)): mast(k,x,y,a)
    # concrete barriers: around the slip and closing off the wrong turnings
    def barrier(x, y, r):
        with k.at(x,y,0,r):
            k.push((-1.5,0,0),R=np.array([[0,0,1.0],[1,0,0],[0,1,0]])); k.prism('concrete',[(-.3,0),(.3,0),(.3,.08),(.16,.32),(.1,.85),(-.1,.85),(-.16,.32),(-.3,.08)],3.0); k.pop(); k.col((0,0,.42),(3,.45,.85),tag='hard')
    for i in range(4): barrier(20.6+i*2.95,-3.0,0)
    for s in (-1,1):
        for i in range(3): barrier(19.2,LANE+s*(5.2+i*3.1),math.pi/2)
        for i in range(4): barrier(31.0,LANE+s*(6.0+i*3.1),math.pi/2)
    # pallets, unit base for the crew by the stopping box and by the start
    for x, y, n in ((40,-6,4),(41.6,-6.2,2),(-70,10,5),(-3,3,3),(66,-6,3)):
        for i in range(n):
            with k.at(x,y,i*.145,.04*i): [k.box('wood_pine',(0,-.5+j*.25,.12),(1.2,.1,.022),b=.003) for j in range(5)]; [k.box('wood_pine',(-.55+j*.55,0,.05),(.1,1.0,.09),b=.003) for j in range(3)]
        k.col((x,y,n*.0725),(1.25,1.1,n*.145))
    director_chair(k,-71.0,24.4,math.radians(150),'director'); director_chair(k,-70.0,23.9,math.radians(170),'crew'); lamp_stand(k,-73.4,26,2.4,(-66,30,1),.18)
    with k.at(-73.5,23.2,0,.3): flight_case(k,1.15,.62,.72)
    lamp_stand(k,66.8,-19.4,2.6,(58,-25,1),.18); lamp_stand(k,49.6,-19.2,2.4,(58,-25,1),.18)
    with k.at(68,-20.6,0,1.1): flight_case(k,1.15,.62,.9)

def beyond(k):
    """The sea wall across the water: only ever a silhouette in haze."""
    rnd = random.Random(12)
    for i in range(46):
        x = -330+i*14.5+rnd.uniform(-4,4); h = rnd.uniform(6,22)*(1.7 if rnd.random() < .16 else 1); k.box('far', (x,-300-rnd.uniform(0,50),h/2-3), (rnd.uniform(8,22),12,h), b=.1, seg=400)
    for x in (-210,-150,120,190): k.box('far',(x,-290,24),(3,3,54),b=.1,seg=400); k.box('far',(x+10,-290,50),(58,3,3),b=.1,seg=400); k.box('far',(x+14,-290,24),(3,3,54),b=.1,seg=400)

def build():
    k = Kit(); k.seg = 1.6
    for f in (ground, yard, beyond): f(k); assert not k.stack, f.__name__
    return k

def D(az, el): return (-math.cos(el)*math.cos(az), -math.cos(el)*math.sin(az), -math.sin(el))
SUN = dict(type='SUN', dir=D(math.radians(218),math.radians(24)), energy=6.2, color=(1,.80,.58), live=True)
LIVE = [SUN]
BAKED = [dict(type='SPOT', pos=(x,37,4.6), aim=(x,34,0), energy=900, color=(1,.72,.42), size=2.2, blend=.9) for x in (-29,-18.5,-8,2.5)]
SKY = ((.95,.62,.42), (.36,.44,.60), (.17,.27,.46), 1.15)      # horizon towards the sun, horizon, zenith, strength
PROBE = ((40,-26,3.0), (40,30,3.0)); VIEWS = dict(start=((-76,24,2.2),(-40,30,2.4),60), jump=((2,-34,2.4),(30,-22,2),62), wide=((-20,-60,24),(10,10,0),60), land=((68,-32,2.4),(26,-24,3),60))
ALB = dict(quay=(.115,.112,.108), cont_rust=(.24,.075,.035), cont_navy=(.035,.06,.095), cont_bone=(.46,.43,.37), cont_char=(.05,.053,.057), cont_red=(.42,.06,.03), cont_grey=(.17,.19,.2), line_white=(.5,.49,.45), line_accent=(.55,.09,.03), steel_rail=(.2,.19,.18), decal2=(.4,.4,.4), far=(.12,.13,.16))
