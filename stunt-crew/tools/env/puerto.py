"""Contenedores, grúa y torres de luz del muelle."""
import math, random, numpy as np
from kit import rotz, rotx, roty, norm, smooth
from warehouse import truss
from gear import label
C40, C20, CW, CH = 12.19, 6.06, 2.44, 2.59
COL = ['cont_rust','cont_navy','cont_bone','cont_char','cont_red','cont_grey']
SLIP = (20.0, 30.0, -4.0); LANE = -25.0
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

def mast(k, x, y, a):
    k.sweep('steel_galv',[(x,y,0),(x,y,6),(x,y,12),(x,y,18)],[.2,.17,.14,.1],12); k.box('concrete',(x,y,.35),(.9,.9,.7),b=.05); k.col((x,y,3),(.7,.7,6)); k.box('steel_dark',(x,y,18),(2.6,.16,.16),R=rotz(a))
    with k.at(x,y,17.7,a): [k.box('steel_black',(-1.05+i*.7,-.12,-.1),(.52,.16,.42),R=rotx(.7),b=.02) or k.box('emis_soft',(-1.05+i*.7,-.19,-.16),(.44,.02,.34),R=rotx(.7),b=.004) for i in range(4)]

