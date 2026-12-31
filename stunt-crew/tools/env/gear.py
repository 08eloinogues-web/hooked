"""Hands-on gear: everything the player turns, fills, pours, plugs in, raises, drives or knocks over.
usage: gear.py <out.glb>. Each kit is modelled about the origin noted beside it. Blender axes; -y is the front."""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(__file__))
import numpy as np, glb, car
from kit import Kit, rotx, roty, rotz, smooth, norm
from warehouse import tyre
G = dict(num=(0,0,512,512), tern=(512,0,512,160), halv=(512,160,512,160), nord=(512,320,512,160), volt=(512,480,160,160), seven=(0,512,300,300), pier=(0,812,300,120),
  thisup=(0,1040,300,300), ship0=(320,1040,600,400), ship1=(940,1040,600,400), ship2=(320,1460,600,400), northgate=(940,1460,900,220), polarity=(940,1700,440,150),
  puri=(0,1870,1000,170), nolight=(1010,1870,1030,84), cerrado=(1010,1960,600,84), ord47=(0,1350,310,500), etqv=(1550,1040,240,160), etqb=(1800,1040,240,160), etqn=(1550,1210,240,160), sym0=(1400,1700,150,150), sym1=(1560,1700,150,150), sym2=(1720,1700,150,150), sym3=(1880,1700,150,150), resona=(1550,1380,490,70), condensa=(1620,1960,420,84),
  alder=(1040,0,640,130), turba=(1040,140,440,210), sob_r=(1040,360,240,300), sob_e=(1290,360,240,300), sob_d=(1540,360,240,300), etqr=(1040,670,240,160), etqe=(1290,670,240,160), etqd=(1040,840,240,160), sevende=(812,640,212,212))
A = 2048                                                         # atlas size in pixels
GR = {n: ((x+1)/A, 1-(y+h-1)/A, (x+w-1)/A, 1-(y+1)/A, h/w) for n,(x,y,w,h) in G.items()}
def label(k, name, c, w, u=(1,0,0), v=(0,0,1), off=.003):
    r = GR[name]; u, v = norm(u), norm(v); h = w*r[4]; o = np.array(c, float)-u*w/2-v*h/2+np.cross(u,v)*off; k.sheet('decal2', o, u*w, v*h, 1, 1, uv=r[:4], grp='vc')

def gear():
    out = {}; rnd = random.Random(4)
    def new(n): k = out[n] = Kit(); k.seg = 9; return k
    k = new('can')                                                # centre of the body; spout to the front
    k.lathe('steel_galv',[(0,-.15),(.125,-.15),(.132,-.14),(.132,.10),(.138,.105),(.138,.115),(.126,.115),(.126,-.135),(0,-.135)],28); k.lathe('steel_galv',[(.1335,-.03),(.1375,-.02),(.1335,-.01)],28)
    k.sweep('steel_galv', smooth([(0,-.125,-.09),(0,-.20,-.05),(0,-.29,.05),(0,-.345,.135)],5), [.026-.0006*i for i in range(16)], 12); k.lathe('steel_galv',[(0,.0),(.05,.012),(.048,.02),(.018,-.045)],18,(0,-.36,.165)); k.beam('steel_galv',(0,-.13,.07),(0,-.262,.045),.012,.012)
    k.sweep('steel_galv', smooth([(0,-.125,.10),(0,-.10,.20),(0,.02,.235),(0,.12,.18),(0,.165,.06),(0,.13,-.06)],5), .0105, 10); k.lathe('paint_accent',[(.1325,.03),(.1332,.032),(.1332,.075),(.1325,.077)],28)
    k = new('pot')                                                # centre of the pot
    k.lathe('terracotta',[(0,-.15),(.115,-.15),(.155,.09),(.175,.09),(.18,.10),(.18,.145),(.172,.15),(.155,.15),(.15,.12),(0,.12)],28); k.lathe('soil',[(.151,.112),(0,.128)],20)
    for v in range(3):                                            # base of the stems; leaves droop by scaling and bending in game
        k = new(f'leaf{v}'); n = (26,20,34)[v]
        for i in range(n):
            a = i*2.4+rnd.random()*.4; L = rnd.uniform(.32,.62)*(1,1.25,.8)[v]; up = rnd.uniform(.5,1.35)*(1,1.3,.8)[v]; w = (.045,.075,.032)[v]; pts = []
            for t in np.linspace(0,1,7): r = .02+L*.62*t**1.25; pts.append((math.cos(a)*r, math.sin(a)*r, L*up*(t-.42*t*t)))
            V, N, U, F = [], [], [], []; side = np.array([-math.sin(a),math.cos(a),0])
            for j, p in enumerate(pts):
                t = j/6; ww = w*(math.sin(math.pi*min(1,t*.92+.08))**.7 if v != 1 else (.12 if t < .3 else math.sin(math.pi*(t-.25)/.76)**.6)); d = np.array(pts[min(j+1,6)])-np.array(pts[max(j-1,0)]); nn = norm(np.cross(side,d)); nn = nn if nn[2] > 0 else -nn
                for s in (-1,0,1): V.append(np.array(p)+side*s*ww+nn*abs(s)*ww*.35); N.append(norm(nn+side*s*-.35)); U.append((s*.5+.5,t))
            for j in range(6):
                for s in range(2): q = j*3+s; F.append((q,q+1,q+4,q+3))
            k.emit('leaf',V,N,U,F)
    k = new('table')                                              # floor; prop shelf for the plants
    k.box('wood_ply',(0,0,.74),(2.6,.55,.036)); k.box('wood_ply',(0,.05,.36),(2.4,.42,.024))
    for sx in (-1.15,0,1.15):
        for sy in (-.2,.2): k.box('wood_pine',(sx,sy,.36),(.05,.05,.72))
    k = new('tap')                                                # floor; tray in front
    k.cyl('steel_galv',(0,0,.02),(0,0,.98),.03,14); k.box('steel_dark',(0,0,.012),(.22,.22,.024)); k.sweep('steel_galv', smooth([(0,0,.62),(0,-.12,.64),(0,-.27,.64),(0,-.32,.60),(0,-.32,.55)],5), .021, 12); k.lathe('steel_galv',[(.021,0),(.03,.004),(.03,.03),(.021,.034)],16,(0,-.32,.545)); k.cyl('steel_galv',(0,0,1.0),(0,-.10,1.0),.024,12); k.lathe('steel_galv',[(0,-.03),(.045,-.02),(.045,.03),(0,.04)],16,(0,0,1.0))
    for a in (0,1): k.box('steel_galv',(0,-.32+(a-.5)*.52,.045),(.54,.02,.09)); k.box('steel_galv',((a-.5)*.52,-.32,.045),(.02,.52,.09))
    k.box('steel_grate',(0,-.32,.02),(.5,.5,.02)); label(k,'pier',(0,-.031,.32),.0001) if False else None
    def wheel(k, r, m, spokes=5):
        k.sweep(m,[(math.cos(a)*r,0,math.sin(a)*r) for a in np.linspace(0,2*math.pi,32,endpoint=False)],r*.105,10,closed=True); k.lathe('steel_galv',[(0,-.03),(r*.22,-.026),(r*.22,.02),(0,.024)],14,axis=1)
        for i in range(spokes): a = i*2*math.pi/spokes; k.cyl(m,(math.cos(a)*r*.15,0,math.sin(a)*r*.15),(math.cos(a)*r*.97,0,math.sin(a)*r*.97),r*.06,8)
    wheel(new('valve'),.11,'paint_accent')                        # hub; turns about y
    k = new('crank'); k.lathe('steel_galv',[(0,-.03),(.04,-.03),(.04,.04),(0,.05)],16,axis=1); k.beam('steel_galv',(0,-.02,0),(0,-.02,.26),.035,.014); k.cyl('paint_accent',(0,-.02,.26),(0,-.16,.26),.02,12,bev=.004)
    k = new('lever'); k.box('steel_galv',(0,-.03,.10),(.03,.02,.22)); k.cyl('steel_galv',(-.05,0,0),(.05,0,0),.012,10); k.cyl('paint_accent',(-.06,-.035,.21),(.06,-.035,.21),.019,12,bev=.004)
    k = new('jerry'); k.box('paint_accent',(0,0,0),(.17,.34,.44),b=.03); [k.box('steel_dark',(0,-.06+j*.06,.26),(.014,.014,.07)) for j in range(3)]; k.box('steel_dark',(0,0,.295),(.016,.16,.016)); k.lathe('steel_dark',[(.03,0),(.03,.05),(0,.05)],10,(0,.13,.22))
    for n, paint in (('car','car_paint'),('chaser','car_matte')):
        k = new(n); k.push((0,0,-.55)); car.body(k,paint); n == 'car' and car.stripe(k);
        if n == 'car':
            for s in (-1,1): label(k,'seven',(-.02,s*.869,.60),.40,(1,0,0) if s < 0 else (-1,0,0),off=.012)
        k.pop()
    k = new('carwork'); k.push((0,0,-.55)); car.body(k,'car_paint',bonnet=False); car.stripe(k,bonnet=False); [label(k,'seven',(-.02,s*.869,.60),.40,(1,0,0) if s < 0 else (-1,0,0),off=.012) for s in (-1,1)]; k.pop()   # the same car with its bonnet off: work.py makes the bonnet and what is under it
    k = new('wheel'); tyre(k,(0,0,0),1,.33,.21,rim=True); k.lathe('steel_galv',[(0,-.02),(.05,-.02),(.05,.02),(0,.02)],14,axis=1); [k.box('steel_alu',(math.cos(a)*.13,0,math.sin(a)*.13),(.19,.05,.045),R=roty(-a),b=.008) for a in np.arange(5)*2*math.pi/5]
    k = new('bumper'); k.box('car_trim',(0,0,0),(.11,1.60,.15),b=.035); [k.box('car_trim',(-.10,s*.80,0),(.24,.08,.14),b=.03) for s in (-1,1)]
    import work; work.add(out, new, label); import organ; organ.add(out, new, label); import mundo; mundo.add(out, new, label); import plantas; plantas.add(out, new, label); import muebles; muebles.add(new, label); return out

if __name__ == '__main__':
    P = [(f'{n}__{m}', m, dict(POSITION=np.concatenate(b.v), NORMAL=np.concatenate(b.n), TEXCOORD_0=np.concatenate(b.uv)), b.f) for n, k in gear().items() for (g, m), b in k.bufs.items()]
    glb.write(sys.argv[1], P); print({n: k.tri_count() for n, k in gear().items()})
