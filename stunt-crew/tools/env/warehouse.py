"""BAJO MANO — La nave. All static geometry, colliders and light definitions.
Room: x -26..26, y -17..17, eaves 9 m, ridge 12 m. +y is the back of the main stage."""
import math, random
import numpy as np
from kit import Kit, rotz, rotx, roty, catenary, smooth, norm

X, Y, EAVE, RIDGE = 26.0, 17.0, 9.0, 12.0
COLS = [-24, -16, -8, 0, 8, 16, 24]
SKY = [-20, -12, -4, 4, 12, 20]                    # skylight bay centres (south slope)
SKY_Y = (-11.5, -5.0); SKY_W = 1.3                 # y range / half width
def roof_z(y): return EAVE + (RIDGE-EAVE)*(1-abs(y)/Y)

# decal atlas rectangles, filled by textures.py: name -> (u0,v0,u1,v1), aspect
from atlas import RECT

def decal(k, name, c, w, u=(1,0,0), v=(0,0,1), off=.004):
    """Printed / painted graphic from the atlas centred on c, width w, facing u x v."""
    r = RECT[name]; u, v = norm(u), norm(v); h = w*r[5]; n = np.cross(u, v)
    o = np.array(c, float) - u*w/2 - v*h/2 + n*off
    k.sheet('decal', o, u*w, v*h, max(1, int(w/.6)), max(1, int(h/.6)), uv=r[:4], grp='vc')

# ------------------------------------------------------------------ building
def shell(k):
    k.grp = 'lm'
    k.sheet('floor', (-X,-Y,0), (2*X,0,0), (0,2*Y,0), uv=(0,0,1,1))
    B = 3.2; W0, W1 = 5.4, 7.7                       # brick height, clerestory band
    def wall(o, u, L, windows, door=None):
        """Wall panel run starting at o heading along u (unit), interior on the left of u x up."""
        o = np.array(o, float); u = np.array(u, float); up = np.array([0,0,1.0])
        def run(a, b, z0, z1, mat):
            if b-a < .01 or z1-z0 < .01: return
            if mat == 'cladding': k.corr(mat, o+u*a+up*z0, u*(b-a), up*(z1-z0), .3, .04)
            else: k.sheet(mat, o+u*a+up*z0, u*(b-a), up*(z1-z0), max(1,int((b-a)/8)), 1)
        spans = [(0, L)] if not door else [(0, door[0]), (door[1], L)]
        for a, b in spans: run(a, b, 0, B, 'brick'); run(a, b, B, W0, 'cladding')
        if door: run(door[0], door[1], door[2], W0, 'cladding')
        run(0, L, W1, EAVE, 'cladding')
        e = 0
        for a, b in windows: run(e, a, W0, W1, 'cladding'); e = b
        run(e, L, W0, W1, 'cladding')
    bays = [(COLS[i]+.5+X, COLS[i+1]-.5+X) for i in range(6)]
    wall((-X, Y, 0), (1,0,0), 2*X, bays)                                      # north (faces -y)
    wall((X, -Y, 0), (-1,0,0), 2*X, [(2*X-b, 2*X-a) for a, b in bays[::-1]], door=(X+17, X+23, 5.0))  # south, roller door x -23..-17
    wall((-X, -Y, 0), (0,1,0), 2*Y, []); wall((X, Y, 0), (0,-1,0), 2*Y, [])   # gable ends
    for sx in (-1, 1):                                                       # gable triangles, stepped sheets
        for i in range(34):
            y = -Y+i+.5; h = roof_z(y)-EAVE
            o = (sx*X, y-.5 if sx < 0 else y+.5, EAVE)
            k.sheet('cladding_flat', o, (0, 1 if sx < 0 else -1, 0), (0,0,h))
    # roof: corrugated panels with skylight openings on the south slope
    sl = np.array([0, Y, RIDGE-EAVE])
    def roof(x0, x1, y0, y1): k.corr('roof', (x1,y0,roof_z(y0)), (x0-x1,0,0), (0,y1-y0,roof_z(y1)-roof_z(y0)), .33, -.05)
    roof(-X, X, -Y, SKY_Y[0]); roof(-X, X, SKY_Y[1], 0)
    e = -X
    for s in SKY: roof(e, s-SKY_W, *SKY_Y); e = s+SKY_W
    roof(e, X, *SKY_Y)
    for x0 in range(-26, 26, 13): k.corr('roof', (x0+13,0,RIDGE), (-13,0,0), (0,Y,EAVE-RIDGE), .33, -.05)
    k.grp = 'vc'
    # skylight frames + panes
    for s in SKY:
        for y0, y1 in ((SKY_Y[0], SKY_Y[1]),):
            for x in (s-SKY_W, s+SKY_W): k.beam('steel_dark', (x,y0,roof_z(y0)-.06), (x,y1,roof_z(y1)-.06), .1, .16)
            for i in range(5):
                y = y0+(y1-y0)*i/4; k.beam('steel_dark', (s-SKY_W,y,roof_z(y)-.06), (s+SKY_W,y,roof_z(y)-.06), .06, .1)
            k.sheet('glass_sky', (s+SKY_W,y0,roof_z(y0)+.03), (-2*SKY_W,0,0), (0,y1-y0,roof_z(y1)-roof_z(y0)), 2, 4)
    # floor collider + walls (the south door opening stays closed by an invisible wall)
    k.col((0,0,-.5), (2*X,2*Y,1), tag='floor')
    for c, s in (((0,Y+.5,6),(2*X,1,14)), ((0,-Y-.5,6),(2*X,1,14)), ((-X-.5,0,6),(1,2*Y,14)), ((X+.5,0,6),(1,2*Y,14))): k.col(c, s)
    # clerestory windows: steel multi-pane
    for i in range(6):
        a, b = COLS[i]+.5, COLS[i+1]-.5
        for sy in (1, -1):
            y = sy*(Y-.02); n = 8
            k.sheet('glass_win', (a if sy > 0 else b, sy*(Y+.05), W0), ((b-a)*sy,0,0), (0,0,W1-W0), 7, 2)
            for j in range(n+1): k.beam('steel_dark', (a+(b-a)*j/n, y, W0), (a+(b-a)*j/n, y, W1), .035 if j % 4 else .08, .07)
            for z in (W0, W0+(W1-W0)/3, W0+2*(W1-W0)/3, W1): k.beam('steel_dark', (a,y,z), (b,y,z), .04, .07)
            k.box('steel_dark', ((a+b)/2, sy*(Y-.09), W0-.05), (b-a+.2,.22,.06))
    # brick capping rail, skirting kerb
    for sy in (1,-1):
        for a, b in ([(-X,X)] if sy > 0 else [(-X,-23.2),(-16.8,X)]):
            k.box('steel_dark', ((a+b)/2, sy*(Y-.05), B), (b-a,.14,.1)); k.box('concrete', ((a+b)/2, sy*(Y-.06), .11), (b-a,.12,.22), b=.02)
    for sx in (1,-1):
        k.box('steel_dark', (sx*(X-.05),0,B), (.14,2*Y,.1)); k.box('concrete', (sx*(X-.06),0,.11), (.12,2*Y,.22), b=.02)

def hbeam(k, mat, a, b, w=.22, d=.32, t=.018, up=None):
    """I-section between two points."""
    a, b = np.array(a, float), np.array(b, float); z = norm(b-a); L = np.linalg.norm(b-a)
    ref = np.array(up, float) if up is not None else (np.array([0,0,1.0]) if abs(z[2]) < .9 else np.array([0,1.0,0]))
    y = norm(ref - z*np.dot(ref, z)); x = np.cross(y, z); R = np.stack([x,y,z],1); c = (a+b)/2
    k.box(mat, c, (t, d-2*t, L), R=R, b=.002); k.box(mat, c+y*(d/2-t/2), (w, t, L), R=R, b=.004); k.box(mat, c-y*(d/2-t/2), (w, t, L), R=R, b=.004)

def frames(k):
    for x in COLS:
        for sy in (-1,1):
            y = sy*(Y-.32)
            hbeam(k, 'steel_dark', (x,y,.02), (x,y,EAVE), .26, .42, .022, up=(0,1,0))
            k.box('steel_dark', (x,y,.03), (.46,.62,.03)); k.col((x,y,EAVE/2), (.3,.44,EAVE))
            for dx in (-.17,.17):
                for dy in (-.24,.24): k.cyl('steel_galv', (x+dx,y+dy,.04), (x+dx,y+dy,.1), .018, 6)
            # painted protection at the foot
            k.box('paint_accent', (x, y-sy*.225, .75), (.27,.012,1.3), b=.004)
            for i in range(5): k.box('steel_black', (x, y-sy*.233, .25+i*.26), (.272,.004,.12), b=.001)
            k.beam('steel_dark', (x, sy*(Y-.5), EAVE-1.3), (x, sy*(Y-2.1), roof_z(Y-2.1)-.95), .12, .12)
        # roof truss
        bot = 8.75; ys = np.linspace(-Y+.5, Y-.5, 13)
        for s in (-1,1):
            for dx in (-.05,.05):
                k.beam('steel_dark', (x+dx, s*(Y-.4), roof_z(Y-.4)-.22), (x+dx, 0, RIDGE-.22), .07, .11)
                k.beam('steel_dark', (x+dx, s*(Y-.4), bot), (x+dx, 0, bot), .07, .11)
        for i, y in enumerate(ys):
            k.beam('steel_dark', (x,y,bot), (x,y,roof_z(y)-.22), .06, .06)
            if i < 12:
                y2 = ys[i+1]; lo, hi = ((y,bot),(y2,roof_z(y2)-.22)) if y2 <= 0.01 else ((y2,bot),(y,roof_z(y)-.22))
                if y >= -.01 or y2 <= .01: k.beam('steel_dark', (x,*lo), (x,*hi), .055, .055)
    for y in np.linspace(-Y+.7, Y-.7, 13):     # purlins
        for a, b in zip([-X]+COLS, COLS+[X]): k.beam('steel_dark', (a,y,roof_z(y)-.12), (b,y,roof_z(y)-.12), .07, .15)
    for i in (0, 5):                            # wind bracing
        a, b = COLS[i], COLS[i+1]
        for sy in (-1,1):
            y = sy*(Y-.2)
            k.cyl('steel_dark', (a,y,3.4), (b,y,EAVE-.3), .02, 6); k.cyl('steel_dark', (b,y,3.4), (a,y,EAVE-.3), .02, 6)

def services(k):
    # spiral duct along the north side with hangers and drops
    y, z = 14.2, 8.05
    k.cyl('steel_galv', (-25.5,y,z), (15.5,y,z), .42, 28)
    for x in np.arange(-25, 15.5, 1.25): k.lathe('steel_galv', [(.42,-.02),(.445,-.012),(.445,.012),(.42,.02)], 28, (x,y,z), 0)
    for x in np.arange(-22, 15, 4):
        for d in (-.44,.44): k.cyl('steel_dark', (x,y+d,z), (x,y+d,roof_z(y+d)-.1), .008, 5)
    for x in (-18,-10,-2,6): k.box('steel_galv', (x,y-.1,z-.5), (.7,.5,.24)); k.box('steel_black', (x,y-.1,z-.63), (.6,.4,.02))
    # pipe runs on the south wall and cable tray
    for i, (r, m) in enumerate(((.055,'steel_galv'),(.04,'paint_accent'),(.03,'steel_dark'))):
        zz = 3.55+i*.17; k.sweep(m, [(-15.4,-Y+.24,8.3)]+[(-15.4,-Y+.24,q) for q in np.arange(7.5,zz+.4,-1.0)]+smooth([(-15.4,-Y+.24,zz+.3),(-15.32,-Y+.24,zz+.08),(-15.1,-Y+.24,zz)],4)+[(q,-Y+.24,zz) for q in np.arange(-14,26,1.0)], r, 12)
        for x in np.arange(-13, 26, 3): k.lathe(m, [(r,-.05),(r*1.3,-.05),(r*1.3,.05),(r,.05)], 12, (x,-Y+.24,zz), 0)
    for x in np.arange(-12, 25, 4): k.box('steel_dark', (x,-Y+.14,3.72), (.05,.2,.55))
    k.box('steel_galv', (0,-Y+1.0,8.35), (51,.4,.015)); 
    for d in (-.2,.2): k.box('steel_galv', (0,-Y+1.0+d,8.39), (51,.015,.09), b=.002)
    for j in range(5): k.sweep('rubber', [(x,-Y+.88+.06*j+.02*math.sin(x*1.3+j),8.39) for x in np.arange(-25,25.1,.9)], .018, 6)
    # hi-bay lamps
    for x in (-20,-12,-4,4,12,20):
        for y in (-13, 1.2): lamp(k, x, y, 7.6)
    # electrical boards by the south wall
    for i, (x, w, h) in enumerate(((3.2,.8,1.3),(4.15,.6,.9),(4.85,.45,.6),(-10.6,.6,1.0),(-15.9,.5,.7))):
        k.box('paint_grey', (x,-Y+.14,1.6), (w,.2,h), b=.012); k.box('steel_black', (x+w*.38,-Y+.25,1.6), (.025,.02,.12)); 
        k.cyl('steel_galv', (x,-Y+.12,1.6+h/2), (x,-Y+.12,3.5), .022, 8)
        decal(k, 'warn_volt', (x-w*.15,-Y+.242,1.6+h*.28), .16, (-1,0,0))
    # extinguishers, exits
    for x, y, f in ((1.9,-Y+.16,1),(-8.6,-Y+.16,1),(-15.2,Y-.16,-1)):
        with k.at(x, y, 0, 0 if f > 0 else math.pi): extinguisher(k)
    for c, u in (((-10.6,-Y+.1,2.55),(-1,0,0)), ((X-.1,1.4,2.62),(0,1,0))):
        k.box('steel_black', np.array(c), (.62,.09,.24) if u[0] else (.09,.62,.24)); n = np.cross(u,(0,0,1)); decal(k, 'exit', np.array(c)+n*.047, .56, u)
    # stencilled zone names on the cladding
    decal(k, 'stage1', (4,Y-.06,8.35), 5.6, (1,0,0), off=.03); decal(k, 'vehicles', (-16,-Y+.06,8.35), 5.2, (-1,0,0), off=.03)
    decal(k, 'stunts', (12,-Y+.06,4.55), 5.2, (-1,0,0), off=.05); decal(k, 'props', (-X+.06,9.5,4.6), 4.6, (0,1,0), off=.05)

def lamp(k, x, y, z):
    k.cyl('steel_dark', (x,y,z+.34), (x,y,roof_z(y)-.2), .008, 5, seg=3)
    k.lathe('steel_black', [(.0,.36),(.07,.36),(.08,.2),(.11,.16),(.27,.02),(.28,0),(.265,0),(.1,.13),(0,.13)], 24, (x,y,z))
    k.lathe('emis_hibay', [(.0,.035),(.25,.035)][::-1], 24, (x,y,z))

def extinguisher(k):
    k.box('steel_black', (0,0.01,.95), (.1,.04,.3)); k.lathe('paint_accent', [(0,.0),(.07,.0),(.085,.02),(.085,.44),(.06,.5),(.03,.53)], 18, (0,.11,.62))
    k.lathe('steel_galv', [(.03,.53),(.03,.57),(0,.57)], 10, (0,.11,.62)); k.box('steel_black', (0,.11,1.23), (.03,.13,.03))
    k.sweep('rubber', smooth([(.02,.11,1.19),(.12,.12,1.15),(.13,.14,.95),(.1,.15,.8)],4), .011, 6)

# ------------------------------------------------------------------ loose kit
def flight_case(k, w, d, h, col=True, wheels=True):
    z = .1 if wheels else 0
    k.box('case_black', (0,0,z+h/2), (w,d,h), b=.006)
    for sx in (-1,1):
        for sy in (-1,1):
            k.box('steel_galv', (sx*(w/2-.012),sy*(d/2-.012),z+h/2), (.034,.034,h+.006), b=.004)
        for zz in (z, z+h, z+h*.68): k.box('steel_galv', (sx*(w/2-.012),0,zz), (.034,d+.004,.03), b=.004)
        k.box('steel_black', (sx*(w/2+.004),0,z+h*.42), (.012,.18,.12)); k.box('steel_galv', (sx*(w/2+.014),0,z+h*.42), (.012,.1,.018))
    for sy in (-1,1):
        for zz in (z, z+h, z+h*.68): k.box('steel_galv', (0,sy*(d/2-.012),zz), (w+.004,.034,.03), b=.004)
        for x in (-w*.28, w*.28): k.box('steel_galv', (x,sy*(d/2+.004),z+h*.68), (.1,.012,.11)); k.box('steel_black', (x,sy*(d/2+.012),z+h*.68), (.05,.01,.06))
    if wheels:
        for sx in (-1,1):
            for sy in (-1,1): k.cyl('rubber', (sx*(w/2-.1)-.018,sy*(d/2-.1),.05), (sx*(w/2-.1)+.018,sy*(d/2-.1),.05), .05, 12); k.box('steel_galv', (sx*(w/2-.1),sy*(d/2-.1),.085), (.07,.07,.03))
    if col: k.col((0,0,(z+h)/2), (w,d,z+h))

def tripod(k, h, spread=.55, r=.016, mat='steel_black'):
    for i in range(3):
        a = 2.09*i+.3; c, s = math.cos(a), math.sin(a)
        k.cyl(mat, (c*.05,s*.05,h*.55), (c*spread,s*spread,.02), r, 8); k.cyl(mat, (0,0,h*.2), (c*spread*.62,s*spread*.62,h*.225), r*.6, 6)
        k.cyl('rubber', (c*spread,s*spread,.0), (c*spread,s*spread,.05), r*1.3, 8)
    k.cyl(mat, (0,0,h*.18), (0,0,h), r*1.15, 10); k.cyl('steel_galv', (0,0,h*.75), (0,0,h), r*.9, 10)

def fresnel(k, r=.17, on=True, glow='emis_warm'):
    """Fresnel lamp head pointing along +y with yoke and barn doors, origin at the yoke pivot."""
    k.lathe('steel_black', [(0,-r*1.5),(r*.8,-r*1.5),(r*.95,-r*1.3),(r,-r*1.1),(r,r*.9),(r*1.12,r*.95),(r*1.12,r*1.1),(r*.98,r*1.1),(r*.98,r*.95),(r*.9,r*.9)], 24, axis=1)
    for i in range(5): k.lathe('steel_black', [(r,-r*1.0+i*r*.3),(r*1.05,-r*1.0+i*r*.3+.004),(r*1.05,-r*1.0+i*r*.3+.012),(r,-r*1.0+i*r*.3+.016)], 24, axis=1)
    k.lathe(glow if on else 'glass_dark', [(r*.9,r*.86),(r*.6,r*.98),(0,r*1.04)], 24, axis=1)
    for sx in (-1,1): k.box('steel_black', (sx*r*1.22,0,-r*.75), (.012,.035,r*1.7)); k.cyl('steel_galv', (sx*r*1.0,0,0), (sx*r*1.34,0,0), .016, 10)
    k.box('steel_black', (0,0,-r*1.6), (r*2.5,.035,.014)); k.cyl('steel_galv', (0,0,-r*1.6), (0,0,-r*2.1), .014, 8)
    for a in range(4):
        R = roty(a*math.pi/2) @ rotx(-.5 if a % 2 == 0 else -.35); d = R @ np.array([0,r*.55,0])
        p = roty(a*math.pi/2) @ np.array([0,0,r*1.12]) + np.array([0,r*1.1,0])
        k.box('steel_black', p+d*1.0, (r*(1.9 if a % 2 == 0 else 1.5),r*1.1,.004), R=R, b=.001)

def lamp_stand(k, x, y, h, aim, r=.17, on=True, bag=True):
    with k.at(x,y,0,rz=random.random()*2): tripod(k, h, .6)
    d = np.array(aim, float)-np.array([x,y,h+r*2.1]); yaw = math.atan2(-d[0], d[1]); pit = math.atan2(d[2], math.hypot(d[0],d[1]))
    k.push((x,y,h+r*2.1), rz=yaw); k.push((0,0,0), rx=pit); fresnel(k, r, on); k.pop(); k.pop(); k.col((x,y,h/2),(.3,.3,h))
    if bag: sandbag(k, x+.35, y+.12, .06, random.random()*3)

def sandbag(k, x, y, z=.0, rz=0):
    with k.at(x,y,z,rz):
        for s in (-1,1): k.lathe('canvas_black', [(0,-.2),(.05,-.19),(.085,-.12),(.09,0),(.085,.12),(.05,.19),(0,.2)], 12, (s*.1,0,.07), 1, crease=1.5)
        k.box('fabric_accent', (0,0,.12), (.12,.05,.012))

def cstand(k, x, y, rz, h=2.1, flag=(.9,.6)):
    with k.at(x,y,0,rz):
        for i in range(3): a = 2.09*i; k.sweep('steel_galv', [(0,0,.32-.05*i),(math.cos(a)*.18,math.sin(a)*.18,.3-.05*i),(math.cos(a)*.42,math.sin(a)*.42,.06),(math.cos(a)*.5,math.sin(a)*.5,.02)], .012, 8)
        k.cyl('steel_galv', (0,0,.1), (0,0,h), .016, 10); k.cyl('steel_galv', (0,-.04,h), (0,.04,h), .04, 12); k.cyl('steel_galv', (-.5,.03,h), (.55,.03,h+.18), .008, 8)
        if flag: w, d = flag; k.box('canvas_black', (.55+w/2,.03,h+.18-d/2+.1), (w,.012,d), b=.004)
    k.col((x,y,h/2),(.12,.12,h))

def monitor(k, w=.6, h=.36, scr='screen_a'):
    k.box('plastic_black', (0,0,0), (w,.04,h), b=.008); r = RECT[scr]
    k.sheet('screen', (-w/2+.015,-.0215,-h/2+.015), (w-.03,0,0), (0,0,h-.03), 1, 1, uv=r[:4], grp='vc'); k.box('plastic_black', (0,.035,0), (w*.5,.04,h*.5), b=.01)

def director_chair(k, x, y, rz, txt=None):
    with k.at(x,y,0,rz):
        w, d, s = .52, .42, .72
        for sy in (-1,1):
            k.beam('wood_dark', (-w/2,sy*d/2,.02), (w/2,sy*d/2,s-.03), .035, .022); k.beam('wood_dark', (w/2,sy*d/2+.02,.02), (-w/2,sy*d/2+.02,s-.03), .035, .022)
        for sx in (-1,1):
            k.box('wood_dark', (sx*w/2,0,.02), (.035,d+.1,.03)); k.box('wood_dark', (sx*w/2,0,s-.02), (.035,d+.1,.03))
            k.box('wood_dark', (sx*w/2,d/2-.02,s+.27), (.03,.035,.6)); k.box('wood_dark', (sx*w/2,-d/2+.04,s+.1), (.03,.035,.24)); k.box('wood_dark', (sx*w/2,0,s+.225), (.05,d+.06,.02))
        P = [(-w/2,s+.005),(-w/4,s-.02),(0,s-.028),(w/4,s-.02),(w/2,s+.005)]
        for i in range(4): k.box('canvas_black', ((P[i][0]+P[i+1][0])/2,0,(P[i][1]+P[i+1][1])/2), (w/4+.004,d,.012), R=roty(-math.atan2(P[i+1][1]-P[i][1],w/4)))
        k.box('canvas_black', (0,d/2-.02,s+.45), (w+.03,.018,.2))
        if txt: decal(k, txt, (0,d/2-.008,s+.45), .4, (-1,0,0))
    k.col((x,y,.5),(.5,.42,1.0),R=rotz(rz))

def apple_box(k, x, y, z, rz, h=.2):
    with k.at(x,y,z,rz):
        for sx in (-1,1): k.box('wood_ply', (sx*.245,0,h/2), (.018,.3,h), b=.003)
        for sy in (-1,1): k.box('wood_ply', (0,sy*.142,h/2), (.47,.018,h), b=.003)
        k.box('wood_ply', (0,0,h-.008), (.508,.302,.018), b=.003); k.box('steel_black', (0,-.1515,h*.55), (.1,.004,.03), b=.001)

def camera_rig(k):
    """Cinema camera on a fluid head, lens along +y. Origin at the base of the head."""
    k.cyl('steel_black', (0,0,0), (0,0,.09), .07, 18, bev=.01); k.box('steel_black', (0,0,.14), (.12,.16,.1), b=.02); k.box('steel_black', (0,0,.21), (.1,.34,.025))
    k.cyl('steel_black', (.05,-.1,.16), (.16,-.62,.06), .011, 8); k.cyl('rubber', (.135,-.5,.083), (.165,-.64,.055), .018, 10)
    b = .32; k.box('plastic_black', (0,-.02,b), (.15,.3,.19), b=.014); k.box('steel_black', (.078,-.03,b+.01), (.008,.2,.11)); k.box('plastic_black', (0,-.25,b), (.13,.16,.17), b=.012)
    k.box('steel_galv', (0,.0,b-.105), (.11,.42,.018)); 
    for sx in (-1,1): k.cyl('steel_galv', (sx*.045,-.2,b-.13), (sx*.045,.52,b-.13), .0085, 8)
    k.lathe('steel_black', [(.045,.13),(.052,.14),(.052,.19),(.058,.2),(.058,.27),(.05,.275),(.05,.3),(.062,.31),(.062,.38),(.056,.385),(.056,.41)], 28, (0,0,b), 1); k.lathe('glass_dark', [(.054,.402),(.03,.41),(0,.413)], 24, (0,0,b), 1)
    k.box('steel_black', (0,.47,b), (.2,.09,.17), b=.008); k.box('plastic_black', (0,.515,b+.1), (.24,.16,.008), R=rotx(.35)); k.box('glass_dark', (0,.517,b), (.13,.006,.1))
    k.box('steel_black', (0,.02,b+.17), (.03,.2,.025), b=.01); k.box('steel_black', (0,.1,b+.13), (.025,.025,.08)); k.box('steel_black', (0,-.06,b+.13), (.025,.025,.08))
    k.cyl('steel_black', (-.1,.02,b+.06), (-.18,.05,b+.12), .008, 6); k.push((-.24,.0,b+.14), rz=.25); monitor(k, .19, .12, 'screen_b'); k.pop()
    k.box('emis_tally', (.05,.12,b+.108), (.016,.02,.014), b=.003)
    k.lathe('steel_black', [(.03,-.03),(.045,-.03),(.045,.03),(.03,.03)], 18, (.09,.33,b-.05), 0)

def dolly(k, y0, y1, x, yc):
    for sx in (-.31,.31):
        k.cyl('steel_galv', (x+sx,y0,.075), (x+sx,y1,.075), .02, 10, seg=.8)
    for y in np.arange(y0+.2, y1, .7): k.box('steel_galv', (x,y,.045), (.78,.06,.02)); [k.box('wood_pine', (x+s*.33,y,.018), (.16,.12,.036)) for s in (-1,1)]
    with k.at(x,yc,0,0):
        k.box('steel_black', (0,0,.2), (.82,1.25,.05), b=.012); k.box('rubber', (0,0,.228), (.74,1.17,.008))
        for sx in (-.31,.31):
            for sy in (-.5,.5): k.cyl('rubber', (sx-.02,sy,.135), (sx+.02,sy,.135), .05, 16); k.box('steel_galv', (sx,sy,.165), (.09,.14,.03))
        k.cyl('steel_black', (0,.1,.22), (0,.1,.95), .06, 18, bev=.01); k.cyl('steel_galv', (0,.1,.95), (0,.1,1.02), .045, 16)
        k.cyl('steel_galv', (-.36,-.56,.22), (-.36,-.56,1.0), .015, 8); k.cyl('steel_galv', (.36,-.56,.22), (.36,-.56,1.0), .015, 8); k.sweep('rubber', [(-.36,-.56,1.0),(0,-.56,1.02),(.36,-.56,1.0)], .02, 8)
        k.cyl('steel_black', (.22,-.25,.22), (.22,-.25,.55), .025, 10); k.lathe('canvas_black', [(0,.0),(.17,0),(.18,.03),(.17,.06),(0,.07)], 20, (.22,-.25,.55))
        k.push((0,.1,1.02), rz=.12); camera_rig(k); k.pop()
        k.col((0,0,.6), (.84,1.25,1.2))
    k.col((x,(y0+y1)/2,.045), (.75,y1-y0,.09))

def truss(k, a, b, s=.3, mat='steel_alu'):
    """Square lighting truss with diagonal lacing."""
    a, b = np.array(a, float), np.array(b, float); d = b-a; L = np.linalg.norm(d); d /= L; up = np.array([0,0,1.0]) if abs(d[2]) < .9 else np.array([1.0,0,0]); x = norm(np.cross(up, d)); y = np.cross(d, x)
    c = [x*s/2*i + y*s/2*j for i, j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    for q in c: k.cyl(mat, a+q, b+q, .024, 8, seg=1.5)
    n = max(2, int(round(L/.5)))
    for f in range(4):
        p, q = c[f], c[(f+1)%4]
        for i in range(n): t0, t1 = L*i/n, L*(i+1)/n; u, v = (p,q) if i % 2 else (q,p); k.cyl(mat, a+u+d*t0, a+v+d*t1, .010, 5, seg=9)

def greenhouse(k):
    """The hall's showpiece: long troughs of singing bells under a borrowed hotel moon. y 11..16, clear floor in front."""
    rnd = random.Random(21); from kit import rotz as RZ
    def bell(x, y, z, m, s=1.0): k.lathe(m, [(0,.034*s),(.014*s,.032*s),(.027*s,.018*s),(.033*s,-.018*s),(.047*s,-.042*s),(.03*s,-.030*s),(0,.018*s)], 10, (x,y,z), crease=1.5)
    for row, (y, z) in enumerate(((14.9,1.15),(13.4,.62))):
        for x0 in (-3.2,1.3,5.8):
            k.box('wood_dark', (x0+2.1,y,z-.14), (4.2,.72,.06), b=.01); [k.box('wood_dark', (x0+2.1,y+s*.34,z-.02), (4.2,.05,.26), b=.01) for s in (-1,1)]; [k.box('wood_dark', (x0+q*4.2,y,z-.02), (.05,.72,.26), b=.01) for q in (0,1)]; k.box('soil', (x0+2.1,y,z+.02), (4.1,.62,.08), b=.01, seg=.5)
            [k.box('steel_dark', (x0+.15+q*3.9,y+s*.28,(z-.17)/2), (.05,.05,z-.17)) for q in (0,1) for s in (-1,1)]; k.col((x0+2.1,y,z/2+.1), (4.3,.8,z+.2))
            for i in range(17):
                x = x0+.2+i*.24+rnd.uniform(-.05,.05); yy = y+rnd.uniform(-.2,.2); h = rnd.uniform(.42,.85); m = ('bell_b','bell_a','bell_c')[int((x0+3.2)/4.5+.1)] if rnd.random() < .82 else rnd.choice(('bell_a','bell_b','bell_c')); a = rnd.random()*6.28; r = rnd.uniform(.06,.15); c, s = math.cos(a), math.sin(a)
                k.sweep('leaf', smooth([(x,yy,z+.05),(x+c*.02,yy+s*.02,z+h*.6),(x+c*r*.7,yy+s*r*.7,z+h),(x+c*r,yy+s*r,z+h-.05)],4), .008, 5); bell(x+c*r, yy+s*r, z+h-.09, m, rnd.uniform(.9,1.5))
                for q in range(4):
                    b = a+q*1.6; L = rnd.uniform(.16,.28); d = np.array([math.cos(b),math.sin(b),0]); sd = np.array([-d[1],d[0],0])*.032; p = np.array([x,yy,z+.05]); k.emit('leaf', [p,p+d*L*.5+sd+[0,0,L*.5],p+d*L,p+d*L*.5-sd+[0,0,L*.5]], [(0,0,1)]*4, [(.5,0),(1,.5),(.5,1),(0,.5)], [(0,1,2,3)])
    # the moon off the roof of the Pensión, hung on chains from a truss
    z = 6.6; truss(k, (-2.2,11.6,z), (10.2,11.6,z)); [k.cyl('steel_galv', (x,11.6,z+.2), (x,11.6,roof_z(11.6)-.3), .007, 5) for x in (-2.2,4,10.2)]
    A = np.linspace(math.pi*.32, math.pi*1.68, 48); B = np.linspace(math.pi*.41, math.pi*1.59, 40); c = (4.4,11.5,4.55); [k.sweep('emis_moon', [(c[0]+math.cos(a)*1.45*q+o,c[1],c[2]+math.sin(a)*1.45*w) for a in P], .045, 10) for P,q,w,o in ((A,1,1,0),(B,.86,.98,.72))]
    k.sweep('steel_black', [(c[0]+math.cos(a)*1.45,c[1]+.08,c[2]+math.sin(a)*1.45) for a in A], .03, 8); [k.cyl('steel_galv', (c[0]+q,c[1]+.05,c[2]+1.36), (c[0]+q,c[1]+.05,z-.1), .008, 5) for q in (-.45,.35)]
    with k.at(4.2,16.55,3.2): k.box('steel_black', (0,0,0), (4.2,.1,.72), b=.02); decal(k, 'hotel', (0,-.052,0), 3.2)
    for x in (-1.4,2.2,6.2,9.4):                    # work lamps on the truss
        p = np.array([x,11.6,z-.48]); d = np.array([x*.7+1,7.0,0])-p; yaw = math.atan2(-d[0],d[1]); pit = math.atan2(d[2],math.hypot(d[0],d[1])); k.box('steel_black',(x,11.6,z-.17),(.05,.08,.1)); k.push(p, rz=yaw); k.push((0,0,0), rx=pit); k.push((0,0,0), ry=math.pi); fresnel(k, .14, True); k.pop(); k.pop(); k.pop()
    # velvet hung between the columns, to keep the glow off the windows
    for x0, w in ((-7.6,3.6),(10.6,5.2)):
        V, N, U, F = [], [], [], []; n = int(w/.09)
        for j in range(7):
            for i in range(n+1): a = i*.95; V.append((x0+i*w/n,16.35+math.sin(a)*(.05+.03*j/6),5.2-j*.85)); N.append(norm((math.cos(a)*.8,-1,0))); U.append((i*w/n*1.4,j*.85))
        for j in range(6):
            for i in range(n): q = j*(n+1)+i; F.append((q+n+1,q+n+2,q+1,q))
        k.emit('fabric_accent', V, N, U, F); k.cyl('steel_galv', (x0-.1,16.35,5.24), (x0+w+.1,16.35,5.24), .03, 10); k.col((x0+w/2,16.4,2.5), (w,.3,5))

def comfort(k):
    """A living room somebody unpacked in the middle of a warehouse, plus tables of glassware."""
    with k.at(-4.6,-1.9,0,rz=math.radians(-150)):
        k.box('leather',(0,-.42,.27),(2.1,.86,.28),b=.05); k.box('leather',(0,-.02,.66),(2.1,.24,.62),b=.08); [k.box('leather',(s*1.0,-.42,.46),(.22,.88,.42),b=.08) for s in (-1,1)]; [k.box('leather',(s*.45,-.50,.46),(.86,.70,.16),b=.06) for s in (-1,1)]; k.col((0,-.3,.45),(2.2,1.0,.9))
        k.box('fabric_mat',(0,-1.6,.006),(3.2,2.4,.012),b=.003); k.box('wood_dark',(0,-1.75,.36),(1.2,.6,.05),b=.012); [k.box('wood_dark',(sx*.52,-1.75+sy*.24,.17),(.05,.05,.34)) for sx in (-1,1) for sy in (-1,1)]; k.box('paper',(.2,-1.7,.392),(.3,.21,.012),b=.002); k.lathe('glaze',[(0,.385),(.032,.385),(.036,.47),(.031,.47),(.028,.395),(0,.395)],18,(-.25,-1.65,0)); k.col((0,-1.75,.2),(1.2,.6,.4))
        k.cyl('brass',(1.5,-.2,.02),(1.5,-.2,1.62),.014,10); k.lathe('brass',[(0,0),(.16,0),(.16,.02),(0,.035)],22,(1.5,-.2,0)); k.lathe('fabric_white',[(.13,1.86),(.24,1.54),(.236,1.54),(.126,1.86)],24,(1.5,-.2,0)); k.lathe('emis_warm',[(0,1.60),(.04,1.64),(.04,1.7),(0,1.74)],12,(1.5,-.2,0)); k.col((1.5,-.2,.8),(.2,.2,1.6))
    for i,(x,y) in enumerate(((11.6,1.2),(11.6,-1.0))):
        k.box('wood_plank',(x,y,.80),(.9,2.0,.05),b=.008); [k.box('steel_dark',(x+sx*.38,y+sy*.9,.39),(.05,.05,.78)) for sx in (-1,1) for sy in (-1,1)]; rnd = random.Random(i+2); k.col((x,y,.45),(.9,2.0,.9))
        for q in range(16): r = rnd.uniform(.03,.06); h = rnd.uniform(.1,.24); m = rnd.choice(('glass_dark','glaze','bell_a','glass_dark','bell_b','glass_dark','bell_c')); p = (x-.3+(q%4)*.2,y-.8+(q//4)*.5+rnd.uniform(-.08,.08),.825); k.lathe(m,[(0,0),(r,0),(r,h*.7),(r*.4,h*.85),(r*.4,h),(0,h)],14,p,crease=.9); k.lathe('leather',[(0,h),(r*.42,h),(r*.42,h+.025),(0,h+.025)],10,p)

def stunt_zone(k):
    # kicker ramp, 5.2 m run to 1.5 m, open timber/steel sides
    with k.at(5.0,-12.4,0):
        L, H, W = 5.2, 1.5, 2.8; n = 14; pr = []
        for i in range(n+1): t = i/n; pr.append((L*t, H*t**1.35))
        for i in range(n):
            a, b = pr[i], pr[i+1]; an = math.atan2(b[1]-a[1], b[0]-a[0]); d = math.hypot(b[0]-a[0],b[1]-a[1]); c = ((a[0]+b[0])/2,0,(a[1]+b[1])/2)
            k.box('ramp_deck', c, (d+.004,W,.036), R=roty(-an), b=.003)
            q = (c[0]+math.sin(an)*.1,0,c[2]-math.cos(an)*.1+.018); k.col(q, (d+.03,W,.2), R=roty(-an), tag='ramp')
            for sy in (-1,1): k.box('paint_accent', (c[0],sy*(W/2+.01),c[2]-.05), (d+.01,.05,.14), R=roty(-an), b=.004)
            if i % 2 == 1:
                for sy in (-1,1): k.box('steel_dark', (b[0],sy*(W/2-.05),b[1]/2-.02), (.06,.06,max(.05,b[1]-.05)))
                k.box('steel_dark', (b[0],0,.03), (.05,W-.1,.05)); 
        for sy in (-1,1):
            k.box('steel_dark', (L/2,sy*(W/2-.05),.03), (L,.06,.06))
            for i in (5,9): k.beam('steel_dark', (pr[i][0],sy*(W/2-.05),.05), (pr[i+4][0],sy*(W/2-.05),pr[i+4][1]-.06), .045, .045)
        k.box('steel_dark', (L-.02,0,H-.12), (.05,W,.2)); decal(k, 'chevrons', (L+.008,0,.95), 2.5, (0,1,0), off=.0)
        k.box('steel_black',(L-.02,0,.95),(.03,W,.62)); k.col((L-.1,0,H/2-.1),(.2,W,H-.25))
    # scaffold tower with stairs and jump platform (deck 4.2 m)
    tx, ty, W, D, H = 21.4, -8.2, 3.0, 2.4, 4.2
    P = [(tx+sx*W/2, ty+sy*D/2) for sx, sy in ((-1,-1),(1,-1),(1,1),(-1,1))]; m = 'steel_galv'
    for x, y in P: k.cyl(m, (x,y,.04), (x,y,H+1.15), .024, 10, seg=.7); k.box('steel_dark', (x,y,.015), (.16,.16,.03)); k.col((x,y,H/2),(.08,.08,H)); [k.cyl('steel_dark', (x,y,z-.04), (x,y,z+.04), .04, 10) for z in (.2,2.1,4.05)]
    for z in (.2, 2.1, 4.05):
        for i in range(4): a, b = P[i], P[(i+1)%4]; k.cyl(m, (*a,z), (*b,z), .022, 8)
    for z0, z1 in ((.2,2.1),(2.1,4.05)): k.cyl(m, (*P[1],z0), (*P[2],z1), .02, 8); k.cyl(m, (*P[2],z0), (*P[3],z1), .02, 8); k.cyl(m, (*P[1],z1),(*P[2],z0),.02,8)
    for i in range(10): k.box('wood_plank', (tx-W/2+.16+i*.298,ty,H-.02), (.285,D+.16,.04), b=.004)
    k.col((tx,ty,H-.05), (W+.05,D+.16,.1), tag='deck')
    for z in (H+.5,H+1.05): k.cyl(m, (*P[1],z), (*P[2],z), .022, 8); k.cyl(m, (*P[2],z), (*P[3],z), .022, 8)
    k.box('wood_plank', (tx+W/2,ty,H+.09), (.03,D,.16)); k.box('wood_plank', (tx,ty+D/2,H+.09), (W,.03,.16))
    k.col((tx+W/2,ty,H+.6),(.06,D,1.2)); k.col((tx,ty+D/2,H+.6),(W,.06,1.2))
    for i in range(3): k.box('paint_accent', (tx-W/2+.02,ty-D/2+.45+i*.75,H+.003), (.12,.4,.006), b=.001)
    # stairs along the south side, climbing towards -x
    sx0, sx1, sy = tx+W/2+2.55, tx-W/2+1.2, ty-D/2-.55; sx0 = min(sx0, 25.4); run = sx0-sx1; ns = 17
    an = math.atan2(H, run)
    for s in (-.42,.42): k.beam('steel_dark', (sx0,sy+s,.05), (sx1,sy+s,H-.05), .04, .2); k.cyl(m, (sx0-.1,sy+s,1.0), (sx1,sy+s,H+1.0), .02, 8)
    for s in (-.42,.42):
        for t in np.linspace(.03,1,6): x = sx0+(sx1-sx0)*t; k.cyl(m, (x,sy+s,H*t), (x,sy+s,H*t+1.0), .014, 8)
    for i in range(ns): t = (i+.8)/ns; k.box('steel_grate', (sx0+(sx1-sx0)*t,sy,H*t-.03), (.27,.82,.03), b=.003)
    k.col(((sx0+sx1)/2+math.sin(an)*-.0,sy,H/2-.1), (math.hypot(H,run)+.1,.84,.12), R=roty(an), tag='stairs')
    for s in (-.46,.46): k.col(((sx0+sx1)/2-.62*math.cos(an),sy+s,H/2+.55+.62*math.sin(an)), (math.hypot(H,run)-1.24,.05,1.0), R=roty(an))     # stops short of the bottom: the foot is boxed in by the wall and has to be entered from the side
    k.box('wood_plank', (sx1-.55,sy,H-.02), (1.12,.95,.04)); k.col((sx1-.55,sy,H-.05),(1.12,1.0,.1),tag='deck')
    k.cyl(m, (sx1-1.1,sy-.45,.04), (sx1-1.1,sy-.45,H+1.05), .024, 10); k.cyl(m, (sx1,sy-.45,.04), (sx1,sy-.45,H+1.05), .024, 10); k.cyl(m, (sx1-1.1,sy-.45,H+1.0),(sx1,sy-.45,H+1.0),.022,8); k.cyl(m,(sx1-1.1,sy-.45,H+1.0),(sx1-1.1,sy+.4,H+1.0),.022,8)
    k.col((sx1-.55,sy-.48,H+.6),(1.12,.05,1.2)); k.col((sx1-1.12,sy,H+.6),(.05,1.0,1.2))
    decal(k, 'height', (tx-W/2-.03,ty,3.86), .9, (0,-1,0), off=.01); k.box('paint_white', (tx-W/2-.02,ty,3.86), (.012,.94,.26))
    # low concrete barriers framing the drive lane
    for i, (x, y, r) in enumerate(((12.0,-15.3,0),(14.2,-15.35,.03),(21.6,-15.3,-.02),(23.8,-15.2,.04))):
        with k.at(x,y,0,r): 
            k.push((-1.0,0,0),R=np.array([[0,0,1.0],[1,0,0],[0,1,0]])); k.prism('concrete', [(-.3,0),(.3,0),(.3,.08),(.16,.32),(.1,.85),(-.1,.85),(-.16,.32),(-.3,.08)], 2.0); k.pop(); k.col((0,0,.42),(2,.4,.85)); 
            for s in (-1,1): decal(k,'chevrons',(0,-.135 if s<0 else .135,.6),1.6,(-s,0,0) if s>0 else (1,0,0),(0,.12*-s*-1,1),off=.012) if False else None
    # wall of hung harnesses, ropes, helmets
    with k.at(X-.12,-2.0,0,rz=-math.pi/2):
        k.box('wood_ply', (0,-.02,1.65), (3.4,.03,1.3), b=.004)
        for i in range(7):
            x = -1.45+i*.48; k.cyl('steel_galv', (x,-.03,2.05), (x,-.14,2.08), .008, 6)
            if i % 2 == 0:
                for t in range(5): k.sweep('fabric_accent' if i == 2 else 'canvas_rope', [(x+math.cos(a)*(.11+.006*t),-.08-.012*t,1.78+math.sin(a)*(.27+.012*t)) for a in np.linspace(0,2*math.pi,22,endpoint=False)], .009, 6, closed=True)
            else:
                k.lathe('paint_white' if i == 3 else 'plastic_black', [(0,.13),(.06,.12),(.105,.07),(.12,0),(.118,-.07),(.1,-.1)], 20, (x,-.17,1.95), crease=1.5)
        k.col((0,-.05,1.65),(3.4,.1,1.3))
    k.box('wood_pine',(X-.45,-2,.45),(.4,3.2,.05)); [k.box('steel_dark',(X-.45,-2+s*1.4,.21),(.36,.05,.42)) for s in(-1,0,1)]; k.col((X-.45,-2,.24),(.42,3.2,.48))

def tyre(k, c, axis=2, r=.33, w=.22, rim=False):
    p = [(r*.62,-w*.42),(r*.72,-w*.5),(r*.9,-w*.48),(r*.985,-w*.38),(r,-w*.2),(r,w*.2),(r*.985,w*.38),(r*.9,w*.48),(r*.72,w*.5),(r*.62,w*.42),(r*.6,w*.3),(r*.6,-w*.3),(r*.62,-w*.42)]
    k.lathe('rubber_tyre', p, 28, c, axis, crease=.9)
    if rim: k.lathe('steel_alu', [(r*.61,-w*.4),(r*.55,-w*.3),(r*.5,-w*.05),(r*.2,.0),(0,.02)][::-1], 28, c, axis, crease=.5)

def vehicle_area(k):
    # roller door: curtain two thirds down, housing, guides, bright apron outside
    y = -Y; x0, x1, top, open_ = -23, -17, 5.0, 2.3
    n = int((top-open_)/.095)
    for i in range(n):
        z = open_+.05+i*.095; k.sweep('steel_slat', [(x0+.05,y+.07,z),(x0+2,y+.07,z),(x0+4,y+.07,z),(x1-.05,y+.07,z)], .05, 8, caps=False)
    k.box('steel_dark', (-20,y+.09,open_), (6,.12,.12)); k.box('paint_accent', (-20,y+.155,open_), (5.9,.006,.05), b=.001); k.box('steel_dark', (-20,y+.28,top+.12), (6.5,.6,.55), b=.02)
    for x in (x0,x1): k.box('steel_dark', (x,y+.1,top/2), (.16,.22,top)); k.box('paint_accent', (x+(.0),y+.215,.8), (.17,.012,1.6))
    k.box('steel_galv', (x1+.55,y+.4,4.9), (.4,.4,.5)); k.sweep('steel_galv', [(x1+.5,y+.35,z) for z in np.arange(1.0,4.8,.5)], .006, 5); k.sweep('steel_galv', [(x1+.6,y+.35,z) for z in np.arange(1.0,4.8,.5)], .006, 5)
    k.grp = 'lm'; k.sheet('apron', (x0-2,y-7,-.01), (12,0,0), (0,7,0)); k.grp = 'vc'
    k.sheet('sky_out', (x0-10,y-7,-1), (24,0,0), (0,0,8), 6, 4)
    covered_car(k, -13.2, -11.6, math.radians(74))
    # tyre rack
    with k.at(-24.6,-12.6,0,rz=math.pi/2):
        for x in (-1.5,1.5):
            for yy in (-.25,.25): k.box('steel_dark', (x,yy,1.2), (.05,.05,2.4))
        for z in (.35,1.12,1.9):
            for yy in (-.2,.2): k.cyl('steel_dark', (-1.5,yy,z), (1.5,yy,z), .022, 8)
            for i in range(11):
                if random.random() < .9: tyre(k, (-1.32+i*.265,0,z+.29), 0, .33, .22, rim=random.random() < .35)
        k.col((0,0,1.2),(3.1,.7,2.4))
    # tool chests + bench
    with k.at(-24.9,-7.6,0,rz=math.pi/2):
        for bx, m in ((-1.0,'paint_accent'),(1.0,'steel_black')):
            k.box(m, (bx,0,.55), (.95,.5,.88), b=.015); k.box('rubber', (bx,0,1.0), (.97,.52,.03))
            for i in range(6): k.box(m, (bx,-.257,.2+i*.135), (.87,.02,.12), b=.006); k.box('steel_galv', (bx,-.275,.235+i*.135), (.8,.016,.014), b=.003)
            for sx in (-1,1):
                for sy in (-1,1): k.cyl('rubber', (bx+sx*.38-.02,sy*.18,.06), (bx+sx*.38+.02,sy*.18,.06), .06, 12)
        k.col((-1.0,0,.52),(.97,.55,1.04)); k.col((1.0,0,.52),(.97,.55,1.04))
        k.box('steel_dark', (0,.24,1.85), (3.2,.03,1.1), b=.004)       # pegboard with tools
        for i in range(16):
            x = -1.45+i*.19; h = .16+.2*random.random(); k.cyl('steel_galv', (x,.215,2.25), (x,.215,2.25-h), .011, 6); k.lathe('steel_galv', [(.012,-.012),(.026,-.01),(.026,.01),(.012,.012)], 10, (x,.215,2.25-h), 1)
            if i % 3 == 0: k.cyl('paint_accent', (x,.21,1.7), (x,.21,1.55), .016, 8); k.cyl('steel_galv', (x,.21,1.55), (x,.21,1.42), .005, 5)
        k.cyl('steel_galv', (-.8,.05,1.02), (-.8,.05,1.3), .07, 14)
    # two-post lift
    for x in (-21.85,-18.15):
        s = 1 if x < -20 else -1
        k.box('paint_grey', (x,-8.6,1.9), (.3,.34,3.8), b=.02); k.box('steel_dark', (x,-8.6,.02), (.7,.8,.04)); k.box('paint_accent', (x+s*.17,-8.6,.42), (.12,.3,.5), b=.02); k.col((x,-8.6,1.9),(.32,.36,3.8))
        for sy in (-1,1): k.beam('steel_dark', (x+s*.2,-8.6+sy*.05,.2), (x+s*1.0,-8.6+sy*1.05,.2), .1, .07); k.cyl('rubber', (x+s*1.0,-8.6+sy*1.05,.2), (x+s*1.0,-8.6+sy*1.05,.28), .06, 12)
    k.box('paint_grey', (-20,-8.6,3.85), (4.0,.24,.16), b=.02); decal(k, 'bay2', (-20,-8.73,3.85), .9, (1,0,0), off=.012)
    # jerrycans, jack, loose tyres, oil drums
    for i in range(3):
        with k.at(-10.6+i*.24,-15.9,0,.05*i): k.box('paint_accent' if i == 1 else 'steel_dark', (0,0,.23), (.16,.34,.44), b=.03); [k.box('steel_dark',(0,-.06+j*.06,.49),(.014,.014,.07)) for j in range(3)]; k.box('steel_dark',(0,0,.525),(.016,.16,.016)); k.lathe('steel_dark',[(.03,0),(.03,.05),(0,.05)],10,(0,.13,.45))
    k.col((-10.36,-15.9,.25),(.7,.36,.5))
    for i in range(4): tyre(k, (-24.9+.03*(i%2),-16.0+.02*i,.11+i*.22), 2, .33, .22)
    k.col((-24.9,-16.0,.44),(.6,.6,.88))

def covered_car(k, x, y, rz):
    import os; d = np.load(os.path.join(os.path.dirname(__file__), 'data/carcover.npz'))
    with k.at(x, y, 0, rz):
        k.emit('car_cover', d['v'], d['n'], d['uv'], [tuple(q) for q in d['f']])
        for sx in (-1.38, 1.4):
            for sy in (-.76, .76): tyre(k, (sx, sy, .33), 1, .33, .22, rim=True)
        k.col((0,0,.5), (4.6,2.0,1.0)); k.col((.4,0,1.15), (2.2,1.5,.5))

def rack(k, x, y, rz, bays=2, seed=0):
    rnd = random.Random(seed); W, D, H = 2.7, .95, 4.4
    with k.at(x,y,0,rz):
        for b in range(bays+1):
            px = -bays*W/2+b*W
            for sy in (-1,1): k.box('steel_dark', (px,sy*D/2,H/2), (.08,.07,H)); k.box('steel_dark', (px,sy*D/2,.01), (.14,.12,.02)); 
            for i in range(6): z = .25+i*.72; k.beam('steel_dark', (px,-D/2,z), (px,D/2,z+(.6 if i%2 else 0)+(0 if i%2 else .6)*0+.0), .03, .03); k.beam('steel_dark',(px,(-1)**i*D/2,z),(px,-(-1)**i*D/2,z+.66),.03,.03)
            k.box('paint_accent', (px,-D/2-.05,.3), (.12,.04,.55), b=.01)
        for b in range(bays):
            cx = -bays*W/2+(b+.5)*W
            for z in (.18,1.55,2.95):
                for sy in (-1,1): k.box('paint_accent', (cx,sy*D/2,z), (W-.08,.05,.11), b=.006)
                k.box('wood_ply', (cx,0,z+.065), (W-.1,D-.02,.025), b=.003)
                x = cx-W/2+.16
                while x < cx+W/2-.45:
                    t = rnd.random(); zz = z+.078
                    if t < .38:
                        w = rnd.uniform(.38,.62); h = rnd.uniform(.28,.6); carton(k, x+w/2, rnd.uniform(-.1,.06), zz, w, rnd.uniform(.4,.6), h, rnd.uniform(-.06,.06), rnd)
                        if h < .42 and rnd.random() < .6: carton(k, x+w/2+.02, 0, zz+h, w*.8, .4, .25, rnd.uniform(-.2,.2), rnd)
                    elif t < .55:
                        w = .6; k.push((x+w/2,0,zz),rz=rnd.uniform(-.05,.05)); k.box('case_black',(0,0,.17),(w,.42,.34),b=.01); [k.box('steel_galv',(sx*.18,-.215,.22),(.07,.014,.09)) for sx in(-1,1)]; k.box('steel_galv',(0,-.213,.12),(.14,.012,.02)); k.pop()
                    elif t < .72:
                        w = .42
                        for i in range(2):
                            for j in range(2): k.lathe('steel_galv' if (i+j)%2 else 'paint_white', [(0,0),(.095,0),(.095,.2),(.1,.205),(.1,.215),(.085,.215),(.085,.2),(0,.2)], 16, (x+.1+i*.21,-.25+j*.22,zz))
                    elif t < .86:
                        w = .7
                        for i in range(3): k.lathe('canvas_rope', [(.06,-.0),(.2,0),(.2,.07),(.06,.07)], 16, (x+.3,-.05,zz+i*.075), crease=.3)
                    else:
                        w = .62; k.push((x+w/2,0,zz)); k.box('plastic_grey',(0,0,.13),(w-.04,.44,.26),b=.02); k.box('plastic_grey',(0,0,.27),(w,.47,.03),b=.01); k.pop()
                    x += w+rnd.uniform(.05,.25)
        k.col((0,0,H/2),(bays*W+.1,D+.12,H))

def carton(k, x, y, z, w, d, h, rz, rnd):
    with k.at(x,y,z,rz):
        k.box('cardboard', (0,0,h/2), (w,d,h), b=.006); k.box('tape', (0,0,h+.0005), (.055,d+.002,.003), b=.001); k.box('tape', (0,-d/2-.0005,h-.06), (.055,.003,.12), b=.001)
        if rnd.random() < .6: decal(k, rnd.choice(['box_fragile','box_props','box_up']), (0,-d/2,h*.45), min(w*.6,.3), (1,0,0), off=.003)

def props_storage(k):
    rack(k, -25.2, 8.6, math.pi/2, 4, 1); rack(k, -20.6, 9.2, math.pi/2, 3, 2); rack(k, -20.6+1.05, 9.2, -math.pi/2, 3, 3)
    # boards leaning on the north wall, columns, a rolled backdrop, plants of timber
    for i in range(6):
        k.box('wood_ply' if i % 2 else 'set_render', (-13.6+i*.12,16.25-.09*i,1.95), (3.0,.05,3.8), R=rotz(.02*i) @ rotx(-.16), b=.004)
    k.col((-13.3,16.0,1.9),(3.6,1.2,3.8))
    for i in range(9): k.cyl('steel_galv' if i % 3 else 'wood_pine', (-16.8+i*.08,16.7-.03*(i%3),.02), (-16.7+i*.09,16.85,3.4+.2*(i%4)), .024 if i%3 else .035, 8)
    for x, h in ((-10.4,3.4),(-9.4,2.7)):       # polystyrene classical columns
        k.lathe('plaster', [(.34,0),(.34,.12),(.3,.14),(.3,.2),(.25,.24),(.235,h*.5),(.21,h-.3),(.25,h-.24),(.3,h-.12),(.32,h-.1),(.32,h),(0,h)], 28, (x,15.4,0)); k.col((x,15.4,h/2),(.5,.5,h))
    # sheets on a frame: what the neighbours see when the big door opens
    with k.at(-8.6,11.2,0,rz=math.radians(62)):
        W, H = 4.6, 3.6
        for a, b in (((-W/2,0,.3),(-W/2,0,H)),((W/2,0,.3),(W/2,0,H)),((-W/2,0,H),(W/2,0,H)),((-W/2,0,.3),(W/2,0,.3))): k.cyl('steel_alu', a, b, .025, 10)
        k.grp='lm'; k.sheet('fabric_white', (-W/2+.08,-.005,.38), (W-.16,0,0), (0,0,H-.46), 1, 1); k.sheet('fabric_white', (W/2-.08,.005,.38), (-W+.16,0,0), (0,0,H-.46), 1, 1); k.grp='vc'
        for i in range(12):
            for z in (.34,H-.04): k.cyl('canvas_black', (-W/2+.2+i*(W-.4)/11,0,z-.03), (-W/2+.2+i*(W-.4)/11,0,z+.04), .006, 5)
        for sx in (-W/2,W/2): k.beam('steel_alu', (sx,0,2.2), (sx,-.9,.1), .035, .035); k.beam('steel_alu', (sx,0,2.2), (sx,.9,.1), .035, .035); k.box('steel_alu',(sx,0,.09),(.05,1.9,.05)); [k.cyl('rubber',(sx-.02,s*.88,.05),(sx+.02,s*.88,.05),.05,10) for s in(-1,1)]
        k.col((0,0,H/2),(W,.12,H))
    # workbench with saw horses
    with k.at(-14.6,5.2,0,.06):
        k.box('wood_ply',(0,0,.86),(2.4,1.1,.036)); [k.beam('wood_pine',(sx*.85+q*.18,sy*.4,.84),(sx*.85+q*.3,sy*.5,.0),.045,.09) for sx in(-1,1) for sy in(-1,1) for q in(-1,1)]; [k.box('wood_pine',(sx*.85,0,.81),(.09,1.1,.06)) for sx in(-1,1)]
        k.box('wood_pine',(.3,.2,.9),(1.7,.09,.045),R=rotz(.1)); k.box('wood_pine',(.2,.35,.9),(1.5,.09,.045),R=rotz(-.05)); k.box('paint_accent',(-.8,-.1,.97),(.2,.3,.18),b=.03); k.box('steel_black',(-.8,-.3,.94),(.07,.2,.07),b=.02); k.lathe('plaster',[(0,0),(.09,0),(.1,.2),(.1,.22),(0,.22)],14,(.9,-.3,.88))
        k.col((0,0,.45),(2.4,1.1,.9))

def control_room(k):
    """Mezzanine box with a glazed front at z 3.3, stairs along the east wall, workshop lounge below."""
    x0, x1, y0, y1, z = 17.2, X, 5.6, Y, 3.3
    for x in (x0+.15,21.6,x1-.2):
        for y in (y0+.15,11.3,y1-.3): hbeam(k,'steel_dark',(x,y,.02),(x,y,z-.3),.2,.2,.014); k.col((x,y,1.5),(.2,.2,3.0)); k.box('steel_dark',(x,y,.02),(.34,.34,.025))
    for y in (y0+.15,11.3,y1-.3): hbeam(k,'steel_dark',(x0,y,z-.18),(x1,y,z-.18),.16,.28)
    for x in (x0+.1,21.6,x1-.15): hbeam(k,'steel_dark',(x,y0,z-.18),(x,y1,z-.18),.16,.28)
    k.grp='lm'; k.box('wood_ply',((x0+x1)/2,(y0+y1)/2,z),(x1-x0,y1-y0,.05),b=.004); k.box('carpet',((x0+x1)/2,(y0+y1)/2,z+.03),(x1-x0-.1,y1-y0-.1,.02),b=.002); k.grp='vc'
    k.col(((x0+x1)/2,(y0+y1)/2,z-.06),(x1-x0,y1-y0,.2),tag='deck'); k.box('steel_dark',(x0,(y0+y1)/2,z-.02),(.03,y1-y0,.34)); k.box('steel_dark',((x0+x1)/2,y0,z-.02),(x1-x0,.03,.34)); decal(k,'control',(20.0,y0-.02,z-.02),2.1,(1,0,0),off=.01)
    h = 2.9; zt = z+h
    k.grp='lm'
    k.sheet('panel_int',(x0,y1,z),(0,-(y1-y0),0),(0,0,.95)); k.sheet('panel_int',(x0+.08,y0,z),(0,y1-y0,0),(0,0,.95)); 
    for nm, a, b in (('panel_int',(x0,y0,z),(6.4,0,0)),): k.sheet(nm,a,b,(0,0,.95)); k.sheet(nm,(x0+6.4,y0+.08,z),(-6.4,0,0),(0,0,.95))
    k.box('panel_int',((x0+x1)/2,(y0+y1)/2,zt+.05),(x1-x0,y1-y0,.1),b=.01); k.sheet('panel_int',(x1-.05,y1,z),(0,y0-y1,0),(0,0,h)) ; k.sheet('panel_int',(x0,y1-.05,z),(x1-x0,0,0),(0,0,h)); k.grp='vc'
    # window frames: west and south
    for i in range(7): y = y0+(y1-y0)*i/6; k.box('steel_black',(x0+.04,y,z+h/2),(.07,.06,h))
    for i in range(5): x = x0+6.4*i/4; k.box('steel_black',(x,y0+.04,z+h/2),(.06,.07,h))
    for zz in (z+.95,zt): k.box('steel_black',(x0+.04,(y0+y1)/2,zz),(.08,y1-y0,.06)); k.box('steel_black',((x0+x1)/2 if zz>5 else x0+3.2,y0+.04,zz),(x1-x0 if zz>5 else 6.4,.08,.06))
    k.sheet('glass_clear',(x0+.04,y1,z+.95),(0,-(y1-y0),0),(0,0,h-.95),6,1); k.sheet('glass_clear',(x0,y0+.04,z+.95),(6.4,0,0),(0,0,h-.95),4,1)
    k.col((x0+.04,(y0+y1)/2,z+h/2),(.1,y1-y0,h)); k.col((x0+3.2,y0+.04,z+h/2),(6.4,.1,h))
    k.box('steel_black',(x0+6.45,y0+.04,z+h/2),(.08,.1,h)); k.box('steel_black',(x1-.08,y0+.04,z+h/2),(.08,.1,h))
    # desk with monitor wall
    with k.at(x0+1.0,11.4,z+.04,rz=math.pi/2):
        k.box('wood_dark',(0,0,.74),(7.2,.8,.04)); [k.box('steel_black',(x,.0,.36),(.05,.7,.72)) for x in np.linspace(-3.4,3.4,5)]
        for i, s in enumerate(('screen_a','screen_c','screen_b','screen_a','screen_c')): k.push((-2.6+i*1.25,.24,1.12),rz=.0); monitor(k,1.0,.56,s); k.pop(); k.box('steel_black',(-2.6+i*1.25,.27,.82),(.05,.05,.3)); k.box('steel_black',(-2.6+i*1.25,.24,.765),(.3,.2,.012))
        for i in range(4): k.box('plastic_black',(-2.2+i*1.4,-.12,.775),(.44,.16,.022),b=.005)
        k.box('plastic_black',(.2,-.05,.8),(.9,.42,.08),R=rotx(.12),b=.01); [k.box('steel_galv',(-.18+i*.075,-.1,.855),(.012,.03,.02)) for i in range(11)]
        k.col((0,0,.6),(7.2,.8,1.2))
    for y in (9.2,11.6,13.6):
        with k.at(x0+2.1,y,z+.04,rz=random.uniform(1.2,1.9)):
            [k.beam('steel_black',(0,0,.08),(math.cos(a)*.3,math.sin(a)*.3,.05),.035,.025) for a in np.arange(5)*1.257]; k.cyl('steel_galv',(0,0,.08),(0,0,.44),.025,10); k.box('canvas_black',(0,0,.48),(.48,.46,.08),b=.03); k.box('canvas_black',(0,.24,.85),(.44,.06,.52),R=rotx(-.12),b=.025); k.box('steel_black',(0,.23,.58),(.06,.03,.25))
        k.col((x0+2.1,y,z+.5),(.5,.5,1))
    k.box('steel_black',(x1-.4,15.2,z+1.0),(.7,.9,2.0),b=.01); k.col((x1-.4,15.2,z+1),(.7,.9,2)); [k.box('plastic_black',(x1-.76,15.2,z+.3+i*.17),(.02,.8,.14)) for i in range(10)]; [k.box('emis_led',(x1-.775,14.95+.06*(i%5),z+.3+i*.17),(.008,.014,.01),b=.001) for i in range(10)]
    for y in (8.5,13.5): k.box('emis_panel',(21.8,y,zt-.02),(1.2,.6,.04))
    # stairs: rise along +y beside the east wall up to the open bay at the south-east corner
    w = 1.5; sx = x1-.95; ya, yb = y0-5.0, y0+.05; ns = 18; run = yb-ya; an = math.atan2(z,run)
    for s in (-w/2,w/2): k.beam('steel_dark',(sx+s,ya,.05),(sx+s,yb,z-.05),.05,.24); k.cyl('steel_galv',(sx+s,ya+.1,1.05),(sx+s,yb,z+1.0),.021,10); [k.cyl('steel_galv',(sx+s,ya+run*t,z*t),(sx+s,ya+run*t,z*t+1.0),.014,8) for t in np.linspace(.03,1,6)]
    for i in range(ns): t=(i+.8)/ns; k.box('steel_grate',(sx,ya+run*t,z*t-.02),(w-.04,.3,.03),b=.003); k.box('paint_accent',(sx,ya+run*t-.145,z*t-.002),(w-.06,.02,.008),b=.001)
    k.col((sx,(ya+yb)/2,z/2-.07),(w,math.hypot(run,z)+.1,.12),R=rotx(an),tag='stairs')
    for s in (-w/2-.03,w/2+.03): k.col((sx+s,(ya+yb)/2,z/2+.55),(.05,math.hypot(run,z),1.0),R=rotx(an))
    k.cyl('steel_galv',(x0+6.5,y0+.04,z+1.0),(x0+7.05,y0+.04,z+1.0),.021,8)
    # lounge under the mezzanine: notice board, lockers, kettle bench
    for i in range(6): k.box('paint_grey',(X-.35,9.6+i*.42,.95),(.5,.41,1.9),b=.008); k.box('steel_black',(X-.61,9.72+i*.42,1.0),(.012,.02,.12)); [k.box('steel_dark',(X-.604,9.6+i*.42,1.62+j*.05),(.006,.24,.012),b=.001) for j in range(4)]
    k.col((X-.35,10.65,.95),(.5,2.52,1.9))
    k.box('wood_ply',(21.0,Y-.1,1.6),(2.6,.04,1.2)); [decal(k,n,(x,Y-.125,zz),w,(1,0,0),off=.004) for n,x,zz,w in (('call_sheet',20.1,1.62,.42),('poster_a',20.75,1.62,.6),('poster_b',21.5,1.6,.6))]
    k.box('emis_panel',(21.6,11.2,z-.36),(1.8,.16,.05)); k.box('emis_panel',(21.6,7.6,z-.36),(1.8,.16,.05)); k.box('steel_black',(21.6,11.2,z-.31),(1.9,.2,.06)); k.box('steel_black',(21.6,7.6,z-.31),(1.9,.2,.06))

def build():
    k = Kit()
    for f in (shell, frames, services, greenhouse, comfort, stunt_zone, vehicle_area, props_storage, control_room): f(k); assert not k.stack, f.__name__
    return k

def dynamic_props():
    """Loose physical props, each modelled about its centre of mass. Returns {name: Kit}."""
    out = {}
    def new(n): out[n] = Kit(); out[n].seg = 9; return out[n]
    for n, (w,d,h) in dict(carton_l=(.62,.62,.62), carton_m=(.6,.42,.42), carton_s=(.42,.32,.3)).items():
        k = new(n); rnd = random.Random(len(n)+int(w*100)); k.push((0,0,-h/2)); k.box('cardboard',(0,0,h/2),(w,d,h),b=.008); k.box('tape',(0,0,h/2),(.06,d+.003,h+.003),b=.001)
        k.box('cardboard_edge',(0,0,h/2),(.004,d+.005,h+.005),b=.0005)
        decal(k,'box_fragile' if n!='carton_m' else 'box_props',(w*.0-.0,-d/2-.002,h*.5),min(.26,w*.5),(1,0,0)); decal(k,'box_up',(0,d/2+.002,h*.5),min(.26,w*.5),(-1,0,0)); k.pop()
    def slats(k, only=None):
        S = .8; P = []
        for f in range(6):
            R = [np.eye(3), rotx(math.pi), rotx(math.pi/2), rotx(-math.pi/2), roty(math.pi/2), roty(-math.pi/2)][f]
            for i in range(5): P.append((R@np.array([0,-S/2+S*(i+.5)/5,S/2-.0]), (S-.02,S/5-.008,.02), R, 'wood_pine'))
            for s in (-1,1): P.append((R@np.array([s*(S/2-.045),0,S/2+.02]), (.085,S+.02,.022), R, 'wood_pine'))
        return P
    k = new('crate')
    for c, s, R, m in slats(k): k.box(m, c, s, R=R, b=.003)
    decal(k,'box_props',(0,-.434,0),.4,(1,0,0),off=.002)
    k = new('slat_a'); k.box('wood_pine',(0,0,0),(.78,.15,.02),b=.003); k = new('slat_b'); k.box('wood_pine',(0,0,0),(.4,.15,.02),b=.003); k = new('slat_c'); k.box('wood_pine',(0,0,0),(.085,.8,.022),b=.003)
    k = new('drum'); r = .285; h = .88
    pr = [(0,-h/2+.012),(r-.02,-h/2+.012),(r-.012,-h/2),(r+.006,-h/2),(r+.008,-h/2+.012),(r,-h/2+.02)]
    for z in (-.15,.15): pr += [(r,z-.03),(r+.012,z-.012),(r+.012,z+.012),(r,z+.03)]
    pr += [(r,h/2-.02),(r+.008,h/2-.012),(r+.006,h/2),(r-.012,h/2),(r-.02,h/2-.012),(0,h/2-.012)]; k.lathe('paint_accent',pr,32); k.lathe('paint_white',[(r+.0015,-.1),(r+.0015,.1)],32); k.cyl('steel_galv',(.17,0,h/2-.012),(.17,0,h/2+.004),.035,14); k.cyl('steel_galv',(-.19,0,h/2-.012),(-.19,0,h/2+.004),.018,10)
    k = new('cone'); k.box('rubber',(0,0,-.35),(.42,.42,.035),b=.012); k.lathe('paint_accent',[(.165,-.335),(.15,-.31),(.121,-.18)],24); k.lathe('paint_white',[(.121,-.18),(.09,-.03)],24); k.lathe('paint_accent',[(.09,-.03),(.07,.07)],24); k.lathe('paint_white',[(.07,.07),(.053,.16)],24); k.lathe('paint_accent',[(.053,.16),(.028,.33),(.02,.345),(0,.345)],24)
    k = new('tyre'); tyre(k,(0,0,0),2,.33,.22)
    k = new('mat'); k.box('fabric_mat',(0,0,0),(2.4,1.4,.34),b=.05)
    for x in (-1.206,1.206): k.box('canvas_black',(x,0,0),(.012,1.3,.05),b=.004)
    for y in (-.706,.706):
        for x in (-.6,.6): k.box('canvas_black',(x,y,.03),(.3,.02,.04),b=.008)
    k = new('barricade')
    for x in (-.7,.7):
        for s in (-1,1): k.beam('steel_galv',(x,s*.28,-.5),(x,s*.02,.5),.04,.04)
        k.beam('steel_galv',(x,-.2,-.2),(x,.2,-.2),.025,.025)
    for z, y in ((.36,.075),(.02,.165)):
        for s in (-1,1):
            k.box('paint_white',(0,s*(y+.03),z),(1.7,.022,.2),b=.004,R=rotx(s*.25)); 
            for i in range(5): k.box('paint_accent',(-.68+i*.34,s*(y+.0425),z),(.16,.003,.197),R=rotx(s*.25),b=.001)
    k = new('case'); k.push((0,0,-.43)); flight_case(k,.8,.55,.72,col=False); k.pop()
    return out

# ---------------------------------------------------------------- lights
# `live` lights are also computed in real time (with shadows), so only their bounce is baked.
def D(az, el): return (-math.cos(el)*math.cos(az), -math.cos(el)*math.sin(az), -math.sin(el))
SUN = dict(type='SUN', dir=(.30,.62,-.80), energy=7.0, color=(1,.93,.82), live=True)
LIVE = [SUN,
  dict(type='SPOT', pos=(-3.4,4.0,6.6), aim=(4.2,12.6,.9), energy=3000, color=(1,.74,.48), size=.62, blend=.55, live=True),
  dict(type='SPOT', pos=(10.4,10.6,6.3), aim=(4.0,6.4,.4), energy=3200, color=(.62,.76,1), size=.8, blend=.6, live=True),
  dict(type='SPOT', pos=(14.2,-3.2,7.9), aim=(16.8,-9.6,.4), energy=4200, color=(1,.86,.68), size=.85, blend=.6, live=True)]
ALB = dict(leaf=(.06,.16,.03), soil=(.03,.02,.013), glaze=(.045,.16,.2), leather=(.17,.075,.03), brass=(.55,.36,.14), paper=(.7,.68,.62), fabric_mat=(.05,.055,.065))
BAKED = [dict(type='AREA', pos=(s,-8.25,roof_z(-8.25)-.1), aim=(s,-8.25+.0,0), size=(2.5,6.2), energy=300, color=(.72,.84,1)) for s in SKY]
BAKED += [dict(type='AREA', pos=((COLS[i]+COLS[i+1])/2, sy*(Y-.2), 6.55), aim=((COLS[i]+COLS[i+1])/2, 0, 4.5), size=(6.6,2.1), energy=135 if sy < 0 else 95, color=(.70,.82,1)) for i in range(6) for sy in (-1,1)]
BAKED += [dict(type='SPOT', pos=(x,y,7.55), aim=(x,y,0), energy=520 if y < 0 else 380, color=(1,.80,.56), size=2.0, blend=.8) for x in (-20,-12,-4,4,12,20) for y in (-13,1.2)]
BAKED += [
  dict(type='AREA', pos=(-20,-16.6,1.15), aim=(-20,-8,.4), size=(5.8,2.2), energy=620, color=(1,.95,.88)),
  dict(type='AREA', pos=(4.4,11.3,4.6), aim=(4.2,6,1.0), size=(2.6,2.4), energy=300, color=(.74,.80,1)),
  *[dict(type='AREA', pos=(x,y,z+1.0), aim=(x,y-.9,z), size=(4.0,.5), energy=e, color=c) for x,c in ((-1.1,(.25,1,.66)),(3.4,(1,.60,.24)),(7.9,(.66,.36,1))) for y,z,e in ((14.9,1.15,46),(13.4,.62,40))], dict(type='POINT', pos=(-5.7,-3.0,1.6), energy=40, color=(1,.72,.42), size=.1),
  
  dict(type='AREA', pos=(21.8,8.5,6.1), aim=(21.8,8.5,0), size=(1.2,.6), energy=70, color=(1,.9,.76)), dict(type='AREA', pos=(21.8,13.5,6.1), aim=(21.8,13.5,0), size=(1.2,.6), energy=70, color=(1,.9,.76)),
  dict(type='AREA', pos=(18.7,11.4,4.7), aim=(21,11.4,4.4), size=(6.0,.5), energy=30, color=(.6,.78,1)),
  dict(type='AREA', pos=(21.6,11.2,2.88), aim=(21.6,11.2,0), size=(1.8,.16), energy=60, color=(1,.88,.72)), dict(type='AREA', pos=(21.6,7.6,2.88), aim=(21.6,7.6,0), size=(1.8,.16), energy=60, color=(1,.88,.72)),
]
