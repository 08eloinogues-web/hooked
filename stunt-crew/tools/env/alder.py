"""BAJO MANO — Calle Aliso, a street at night, the other side of the river. Same conventions as warehouse.py.
The yard x -16..22, y -17..-2 is kept clear and level, so any job laid out for the warehouse floor works here too."""
import math, random
import numpy as np
from kit import Kit, rotz, rotx, roty, smooth
from warehouse import sandbag, covered_car
from gear import label
GROUND = 'set_asphalt'; BOUNDS = (-28, -20, 56, 28); Y = 6.6; CURB = 4.4

def facade(k, x0, w, h, face, floors, shop=None, y=Y, seed=0, trim='set_trim'):
    """One building front facing -y with real openings: window rows above, a shop front or door below."""
    rnd = random.Random(seed); op = []; n = max(2, int(w/2.3)); gap = w/n; z0 = 3.7 if shop else 1.1; fh = (h-1.1-z0+.6)/floors
    for f in range(floors):
        for i in range(n): cx = gap*(i+.5); op.append((cx-.55, cx+.55, z0+f*fh, z0+f*fh+min(1.65,fh-.75), 'win'))
    if shop == 'door': op.append((w*.5-.6,w*.5+.6,.15,2.55,'door')); op += [(w*.5+s*(w*.5)*.55-.7,w*.5+s*(w*.5)*.55+.7,1.0,2.6,'win') for s in (-1,1)]
    elif shop: op.append((w*.10,w*.64,.55,2.75,'shop')); op.append((w*.72,w*.72+1.1,.15,2.6,'door'))
    k.push((x0,y,0)); k.grp = 'lm'; xs = sorted({0,w} | {v for o in op for v in o[:2]}); zs = sorted({.0,h} | {v for o in op for v in o[2:4]})
    for i in range(len(xs)-1):
        for j in range(len(zs)-1):
            mx, mz = (xs[i]+xs[i+1])/2, (zs[j]+zs[j+1])/2
            if any(o[0] < mx < o[1] and o[2] < mz < o[3] for o in op): continue
            k.sheet(face, (xs[i],0,zs[j]), (xs[i+1]-xs[i],0,0), (0,0,zs[j+1]-zs[j]), uv=(xs[i]+x0,zs[j],xs[i+1]+x0,zs[j+1]))
    k.grp = 'vc'
    for a, b, c, d, kind in op:
        m = trim; mx = (a+b)/2; [k.box(m, (x,.09,(c+d)/2), (.06,.24,d-c), b=.004) for x in (a+.03,b-.03)]; k.box(m, (mx,.09,d-.03), (b-a,.24,.06), b=.004)
        if kind != 'door': k.box('concrete', (mx,-.05,c-.05), (b-a+.24,.26,.1), b=.012)
        if kind != 'shop': k.box('concrete', (mx,-.02,d+.1), (b-a+.2,.1,.2), b=.012)
        if kind == 'win':
            lit = rnd.random(); g = 'glass_win_warm' if lit < .42 else 'glass_dark'; k.sheet(g, (a,.17,c), (b-a,0,0), (0,0,d-c)); k.box(m, (mx,.14,(c+d)/2), (b-a,.05,.05), b=.004); k.box(m, (mx,.14,(c+d)/2), (.04,.05,d-c), b=.004)
            if lit < .42 and rnd.random() < .6: k.box('fabric_white', (mx,.155,d-.18-(d-c)*.12), (b-a-.1,.01,(d-c)*.38), b=.002)
        if kind == 'shop':
            k.sheet('glass_win_warm', (a,.9,c), (b-a,0,0), (0,0,d-c)); k.box('wood_plank', (mx,.5,c-.02), (b-a,.8,.05)); [k.box(m, (a+(b-a)*q,.08,(c+d)/2), (.06,.1,d-c), b=.004) for q in (.33,.66)]; k.box('set_trim', (mx,.02,c/2), (b-a,.1,c), b=.01)
            for q in range(5): u = a+(b-a)*(.1+.2*q); k.box(rnd.choice(('cardboard','paint_navy','fabric_accent','paint_grey')), (u,.62,c+.18+.08*(q%2)), (.3,.3,.32+.16*(q%2)), b=.01)
        if kind == 'door':
            k.box('paint_door', (mx,.14,(c+d)/2), (b-a-.08,.06,d-c-.04), b=.01); [k.box('paint_door', (mx,.105,z), (b-a-.42,.03,hh), b=.012) for z,hh in ((c+.6,.8),(c+1.65,.8))]; k.box('concrete', (mx,-.2,.09), (b-a+.4,.5,.18), b=.02); k.cyl('steel_galv', (b-.18,.1,c+1.05), (b-.18,.03,c+1.05), .014, 8)
    for z, o, t in ((h-.10,.34,.2),(h-.32,.2,.16),(h+.12,.24,.26)): k.box(trim if z < h else 'concrete', (w/2,-o/2+.1,z), (w,o+.1,t), b=.02, seg=3)
    [k.box(trim, (gap*(i+.5)-gap/2+.12,-.14,h-.5), (.12,.26,.3), b=.02) for i in range(1,n)]
    if shop: k.box(trim, (w/2,-.1,3.2), (w-.1,.24,.5), b=.02); k.box(trim, (w/2,-.16,3.5), (w,.36,.08), b=.01)
    k.pop()

def lamp_post(k, x, y, a):
    k.lathe('steel_black', [(0,0),(.2,0),(.2,.12),(.13,.2),(.12,.7),(.085,.8),(.07,1.2)], 16, (x,y,0)); k.cyl('steel_black', (x,y,1.1), (x,y,4.6), .055, 12, seg=1.2)
    with k.at(x,y,4.5,a): k.sweep('steel_black', smooth([(0,0,0),(0,.0,.45),(0,-.35,.72),(0,-.95,.62)],6), .035, 10); k.lathe('steel_black', [(.03,.16),(.08,.13),(.24,-.02),(.26,-.05),(.23,-.05),(.05,.07)], 22, (0,-.95,.5)); k.lathe('emis_warm', [(0,-.12),(.09,-.08),(.12,0),(.10,.05),(0,.06)], 16, (0,-.95,.42))
    k.col((x,y,1.5),(.26,.26,3.0),tag='metal')
LAMPS = [(-20,CURB+.35,0),(-6.6,CURB+.35,0),(7.6,CURB+.35,0),(20.5,CURB+.35,0),(-21,-17.6,math.pi),(-5,-18.3,math.pi),(12,-18.3,math.pi)]

def street(k):
    k.grp = 'lm'; k.sheet('set_asphalt', (-28,-20,0), (56,0,0), (0,28,0), uv=(0,0,1,1)); k.sheet('concrete', (-28,CURB,.16), (56,0,0), (0,Y-CURB+1.2,0), 7, 1); k.grp = 'vc'
    for i in range(37): k.box('concrete', (-27.25+i*1.5,CURB+.0,.075), (1.48,.24,.17), b=.02, seg=1.5)
    k.col((0,-6,-.5),(56,28,1),tag='floor'); k.col((0,(CURB+Y)/2+.2,.08),(56,Y-CURB+.6,.16),tag='floor')
    line = lambda m,x,y,w,h: k.sheet(m,(x-w/2,y-h/2,.004),(w,0,0),(0,h,0),max(1,int(w/2)),max(1,int(h/2)))
    for i in range(12): line('line_white',-24+i*4.3,.9,1.9,.12)
    for i in range(8): line('line_white',22.6,-1.2+i*.62-.6*0,2.6,.3)
    for x, y in ((-12,2.2),(9.6,2.6)): k.lathe('steel_dark', [(0,.006),(.30,.006),(.33,.0)], 28, (x,y,.0)); [k.box('steel_black',(x,y-.2+i*.1,.007),(.44-.12*abs(i-2)*.5,.03,.003),b=.001) for i in range(5)]
    for x in (-14.5,2.4,16.4): k.box('steel_dark',(x,CURB-.32,.004),(.6,.34,.01),b=.002); [k.box('rubber',(x-.24+i*.08,CURB-.32,.0095),(.03,.28,.002),b=.001) for i in range(7)]

def buildings(k):
    facade(k,-28,10.4,9.6,'set_render',2,'shop',seed=5); facade(k,-17.6,9.2,11.4,'set_brick',3,'door',seed=2); facade(k,-8.4,11.6,8.6,'set_render',1,None,seed=8); facade(k,3.2,9.0,7.8,'set_brick',1,'shop',seed=6); facade(k,12.2,7.0,10.2,'set_render',2,'door',seed=11)
    for x0, w, h in ((-28,10.4,9.6),(-17.6,9.2,11.4),(-8.4,11.6,8.6),(3.2,9,7.8),(12.2,7,10.2)):
        k.col((x0+w/2,Y+.6,h/2),(w,1.2,h)); k.grp = 'lm'
        for s, xx in ((-1,x0),(1,x0+w)): k.sheet('set_brick', (xx,Y+(5 if s < 0 else 0),0), (0,-5 if s < 0 else 5,0), (0,0,h), 1, 2)
        k.grp = 'vc'
    label(k,'laundry',(-24.8,Y-.225,3.2),3.0); label(k,'diner',(6.7,Y-.225,3.2),3.6)
    # the bingo hall: canopy, lightbox, vertical sign, doors
    with k.at(-2.6,Y,0):
        k.box('set_trim',(0,-1.1,3.55),(7.6,2.2,.24),b=.03,seg=2); k.box('emis_soft',(0,-2.16,3.95),(7.2,.05,.95),b=.006,seg=2); [k.box('steel_black',(0,-2.18,z),(7.6,.14,.09),b=.02,seg=2) for z in (3.44,4.46)]; [k.box('steel_black',(s*3.72,-2.18,3.95),(.12,.14,1.1),b=.02) for s in (-1,1)]
        k.box('set_trim',(0,-1.1,4.48),(7.5,2.1,.08),seg=2); label(k,'now',(0,-2.187,3.95),2.9)
        for i in range(8):
            for j in range(3): k.lathe('emis_warm',[(0,-.05),(.04,-.03),(.05,.0),(0,.01)],8,(-3.15+i*.9,-.45-j*.65,3.42))
        for s in (-1,1):
            k.beam('steel_black',(s*3.1,-1.8,4.5),(s*3.1,-.05,6.4),.05,.05); k.box('steel_black',(s*2.6,-.12,1.75),(1.3,.12,1.9),b=.02); k.grp='vc'
            from warehouse import decal; decal(k,'poster_a' if s < 0 else 'poster_b',(s*2.6,-.185,1.75),1.12)
        for i in range(4): k.box('paint_door',(-1.23+i*.82,-.05,1.32),(.78,.1,2.3),b=.012); k.sheet('glass_win_warm',(-1.23+i*.82-.28,-.105,.75),(.56,0,0),(0,0,1.5)); k.cyl('brass',(-1.23+i*.82+(.3 if i%2==0 else -.3),-.14,1.1),(-1.23+i*.82+(.3 if i%2==0 else -.3),-.14,1.55),.014,8)
        k.box('steel_black',(0,-.2,7.0),(6.4,.18,1.5),b=.03,seg=2); label(k,'palace',(0,-.292,7.0),5.8); [k.lathe('emis_warm',[(0,-.045),(.035,-.03),(.042,0),(0,.01)],8,(-3.05+i*.47,-.30,z)) for i in range(14) for z in (6.38,7.68)]
    # hotel sign and its fire escape
    with k.at(-13.0,Y-.14,3.2): k.box('steel_black',(0,0,0),(4.2,.1,.72),b=.02); from warehouse import decal; decal(k,'hotel',(0,-.052,0),3.2)
    for z in (6.2,8.9):
        with k.at(-13.0,Y-.06,z-.9):
            k.box('steel_grate',(0,-.55,0),(3.4,1.0,.05)); [k.cyl('steel_black',(-1.68+i*.24,-1.04,0),(-1.68+i*.24,-1.04,.95),.009,6,seg=2) for i in range(15)]; k.cyl('steel_black',(-1.7,-1.04,.95),(1.7,-1.04,.95),.018,8); [k.beam('steel_black',(s*1.6,-1.0,0),(s*1.6,-.02,-.8),.04,.04) for s in (-1,1)]
    k.beam('steel_black',(-14.2,Y-.9,5.35),(-11.9,Y-.9,7.95),.07,.3); [k.box('steel_black',(-14.2+2.3*q/9,Y-.9,5.35+2.6*q/9),(.28,.5,.03),b=.003) for q in range(1,9)]
    # awning on the diner, wall lamps
    with k.at(5.7,Y,2.95):
        for s in range(20): m = 'fabric_accent' if s % 2 == 0 else 'fabric_white'; k.box(m,(-2.6+s*.26,-.55,-.02),(.26,1.15,.014),R=rotx(.34),b=.002); k.box(m,(-2.6+s*.26,-1.08,-.31),(.26,.012,.2),b=.002)
    for x in (-16.6,-9.4,13.2,18.2): k.box('steel_black',(x,Y-.1,2.95),(.1,.2,.1)); k.lathe('emis_warm',[(0,-.14),(.07,-.1),(.08,.04),(0,.1)],12,(x,Y-.24,2.95))
    # west end closes the street; the old market hall runs along the south and east
    k.push((-28,-20,0),rz=math.pi/2); facade(k,0,12.4,8.8,'set_brick',2,'door',y=0,seed=21); facade(k,12.4,12.0,10.8,'set_render',2,'shop',y=0,seed=23); k.pop(); k.col((-28.4,-7,5),(.8,28,10))
    with k.at(-27.8,-2.2,3.2,-math.pi/2+math.pi): label(k,'alder',(0,-.07,0),2.2)
    k.grp = 'lm'; k.sheet('brick',(28,-20,0),(-56,0,0),(0,0,1.6),4,1); k.corr('cladding',(28,-20,1.6),(-56,0,0),(0,0,9.0),.3,.04); k.sheet('brick',(28,8,0),(0,-28,0),(0,0,1.6),3,1); k.corr('cladding',(28,8,1.6),(0,-28,0),(0,0,8.0),.3,.04); k.grp = 'vc'
    k.col((0,-20.4,5),(56,.8,10)); k.col((28.4,-6,5),(.8,28,10)); k.box('steel_dark',(0,-19.95,1.62),(56,.12,.12),b=.02,seg=3); k.box('steel_dark',(27.95,-6,1.62),(.12,28,.12),b=.02,seg=3); k.box('steel_dark',(0,-19.9,10.7),(56,.4,.3),b=.03,seg=3); k.box('steel_dark',(27.9,-6,9.7),(.4,28,.3),b=.03,seg=3)
    for x in (-9,8): 
        k.box('steel_dark',(x,-19.9,2.4),(5.2,.18,4.8),b=.02); [k.box('steel_slat',(x,-19.78,.1+j*.158),(4.8,.04,.15),b=.012) for j in range(29)]; k.box('emis_warm',(x,-19.4,5.2),(.5,.14,.08)); k.box('steel_black',(x,-19.65,5.28),(.6,.6,.05))
    for i, y in enumerate((-13,-5)): k.box('steel_dark',(27.85,y,2.4),(.18,5.0,4.8),b=.02); [k.box('steel_slat',(27.74,y,.1+j*.158),(.04,4.6,.15),b=.012) for j in range(29)]; k.box('emis_warm',(27.3,y,5.2),(.14,.5,.08)); k.box('steel_black',(27.6,y,5.28),(.6,.6,.05))
    with k.at(27.9,-9,7.2,-math.pi/2): label(k,'northgate',(0,-.05,0),6.0)
    # the gap at the east end: road works, going on since before the mayor
    for i in range(5): k.box('wood_pine',(20.6+i*1.75,Y+1.3,3.0),(.09,.09,6.0),seg=2); k.beam('wood_pine',(20.6+i*1.75,Y+1.3,4.6),(20.6+i*1.75,Y+3.2,.05),.09,.05); sandbag(k,20.6+i*1.75,Y+3.0,.16,.3*i)
    k.grp = 'lm'; k.sheet('wood_ply',(19.4,Y+1.2,0.0),(8.6,0,0),(0,0,6.0),2,1); k.grp = 'vc'; [k.box('wood_pine',(23.7,Y+1.14,z),(8.6,.05,.09),seg=2) for z in (.6,2.4,4.2,5.95)]; k.col((23.7,Y+1.4,3),(8.6,.4,6))

def dressing(k):
    for x, y, a in LAMPS: lamp_post(k,x,y,a)
    for i, (x0, x1) in enumerate(((-15,-14.2),(-2,1),(12.6,11.4))):              # bulbs strung across
        P = [(x0+(x1-x0)*t,Y-.2+(-19.4-Y)*t,7.4-math.sin(math.pi*t)*1.9) for t in np.linspace(0,1,41)]; k.sweep('rubber',P,.009,5); [k.lathe('emis_warm',[(0,-.11),(.032,-.08),(.036,-.04),(.012,0),(0,0)],8,p) for p in P[1:-1:2]]
    # hydrant, bins, bench, boxes, planters: all on the pavement
    k.lathe('paint_accent',[(0,0),(.17,0),(.17,.05),(.11,.07),(.11,.5),(.14,.52),(.14,.56),(.1,.64),(.03,.7),(0,.7)],18,(-3.4+13.2,CURB+.5,.16)); [k.cyl('paint_accent',(9.8+s*.1,CURB+.5,.54),(9.8+s*.2,CURB+.5,.54),.05,12,bev=.01) for s in (-1,1)]; k.col((9.8,CURB+.5,.5),(.36,.36,.7))
    for x, y in ((13.0,5.9),(13.7,6.0),(-18.6,5.9)): k.lathe('steel_galv',[(0,0),(.22,0),(.25,.62),(.27,.64),(.27,.66),(.25,.67)],24,(x,y,.16)); k.lathe('steel_galv',[(.275,0),(.275,.03),(.2,.09),(.05,.12),(0,.12)],24,(x,y,.82)); k.col((x,y,.5),(.45,.45,.85))
    with k.at(-9.8,5.5,.16): [k.box('wood_plank',(0,-.18+i*.12,.45),(1.7,.1,.035),b=.008) for i in range(4)]; [k.box('wood_plank',(0,.24,.6+i*.13),(1.7,.03,.1),b=.008) for i in range(3)]; [k.box('steel_black',(s*.7,.0,.22),(.05,.5,.44),b=.01) or k.box('steel_black',(s*.7,.25,.65),(.05,.05,.5),b=.01) for s in (-1,1)]; k.col((0,0,.4),(1.7,.55,.8))
    rnd = random.Random(3)
    from warehouse import carton
    for i in range(7): carton(k,25.6+rnd.uniform(-.5,.8),-17.8+i*.55*(i<4)+rnd.uniform(-.1,.1),.0 if i<4 else .42,.5,.45,.42,rnd.uniform(-.3,.3),rnd)
    k.col((25.8,-17,.4),(1.8,2.4,.8))
    covered_car(k,24.4,1.9,math.pi)
    # la esquina del mercadillo: puesto con toldo, cajas de fruta y bombonas
    with k.at(19.4,-17.6,0,.06):
        for sx in (-1,1):
            for sy in (-1,1): k.box('steel_galv',(sx*1.5,sy*.8,1.15+.1*sy),(.05,.05,2.3+.2*sy),b=.006)
        for s in range(12): k.box('fabric_accent' if s%2 else 'fabric_white',(-1.6+s*.29,0,2.32),(.29,2.2,.014),R=rotx(.12),b=.002)
        k.box('wood_plank',(0,.35,.86),(2.9,.8,.05),b=.006); [k.box('wood_plank',(0,.74,.2+i*.22),(2.9,.03,.18),b=.005) for i in range(3)]
        for i in range(6): k.box('wood_pine',(-1.2+i*.48,.35,.97),(.42,.6,.16),b=.006)
        for i in range(30): k.lathe('duck' if i%3 else 'paint_accent',[(0,-.045),(.04,-.02),(.045,.01),(.02,.04),(0,.042)],10,(-1.33+(i%12)*.24,.2+.13*(i//12),1.08))
        k.col((0,.35,.5),(2.9,.8,1.0)); [k.col((sx*1.5,sy*.8,1.2),(.08,.08,2.4)) for sx in (-1,1) for sy in (-1,1)]
    for i, x in enumerate((22.6,23.1,23.6)): k.lathe('paint_accent' if i != 1 else 'steel_galv',[(0,0),(.15,0),(.16,.03),(.16,.5),(.1,.6),(.06,.62),(.06,.7),(0,.7)],18,(x,-18.6,0)); k.col((x,-18.6,.35),(.3,.3,.7))

def beyond(k):
    rnd = random.Random(7)
    for i in range(26): x = -90+i*7.4; h = rnd.uniform(12,26)*(1.6 if rnd.random() < .2 else 1); y = 34+rnd.uniform(0,30); k.box('far',(x,y,h/2),(rnd.uniform(6,11),8,h),b=.05,seg=200); [k.box('glass_win_warm',(x+rnd.uniform(-3,3),y-4.05,rnd.uniform(10,h)),(.7,.05,.9),b=.01) for _ in range(5)]
    for x, y, z in ((-34,16,15),(33,22,13)):                                  # water towers
        k.lathe('far',[(0,0),(2.1,0),(2.2,3.6),(0,5.2)],18,(x,y,z)); [k.beam('far',(x+sx*1.6,y+sy*1.6,0),(x+sx*1.3,y+sy*1.3,z),.2,.2) for sx in (-1,1) for sy in (-1,1)]

def build():
    k = Kit(); k.seg = 2.0
    for f in (street, buildings, dressing, beyond): f(k); assert not k.stack, f.__name__
    return k

def D(az, el): return (-math.cos(el)*math.cos(az), -math.cos(el)*math.sin(az), -math.sin(el))
SUN = dict(type='SUN', dir=D(math.radians(236),math.radians(47)), energy=1.3, color=(.62,.76,1.0), live=True)
# three floodlights stay live, so the people under them are lit and cast shadows
def L(p, a, e, c, s=.55): return dict(type='SPOT', pos=p, aim=a, energy=e, color=c, size=s, blend=.75, live=True)
LIVE = [SUN, L((-14.5,-17.6,7.6),(-7,-7,0),12500,(1,.80,.56)), L((16.5,-17.8,7.6),(8,-7,0),12500,(1,.82,.60)), L((1.5,5.2,8.2),(0,-6.5,0),11000,(1,.86,.68),.7)]
BAKED = [dict(type='POINT', pos=(x-math.sin(a)*-.95*0,y+(-.95 if a == 0 else .95),4.7), energy=700, color=(1,.68,.38), size=.12) for x, y, a in LAMPS] + [dict(type='AREA', pos=(-2.6,Y-1.1,3.35), aim=(-2.6,Y-1.1,0), energy=300, color=(1,.8,.55), size=(6.8,1.8)), dict(type='AREA', pos=(-2.6,Y-2.4,4.0), aim=(-2.6,-6,.5), energy=260, color=(1,.86,.68), size=(7,.9)),
  dict(type='AREA', pos=(6.5,Y-.35,1.7), aim=(6.5,0,.3), energy=230, color=(1,.7,.4), size=(4.6,1.9)), dict(type='AREA', pos=(-24.2,Y-.35,1.7), aim=(-24,0,.3), energy=200, color=(1,.74,.46), size=(5,1.9)), dict(type='AREA', pos=(-2.6,Y-.7,7.0), aim=(-2.6,Y,6.6), energy=60, color=(1,.4,.2), size=(5.8,1.2))] \
  + [dict(type='POINT', pos=(x,y,5.0), energy=60, color=(1,.74,.46), size=.3) for x in (-14.6,-.6,12) for y in (1,-6,-13)] + [dict(type='SPOT', pos=p, aim=a, energy=260, color=(1,.72,.42), size=2.2, blend=.9) for p, a in (((-9,-19.3,5.1),(-9,-17,0)),((8,-19.3,5.1),(8,-17,0)),((27.2,-13,5.1),(25,-13,0)),((27.2,-5,5.1),(25,-5,0)))]
SKY = ((.05,.06,.10), (.055,.07,.115), (.015,.025,.06), 1.0)
PROBE = ((2,-7,2.4),(2,6,2.6)); VIEWS = dict(wide=((14,-17,2.0),(-6,4,2.6),66), work=((-3,-15,1.7),(-2,4,2.2),66), west=((10,-9,1.5),(-20,-4,2.2),60), south=((-6,3,1.7),(2,-19,2.4),64))
ALB = dict(set_asphalt=(.085,.085,.09), line_white=(.42,.41,.38), far=(.012,.014,.02), decal2=(.4,.4,.4), brass=(.5,.36,.16), paint_navy=(.03,.05,.08))
