"""Hands-on gear: everything the player turns, fills, pours, plugs in, raises, drives or knocks over.
usage: gear.py <out.glb>. Each kit is modelled about the origin noted beside it. Blender axes; -y is the front."""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(__file__))
import numpy as np, glb, car
from kit import Kit, rotx, roty, rotz, smooth, norm
from warehouse import tripod, camera_rig, fresnel, tyre, sandbag
G = dict(num=(0,0,512,512), tern=(512,0,512,160), halv=(512,160,512,160), nord=(512,320,512,160), volt=(512,480,160,160), seven=(0,512,300,300), slate=(300,640,512,384), rec=(812,640,212,212), pier=(0,812,300,120),
  thisup=(0,1040,300,300), ship0=(320,1040,600,400), ship1=(940,1040,600,400), ship2=(320,1460,600,400), northgate=(940,1460,900,220), polarity=(940,1700,440,150),
  puri=(0,1870,1000,170), nolight=(1010,1870,1030,84), cerrado=(1010,1960,600,84), ord47=(0,1350,310,500), etqv=(1550,1040,240,160), etqb=(1800,1040,240,160), etqn=(1550,1210,240,160), sym0=(1400,1700,150,150), sym1=(1560,1700,150,150), sym2=(1720,1700,150,150), sym3=(1880,1700,150,150), resona=(1550,1380,490,70), condensa=(1620,1960,420,84),
  alder=(1040,0,640,130), palace=(1040,140,900,210), now=(1040,360,960,300), laundry=(1040,670,620,140), diner=(1040,820,620,150))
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
    k = new('winch')                                              # floor
    for s in (-1,1): k.beam('steel_dark',(s*.26,-.22,.02),(s*.05,0,.95),.05,.05); k.beam('steel_dark',(s*.26,.3,.02),(s*.05,0,.95),.05,.05); k.box('steel_dark',(s*.26,.04,.03),(.06,.66,.05))
    k.box('steel_dark',(0,.30,.03),(.56,.06,.05)); k.box('paint_accent',(0,.02,.95),(.22,.2,.26),b=.02); k.lathe('steel_galv',[(.05,-.1),(.13,-.1),(.13,-.085),(.06,-.08),(.06,.08),(.13,.085),(.13,.1),(.05,.1)],22,(0,.2,.95),1); [k.lathe('canvas_rope',[(.06,-.075+i*.017),(.078,-.068+i*.017),(.06,-.061+i*.017)],20,(0,.2,.95),1) for i in range(9)]
    k = new('distro')                                             # floor; power box with a socket on the front
    k.box('case_black',(0,0,.32),(.52,.34,.6),b=.02); k.box('steel_galv',(0,0,.63),(.54,.36,.02),b=.004); [k.cyl('rubber',(sx*.2-.02,sy*.12,.03),(sx*.2+.02,sy*.12,.03),.03,10) for sx in (-1,1) for sy in (-1,1)]
    k.lathe('paint_accent',[(.038,0),(.062,0),(.062,.05),(.038,.055)][::-1],20,(0,-.17,.40),1); k.lathe('rubber',[(0,0),(.04,0)],16,(0,-.176,.40),1); label(k,'volt',(-.17,-.171,.46),.11); [k.box('emis_led',(.12+i*.04,-.173,.5),(.012,.006,.012),b=.001) for i in range(3)]
    k = new('plug'); k.cyl('paint_accent',(0,-.09,0),(0,.05,0),.036,16,bev=.006); k.cyl('rubber',(0,.05,0),(0,.11,0),.022,12); [k.cyl('steel_galv',(math.cos(a)*.017,-.12,math.sin(a)*.017),(math.cos(a)*.017,-.09,math.sin(a)*.017),.005,8) for a in (0,2.1,4.2)]
    k = new('switchbox')                                          # floor; lever pivots at z 1.12, y -.09
    k.box('steel_dark',(0,.04,.55),(.08,.06,1.1)); k.box('steel_dark',(0,0,.015),(.44,.36,.03)); k.box('paint_grey',(0,0,1.16),(.36,.15,.5),b=.012); label(k,'volt',(.09,-.076,1.31),.11); [k.box('steel_black',(s*.05,-.085,1.12),(.012,.03,.16)) for s in (-1,1)]
    k = new('lever'); k.box('steel_galv',(0,-.03,.10),(.03,.02,.22)); k.cyl('steel_galv',(-.05,0,0),(.05,0,0),.012,10); k.cyl('paint_accent',(-.06,-.035,.21),(.06,-.035,.21),.019,12,bev=.004)
    k = new('pump'); k.box('steel_dark',(0,0,.015),(.34,.16,.03)); k.cyl('paint_accent',(0,0,.03),(0,0,.52),.034,14); k.lathe('steel_galv',[(0,.02),(.04,.016),(.04,-.01),(0,-.012)],14,(0,0,.53)); k.cyl('steel_galv',(.10,0,.03),(.10,0,.2),.012,8); k.lathe('steel_black',[(0,-.02),(.062,-.02),(.062,.012),(0,.014)][::-1],22,(.10,-.02,.26),1); k.lathe('paint_white',[(.052,0),(0,0)],22,(.10,-.036,.26),1)
    k = new('pumpbar'); k.cyl('steel_galv',(0,0,-.46),(0,0,0),.012,10); k.cyl('rubber',(-.2,0,0),(.2,0,0),.021,12,bev=.004)
    k = new('hero'); tripod(k,1.35,.6,.02)                         # floor; head pivots at z 1.35
    k = new('head'); camera_rig(k); label(k,'rec',(.2,.0,.2),.0001) if False else None
    k = new('facade')                                             # base centre; window opening x +-.9, z 1.85..4.0; falls to the front
    W, H, x0, x1, z0, z1 = 4.6, 5.0, -.9, .9, 1.85, 4.0
    for a, b, c, d in ((-W/2,x0,0,H),(x1,W/2,0,H),(x0,x1,0,z0),(x0,x1,z1,H)): k.sheet('set_brick',(a,-.03,c),(b-a,0,0),(0,0,d-c),uv=(a,c,b,d)); k.sheet('wood_ply',(b,.0,c),(a-b,0,0),(0,0,d-c))
    for x in (-W/2+.03,-1.6,x0-.03,x1+.03,1.6,W/2-.03): k.box('wood_pine',(x,.045,H/2),(.05,.09,H))
    for z in (.03,z0-.03,z1+.03,H-.03): k.box('wood_pine',(0,.046,z),(W,.088,.05))
    for z in (z0,z1): k.box('set_trim',(0,-.05,z),(x1-x0+.3,.12,.12))
    for x in (x0,x1): k.box('set_trim',(x,-.05,(z0+z1)/2),(.11,.10,z1-z0))
    k.box('set_trim',(0,-.08,H-.02),(W+.14,.22,.16)); k.box('paint_door',(-1.6,-.045,1.05),(.9,.03,2.1),b=.004); k.box('set_trim',(-1.6,-.04,2.16),(1.1,.06,.1)); k.box('set_trim',(1.55,-.04,1.25),(.95,.04,1.0)); k.box('car_glass',(1.55,-.065,1.25),(.8,.01,.85),b=.001); k.box('set_trim',(1.55,-.072,1.25),(.04,.02,.85))
    k = new('flat'); k.box('set_render',(0,-.012,0),(1.8,.024,2.7),b=.003); [k.box('wood_pine',(x,.03,0),(.05,.06,2.7)) for x in (-.87,0,.87)]; [k.box('wood_pine',(0,.03,z),(1.8,.06,.05)) for z in (-1.32,0,1.32)]; k.box('set_trim',(0,-.028,.35),(.8,.02,1.0)); k.box('car_glass',(0,-.04,.35),(.66,.008,.86),b=.001)
    k = new('beam'); k.box('wood_dark',(0,0,0),(2.4,.17,.17),b=.012)
    k = new('par'); fresnel(k,.15,False)
    k = new('dummy')                                              # centre, 1.7 m tall, on a weighted base
    k.lathe('canvas_dummy',[(0,-.12),(.13,-.1),(.17,.1),(.19,.28),(.15,.42),(.05,.47),(0,.47)],18,crease=1.4); k.lathe('canvas_dummy',[(0,-.13),(.08,-.1),(.105,0),(.085,.1),(0,.14)],18,(0,0,.62),crease=1.6)
    for s in (-1,1): k.sweep('canvas_dummy',smooth([(s*.16,0,.36),(s*.25,-.02,.18),(s*.27,-.1,-.06)],5),[.05-.0012*i for i in range(11)],10); k.sweep('canvas_dummy',smooth([(s*.08,0,-.08),(s*.10,0,-.42),(s*.10,.0,-.78)],5),[.075-.0025*i for i in range(11)],10); k.box('rubber',(s*.10,-.04,-.81),(.10,.25,.07),b=.02); k.beam('tape',(s*.06-.03,-.099,.61),(s*.06+.03,-.099,.67),.012,.004); k.beam('tape',(s*.06+.03,-.099,.61),(s*.06-.03,-.099,.67),.012,.004)
    k.lathe('steel_dark',[(0,-.85),(.26,-.85),(.26,-.82),(0,-.8)],22); k.box('paint_accent',(0,-.186,.1),(.055,.02,.36),b=.006,R=rotx(-.1)); k.lathe('canvas_black',[(.1,.055),(.2,.058),(.2,.066),(.108,.07),(.1,.17),(0,.18)],20,(0,0,.62))
    k = new('slate'); k.box('plastic_black',(0,0,0),(.30,.012,.22),b=.003); label(k,'slate',(0,-.0062,0),.28,off=.001); k = new('clap'); k.box('paint_white',(.15,0,.012),(.30,.012,.026),b=.002); [k.box('steel_black',(.03+i*.055,-.0065,.012),(.024,.002,.026),R=roty(.4),b=.0005) for i in range(5)]
    k = new('megaphone'); k.lathe('paint_white',[(.02,.1),(.03,.02),(.05,-.08),(.11,-.2),(.115,-.205),(.105,-.2),(.02,-.06)][::-1],24,axis=1); k.box('paint_accent',(0,.06,-.07),(.028,.04,.11),b=.008); k.cyl('plastic_black',(0,.1,0),(0,.15,0),.035,14)
    k = new('jerry'); k.box('paint_accent',(0,0,0),(.17,.34,.44),b=.03); [k.box('steel_dark',(0,-.06+j*.06,.26),(.014,.014,.07)) for j in range(3)]; k.box('steel_dark',(0,0,.295),(.016,.16,.016)); k.lathe('steel_dark',[(.03,0),(.03,.05),(0,.05)],10,(0,.13,.22))
    k = new('sandbag'); sandbag(k,0,0,-.07)
    k = new('timer'); k.box('steel_dark',(0,0,0),(.62,.12,.30),b=.015); k.box('car_glass',(0,-.062,0),(.54,.006,.21),b=.002); [k.sweep(m,smooth([(x,-.05,-.14),(x+.05,-.12,-.22),(x+.1,-.02,-.3),(x+.03,.05,-.42)],4),.007,6) for m,x in (('paint_accent',-.2),('rubber',-.05),('paint_white',.1))]
    for n, paint in (('car','car_paint'),('camcar','car_matte'),('chaser','car_matte')):
        k = new(n); k.push((0,0,-.55)); car.body(k,paint); n == 'car' and car.stripe(k); n == 'camcar' and car.crane(k)
        if n == 'car':
            for s in (-1,1): label(k,'seven',(-.02,s*.869,.60),.40,(1,0,0) if s < 0 else (-1,0,0),off=.012)
        k.pop()
    k = new('carwork'); k.push((0,0,-.55)); car.body(k,'car_paint',bonnet=False); car.stripe(k,bonnet=False); [label(k,'seven',(-.02,s*.869,.60),.40,(1,0,0) if s < 0 else (-1,0,0),off=.012) for s in (-1,1)]; k.pop()   # the same car with its bonnet off: work.py makes the bonnet and what is under it
    k = new('wheel'); tyre(k,(0,0,0),1,.33,.21,rim=True); k.lathe('steel_galv',[(0,-.02),(.05,-.02),(.05,.02),(0,.02)],14,axis=1); [k.box('steel_alu',(math.cos(a)*.13,0,math.sin(a)*.13),(.19,.05,.045),R=roty(-a),b=.008) for a in np.arange(5)*2*math.pi/5]
    k = new('bumper'); k.box('car_trim',(0,0,0),(.11,1.60,.15),b=.035); [k.box('car_trim',(-.10,s*.80,0),(.24,.08,.14),b=.03) for s in (-1,1)]
    import work; work.add(out, new, label); import organ; organ.add(out, new, label); return out

if __name__ == '__main__':
    P = [(f'{n}__{m}', m, dict(POSITION=np.concatenate(b.v), NORMAL=np.concatenate(b.n), TEXCOORD_0=np.concatenate(b.uv)), b.f) for n, k in gear().items() for (g, m), b in k.bufs.items()]
    glb.write(sys.argv[1], P); print({n: k.tri_count() for n, k in gear().items()})
