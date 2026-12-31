"""Things for the street and the plants that grow at home. Every plant here is invented: no species, no recipe.
Same conventions as organ.py. The pistol's slide and magazine are separate so they can move; barrel along -y (forward in game), grip at the origin."""
import math, random
import numpy as np
from kit import rotx, roty, rotz, smooth, norm
PI = math.pi

def hoja(k, o, a, L, w, rise, droop, rnd, m='leaf', corazon=True, nj=9, nx=4):
    """A leaf as a real surface: petiole, folded midrib, wavy edge, tip that hangs."""
    o = np.array(o, float); d = np.array((math.cos(a),math.sin(a),0)); s = np.array((-math.sin(a),math.cos(a),0)); up = np.array((0,0,1.0)); pet = .22; P = lambda t: o+d*L*(t-.10*t*t*droop)+up*L*(rise*t-(.45+droop*.75)*t*t*(.55+rise*.5)); tw = rnd.uniform(-.35,.35); ph = rnd.uniform(0,6)
    k.sweep('tallo_v',[P(t) for t in np.linspace(0,pet,4)],[.0042,.0034,.003,.0026],6); V, N, U, F = [], [], [], []
    for j in range(nj+1):
        t = j/nj; q = pet+(1-pet)*t; c = P(q); T = norm(P(min(1,q+.02))-P(q-.02)); nn = norm(np.cross(s,T)); nn = nn if nn[2] > -.2 else -nn; f = (math.sin(PI*min(1,(t*.93+.07)**(.62 if corazon else .85))))**(.75 if corazon else .9)*(1-t**6); ww = w*f; ca, sa = math.cos(tw*t), math.sin(tw*t); side = s*ca+nn*sa; nn2 = nn*ca-s*sa
        for i in range(-nx,nx+1):
            u = i/nx; edge = 1+.07*math.sin(j*2.9+ph+(1.5 if i < 0 else 0))*(abs(u) > .9); back = -T*(.35*w*abs(u)**1.6*(1-t)**2*(1 if corazon else .3)); V.append(c+side*u*ww*edge+nn2*(ww*(.34*abs(u)-.30*u*u)+.012*math.sin(t*13+u*3+ph)*abs(u)*L)+back); N.append(norm(nn2-side*np.sign(u)*(.3-.55*abs(u))*(i != 0))); U.append((u*.5+.5,t))
    W = 2*nx+1
    for j in range(nj):
        for i in range(W-1): q = j*W+i; F.append((q,q+W,q+W+1,q+1))
    k.emit(m,V,N,U,F)

def flor(k, m, prof, n=30, lob=5, amp=.16, z0=-.02, rib=.03):
    """A turned bell whose mouth opens into petals."""
    V, N, U, F = [], [], [], []; J = len(prof); zs = [p[1] for p in prof]; lo = min(zs)
    for j, (r, z) in enumerate(prof):
        for i in range(n+1):
            a = i*2*PI/n; c = math.cos(a*lob); t = max(0,(z0-z)/(z0-lo)) if z < z0 else 0; R = r*(1+amp*t*c+rib*c*(z < .02)); V.append((math.cos(a)*R,math.sin(a)*R,z-.006*t*(1+c))); U.append((i/n*lob,j/(J-1)))
    V = np.array(V); G = V.reshape(J,n+1,3); da = np.roll(G[:,:-1],-1,1)-np.roll(G[:,:-1],1,1); da = np.concatenate([da,da[:,:1]],1); dj = np.gradient(G,axis=0); nn = np.cross(da,dj); L = np.linalg.norm(nn,axis=2,keepdims=True); nn = nn/np.maximum(L,1e-9)
    if (nn[J//3,:,:2]*G[J//3,:,:2]).sum() < 0: nn = -nn; flip = True
    else: flip = False
    for j in range(J-1):
        for i in range(n): q = j*(n+1)+i; f = (q,q+1,q+n+2,q+n+1); F.append(f if flip else f[::-1])
    k.emit(m,V,nn.reshape(-1,3),U,F)

HOOKS = ((-.19,.0,.52),(.02,-.03,.66),(.2,.0,.47))
def plantas(new, label):
    for v in range(3):                                            # three grown Virelias on the same hooks, no two alike
        k = new('tallo' if v == 0 else f'tallo{v}'); rnd = random.Random(31+v*7)
        for i in range(8+v): a = i*2.3+v; r = rnd.uniform(.03,.12); k.lathe(('soil','piedra_s')[i%2],[(0,-.008),(.012,-.004),(.014,.003),(0,.010)],6,(math.cos(a)*r,math.sin(a)*r,.004),crease=.3)
        tr = smooth([(0,0,-.01),(.012*(v-1),.01,.12),(-.01,.02-.01*v,.24),(.01,.02,.33)],6); k.sweep('tallo_v',tr,[.0165-.00026*i for i in range(len(tr))],10)
        for z in (.09,.17,.26): k.lathe('tallo_v',[(.0145,-.008),(.0185,0),(.0145,.008)],10,(.01*(v-1)*(z<.2),.012,z))
        for h,(x,y,z) in enumerate(HOOKS):                          # arching stalks that end in a hook, with side sprays
            b = tr[(12,18,15)[h]] if len(tr) > 18 else tr[-1]; b = np.array(b); P = smooth([tuple(b),(b[0]+x*.45,b[1]+.02,z*.92),(x*.86,y+.012,z+.085),(x*1.02,y+.004,z+.108),(x,y,z+.078)],7); k.sweep('tallo_v',P,[.0092-.00022*i for i in range(len(P))],8)
            for j in (6,12,18):
                if j < len(P): q = np.array(P[j]); a = rnd.uniform(0,2*PI); hoja(k,q,a,rnd.uniform(.085,.15),rnd.uniform(.022,.036),.65,.7,rnd,nj=6,nx=2)
            for j in range(3): q = np.array(P[-3-j*3]); e = q+np.array((rnd.uniform(-.03,.03),rnd.uniform(-.035,.02),rnd.uniform(.012,.035))); k.sweep('tallo_v',[tuple(q),tuple((q+e)/2+np.array((0,0,.008))),tuple(e)],[.0022,.0018,.0014],5); k.lathe(('bell_a','bell_b','bell_c')[(h+j)%3],[(0,-.008),(.0052,-.004),(.0048,.004),(0,.010)],7,tuple(e))
        n = (13,11,15)[v]
        for i in range(n):                                        # big heart-shaped leaves in a spiral, large and low to small and high
            t = i/n; a = i*2.4+v+rnd.uniform(-.25,.25); q = np.array(tr[min(len(tr)-1,2+int(t*(len(tr)-3)))]); hoja(k,q,a,rnd.uniform(.22,.31)*(1-.36*t),rnd.uniform(.066,.092)*(1-.34*t),rnd.uniform(.75,1.15),rnd.uniform(.5,1.15),rnd)
        for i in range(3): a = i*2.1+v; q = np.array(tr[8+i*3]); C = [q+np.array((math.cos(a)*(.03+.05*s),math.sin(a)*(.03+.05*s),.05*s))+np.array((math.cos(s*11)*.014,math.sin(s*11)*.014,0))*s for s in np.linspace(0,1,16)]; k.sweep('tallo_v',[tuple(c) for c in C],[.0016]*16,5)
    k = new('brote'); rnd = random.Random(2); k.sweep('tallo_v',smooth([(0,0,-.01),(.004,0,.03),(-.004,.002,.06)],4),[.006,.0055,.005,.0045,.0042,.004,.0036,.003,.003],8); [hoja(k,(0,0,.045+.008*i),i*PI*.9,.075,.022,1.1,.9,rnd,nj=6,nx=2) for i in range(4)]
    for n, m, sc in (('campana0','bell_a',(1,1)),('campana1','bell_b',(.84,1.24)),('campana2','bell_c',(1.16,.86))):   # petals, sepals and a clapper of pollen
        k = new(n); P = [(0,.034),(.010,.0335),(.020,.027),(.0265,.014),(.029,-.002),(.031,-.016),(.036,-.028),(.044,-.038),(.052,-.043),(.0505,-.0445),(.043,-.040),(.034,-.028),(.029,-.014),(.025,.004),(.012,.022),(0,.024)]; lob = (5,6,8)[int(n[-1])]; flor(k,m,[(r*sc[0],z*sc[1]) for r,z in P],lob*6,lob,(.17,.11,.2)[int(n[-1])])
        k.sweep('tallo_v',[(0,0,.030*sc[1]),(.001,0,.044*sc[1]),(0,.001,.056*sc[1])],[.0036,.003,.0034],7); rnd = random.Random(int(n[-1])); [hoja(k,(0,0,.036*sc[1]),i*2*PI/5,.036*sc[0],.0085,.25,1.7,rnd,nj=5,nx=2) for i in range(5)]
        for i in range(6): a = i*PI/3; k.sweep('tallo_v',[(math.cos(a)*.004,math.sin(a)*.004,.01),(math.cos(a)*.010,math.sin(a)*.010,-.028*sc[1])],[.0010,.0008],4); k.lathe('brass',[(0,-.004),(.0028,0),(0,.004)],6,(math.cos(a)*.010,math.sin(a)*.010,-.030*sc[1]))
    k = new('bulbo'); rnd = random.Random(8); k.lathe('cascara',[(p[0],p[1]) for p in smooth([(.001,-.046,0),(.020,-.045,0),(.040,-.028,0),(.049,-.004,0),(.043,.018,0),(.026,.036,0),(.013,.050,0),(.006,.064,0),(.001,.066,0)],4)],34,crease=2); k.lathe('cascara',[(.0235,.038),(.029,.040),(.019,.056),(.012,.066),(.014,.050)],11,(.003,.002,-.004),crease=.4)
    for i in range(15): a = i*2.4; r = .006+.011*(i%3); P = [(math.cos(a)*r,math.sin(a)*r,-.043),(math.cos(a)*r*1.8,math.sin(a)*r*1.8,-.054),(math.cos(a+.4)*r*3.0,math.sin(a+.4)*r*3.0,-.056-rnd.uniform(0,.004))]; k.sweep('tallo_s',smooth(P,3),.0011,4)
    [hoja(k,(0,0,.056),i*2.1,.045,.010,1.9,.5,rnd,nj=5,nx=2,corazon=False) for i in range(3)]
    k = new('cuna'); k.box('wood_dark',(0,0,.80),(2.3,.62,.06),b=.012); k.box('wood_dark',(0,.02,.30),(2.1,.5,.03),b=.008); [k.box('wood_dark',(sx*1.03,sy*.21,.39),(.07,.07,.78),b=.006) for sx in (-1,1) for sy in (-1,1)]; k.box('brass',(0,-.312,.80),(2.3,.008,.03),b=.002); rnd = random.Random(12)   # three big hand-thrown pots, soil heaped and crumbled; cups at x -.72 0 .72, soil z .94
    for ix, x in enumerate((-.72,0,.72)):
        m = ('terracotta','glaze','barro')[ix]; k.lathe(m,[(0,.83),(.135,.83),(.142,.838),(.142,.846),(.125,.85),(0,.85)],34,(x,0,0)); k.lathe(m,[(.10,.845),(.128,.88),(.158,.93),(.170,.95),(.180,.952),(.183,.960),(.183,.978),(.176,.984),(.166,.980),(.160,.955),(.150,.935),(.0,.93)],38,(x,0,0),crease=.9); [k.sweep(m,[(x+math.cos(a)*(.139+.002*math.sin(a*9)),math.sin(a)*(.139+.002*math.sin(a*9)),.897) for a in np.linspace(0,2*PI,40,endpoint=False)],.0032,6,closed=True)]
        V, N, U, F = [(x,0,.955)], [(0,0,1)], [(0,0)], []; R = 7; n = 26
        for j in range(1,R+1):
            for i in range(n): a = i*2*PI/n; r = .161*j/R; V.append((x+math.cos(a)*r,math.sin(a)*r,.946+.010*(1-j/R)+rnd.uniform(-.0045,.0045))); N.append(norm((rnd.uniform(-.4,.4),rnd.uniform(-.4,.4),1))); U.append((math.cos(a)*r,math.sin(a)*r))
        for i in range(n): F.append((0,1+i,1+(i+1)%n)); [F.append((1+j*n+i,1+(j+1)*n+i,1+(j+1)*n+(i+1)%n,1+j*n+(i+1)%n)) for j in range(R-1)]
        k.emit('soil',V,N,U,[f if len(f) == 4 else (f[0],f[1],f[2]) for f in F])
        for i in range(26): a = rnd.uniform(0,2*PI); r = rnd.uniform(.045,.152); s = rnd.uniform(.4,1.1); k.lathe(('soil','piedra_s','soil')[i%3],[(0,-.006*s),(.010*s,-.002*s),(.011*s,.003*s),(0,.008*s)],6,(x+math.cos(a)*r,math.sin(a)*r,.953),crease=.3)
        [k.sweep('leaf',smooth([(x+math.cos(a)*r,math.sin(a)*r,.948),(x+math.cos(a)*(r+.006),math.sin(a)*(r+.006),.962),(x+math.cos(a)*(r+.018),math.sin(a)*(r+.018),.966)],3),.0016,4) for a, r in [(rnd.uniform(0,6.28),rnd.uniform(.07,.14)) for _ in range(9)]]
        for s in (-1,1): k.sweep('steel_galv',smooth([(x+s*.17,.12,.9),(x+s*.21,.18,1.25),(x+s*.12,.2,1.62),(x,.2,1.72)],6),.006,8)
    for i in range(7): k.box('wood_pine',(-.9+i*.3,.02,.36+.02*(i%2)),(.2,.3,.1),b=.01)
    for i in range(3): k.lathe('terracotta',[(0,.415),(.05,.415),(.075,.53),(.085,.53),(.085,.55),(.07,.55),(.05,.44)],20,(-.5+i*.62,.1,.0))
    # what stands around the house: a climber, a fan of blades and a succulent-looking rosette, each in its own pot
    def tiesto(k, m, r, h): k.lathe(m,[(0,0),(r*.74,0),(r*.80,.012),(r*.97,h*.82),(r*1.06,h*.82),(r*1.08,h*.86),(r*1.08,h*.98),(r*1.04,h),(r*.96,h),(r*.92,h*.9),(0,h*.9)],30,crease=.8); k.lathe(m,[(0,-.0),(r*1.0,0),(r*1.05,.02),(r*.98,.02),(r*.95,.008),(0,.008)],30,(0,0,.0)); k.lathe('soil',[(r*.93,h*.9),(r*.4,h*.945),(0,h*.95)],20); rn = random.Random(int(r*1000)); [k.lathe('piedra_s',[(0,-.006),(.012,0),(0,.009)],6,(math.cos(i*2.4)*r*.7*rn.random()**.5,math.sin(i*2.4)*r*.7*rn.random()**.5,h*.945),crease=.3) for i in range(12)]
    k = new('maceta0'); rnd = random.Random(3); tiesto(k,'terracotta',.17,.27)
    for i in range(5): a = i*1.257; P = smooth([(math.cos(a)*.03,math.sin(a)*.03,.24),(math.cos(a)*.07,math.sin(a)*.07,.45),(math.cos(a)*.13,math.sin(a)*.13,.62+.08*(i%3))],7); k.sweep('tallo_v',P,.0075,7); [hoja(k,P[j],a+j*2.4,rnd.uniform(.16,.25),rnd.uniform(.05,.075),.9,.8,rnd) for j in range(3,len(P),2)]
    k = new('maceta1'); rnd = random.Random(4); tiesto(k,'glaze',.15,.30); [hoja(k,(math.cos(i*2.4)*.03,math.sin(i*2.4)*.03,.26),i*2.4,rnd.uniform(.38,.62),rnd.uniform(.022,.032),rnd.uniform(1.5,2.3),rnd.uniform(.1,.7),rnd,corazon=False,nj=11,nx=2) for i in range(24)]
    k = new('maceta2'); rnd = random.Random(5); tiesto(k,'barro',.19,.17); [hoja(k,(0,0,.165+.006*(i//8)),i*2.4,.30-.0062*i,.05-.0008*i,.42+.05*i,.45,rnd,corazon=False,nj=8,nx=3) for i in range(34)]
    k = new('semillero'); k.box('steel_black',(0,0,.03),(.52,.30,.06),b=.01); rnd = random.Random(6)
    for i in range(5):
        for j in range(3): x, y = (i-2)*.098, (j-1)*.09; k.box('soil',(x,y,.058),(.076,.07,.012),b=.004); h = rnd.uniform(.03,.07); k.sweep('tallo_v',[(x,y,.06),(x+.003,y,.06+h)],.0022,5); [hoja(k,(x,y,.055+h),q*PI+i,.036+rnd.uniform(0,.016),.012,.9,.9,rnd,nj=4,nx=2) for q in range(2+(i+j)%2)]

def mano(new, label):
    """The pistol: a polymer frame, a steel slide with serrations, white-dot sights. Shape only."""
    def lado(k, m, poly, w, b=.002):                               # polygon in the y-z plane, given width along x
        P = [(-y,z) for y,z in poly]; k.push((0,0,0),R=np.array([[0,0,-1.0],[-1.0,0,0],[0,1.0,0]])); k.push((0,0,-w/2)); k.prism(m,P,w,b=b); k.pop(); k.pop()
    k = new('glock'); lado(k,'polimero',[(.036,.040),(.045,.034),(.047,.027),(.036,.014),(-.021,.014),(-.026,.040)],.0275,.003); lado(k,'polimero',[(.033,-.006),(.045,-.078),(.042,-.085),(-.006,-.085),(-.009,-.079),(-.021,-.010),(-.022,.020),(.036,.020)],.0285,.0045); lado(k,'polimero',[(-.020,.040),(-.020,.021),(-.070,.0245),(-.148,.0265),(-.152,.031),(-.152,.040)],.0262,.003)
    k.sweep('polimero',smooth([(0,-.020,-.010),(0,-.040,-.016),(0,-.062,-.012),(0,-.066,.004),(0,-.064,.024)],5),.0045,8); k.sweep('steel_black',smooth([(0,-.036,.022),(0,-.040,.008),(0,-.036,-.006)],5),[.0042]*11,8); k.box('steel_black',(0,-.0385,.006),(.0035,.004,.016),b=.001)
    for s in (-1,1):                                              # stipple, pins, slide stop, rail
        [k.box('polimero_r',(s*.0142,.011+.0042*(i%6)+.0035*(j*.55),-.012-j*.0085),(.0012,.0028,.0050),b=.0004,R=rotx(-.18)) for j in range(8) for i in range(6)]; k.cyl('steel_dark',(s*.0135,-.024,.026),(s*.0150,-.024,.026),.0024,10); k.cyl('steel_dark',(s*.0135,.030,.022),(s*.0150,.030,.022),.0020,10); k.box('steel_black',(s*.0148,-.006,.032),(.0022,.030,.0045),b=.0008); k.box('steel_dark',(s*.0142,-.108,.0285),(.0016,.070,.0028),b=.0006)
    k.box('polimero_r',(0,.0425,-.040),(.020,.004,.060),R=rotx(-.18),b=.002); k.cyl('steel_dark',(0,-.158,.056),(0,-.040,.056),.0078,18); k.lathe('hueco',[(.0050,0),(0,0)],16,(0,-.1585,.056),1); k.box('steel_dark',(0,-.158,.034),(.012,.008,.006),b=.001)
    k = new('glock_corredera')
    def sec(k, y0, y1, w, z0, z1, m='pavonado'): k.box(m,(0,(y0+y1)/2,(z0+z1)/2),(w,abs(y1-y0),z1-z0),b=.0026)
    sec(k,.036,-.012,.0255,.0405,.0705); sec(k,-.066,-.156,.0255,.0405,.0705); sec(k,-.012,-.066,.0225,.0405,.0560); k.box('pavonado',(-.0105,-.039,.0600),(.0045,.056,.021),b=.001); k.box('steel_dark',(.004,-.039,.0628),(.017,.052,.010),b=.0015)
    for s in (-1,1): [k.box('polimero',(s*.01285,.031-i*.0052,.0560),(.0008,.0022,.0240),b=.0002) for i in range(7)]
    [k.box('pavonado',(sx*.0055,.026,.0728),(.006,.007,.0050),b=.0008) for sx in (-1,1)]; k.box('pavonado',(0,-.148,.0728),(.0035,.007,.0050),b=.0008); [k.cyl('paint_white',(sx*.0055,.0297,.0730),(sx*.0055,.0301,.0730),.0011,8) for sx in (-1,1)]; k.cyl('paint_white',(0,-.1443,.0732),(0,-.1439,.0732),.0012,8); k.lathe('hueco',[(.0085,0),(0,0)],18,(0,-.1563,.056),1); k.sweep('steel_dark',[(math.cos(a)*.0075,-.1566,.056+math.sin(a)*.0075) for a in np.linspace(0,2*PI,20,endpoint=False)],.0012,6,closed=True); k.box('polimero',(0,.0365,.0555),(.021,.0014,.026),b=.0005)
    k = new('glock_cargador'); k.push((0,.012,-.030),rx=-.18); k.box('steel_black',(0,0,.006),(.0205,.030,.104),b=.003); k.box('polimero',(0,0,-.0500),(.0265,.040,.0095),b=.003); [k.cyl('brass',(sx*.004,.010,.056+i*.004),(sx*.004,-.012,.057+i*.004),.0046,10) for i, sx in ((0,-1),(1,1))]; [k.cyl('hueco',(0,.0152,-.03+i*.012),(0,.0156,-.03+i*.012),.0018,8) for i in range(6)]; k.pop()
    k = new('linterna'); k.lathe('case_black',[(0,-.085),(.0155,-.085),(.0170,-.082),(.0170,-.045),(.0160,-.043),(.0160,.040),(.0215,.062),(.0215,.088),(.0195,.090),(.0185,.084),(.0,.070)],26,axis=1); k.lathe('steel_alu',[(.0184,.083),(.006,.068)],22,axis=1)
    [k.lathe('steel_dark',[(.0163,-.036+i*.008),(.0175,-.034+i*.008),(.0163,-.032+i*.008)],22,axis=1) for i in range(8)]; k.cyl('paint_accent',(0,.05*-0-.052,.0165),(0,-.052,.0190),.0045,12)
    return

def objetos(new, label):
    k = new('cafe'); k.lathe('paper',[(0,-.052),(.026,-.052),(.0365,.045),(.0385,.046),(.0385,.049),(.0355,.049),(.0252,-.049),(0,-.049)],28,crease=.8); k.lathe('case_black',[(.0375,.044),(.0400,.045),(.0400,.052),(.0360,.057),(.0345,.062),(.031,.062),(.030,.058),(0,.058)],28,crease=.8); k.lathe('card',[(.0292,-.022),(.0308,-.022),(.0348,.018),(.0332,.018)],28); k.box('hueco',(.0,-.024,.0585),(.010,.004,.001),b=.0003); k.lathe('paint_accent',[(.0322,-.004),(.0329,.004),(.0326,.004),(.0319,-.004)],28)
    k = new('bombones'); k.box('paint_accent',(0,0,-.012),(.24,.18,.03),b=.006); k.push((0,.09,.004),rx=-.0); k.box('paint_accent',(0,-.09,.010),(.246,.186,.018),b=.007); k.box('brass',(0,-.09,.0195),(.16,.10,.001),b=.0004); k.box('fabric_white',(0,-.09,.0205),(.248,.026,.0015),b=.0005); k.box('fabric_white',(-.06,-.09,.0205),(.026,.188,.0015),b=.0005); [k.sweep('fabric_white',smooth([(-.06,-.09,.022),(-.06+s*.03,-.09+.018*s,.045),(-.06+s*.052,-.09+.01*s,.030),(-.06,-.09,.022)],5),.0055,8) for s in (-1,1)]; [k.sweep('fabric_white',smooth([(-.06,-.09,.022),(-.06+s*.02,-.12,.026),(-.06+s*.035,-.145,.022)],4),.0045,6) for s in (-1,1)]; k.pop()
    k = new('periodico')
    for i in range(5): k.box('paper',(.001*i,.0012*i,-.010+i*.004),(.205-.002*i,.29-.002*i,.0036),b=.0012)
    k.lathe('paper',[(.0125,-.144),(.0125,.144)],14,(-.102,0,-.001),1); k.box('steel_black',(.0,.110,.0098),(.17,.030,.0005),b=.0001); [k.box('hueco',(-.052+.0*i,.075-i*.008,.0098),(.075,.0028,.0004),b=.0001) for i in range(20)]; k.box('foam',(.046,.040,.0098),(.088,.075,.0004),b=.0001); [k.box('hueco',(.046,-.012-i*.008,.0098),(.088,.0028,.0004),b=.0001) for i in range(10)]
    k = new('diana'); k.box('steel_dark',(0,.03,-1.438),(.5,.4,.024),b=.004); [k.box('wood_pine',(sx*.20,.02,-.83),(.04,.03,1.22),b=.004) for sx in (-1,1)]; k.box('card',(0,0,0),(.54,.008,.80),b=.002)   # origin at the bull, 1.45 above the floor
    for i, (r, m) in enumerate(((.23,'steel_black'),(.185,'paper'),(.14,'steel_black'),(.095,'paper'),(.05,'paint_accent'))): k.lathe(m,[(0,0),(r,0)],44,(0,-.0045-i*.0006,0),1); k.lathe(m,[(r,0),(0,0)],44,(0,-.0046-i*.0006,0),1)
    k = new('cartel'); k.box('wood_pine',(0,0,.80),(.07,.07,1.6),b=.006); k.box('wood_pine',(.27,0,1.52),(.60,.05,.05),b=.005); k.box('paint_white',(.30,-.002,1.16),(.50,.022,.50),b=.006); [k.cyl('steel_galv',(x,0,1.41),(x,0,1.50),.004,6) for x in (.12,.48)]; label(k,'sevende',(.30,-.0135,1.16),.46); label(k,'sevende',(.30,.0095,1.16),.46,(-1,0,0)); k.box('soil',(0,0,.02),(.24,.24,.04),b=.02)
    k = new('catre'); rnd = random.Random(9)                       # iron camp bed, head towards +y: 0.86 x 1.95
    for y in (-.96,.96): h = .62 if y < 0 else .92; k.sweep('steel_black',smooth([(-.42,y,0),(-.42,y,h-.12),(-.32,y,h),(.32,y,h),(.42,y,h-.12),(.42,y,0)],5),.016,10); [k.cyl('steel_black',(x,y,.34),(x,y,h),.007,8) for x in (-.24,-.08,.08,.24)]
    [k.box('steel_black',(sx*.41,0,.33),(.03,1.9,.04),b=.004) for sx in (-1,1)]; k.box('canvas_dummy',(0,0,.43),(.82,1.90,.16),b=.05)
    V, N, U, F = [], [], [], []; nx, ny = 26, 30                   # a blanket that has been slept under
    for j in range(ny+1):
        for i in range(nx+1):
            u, v = i/nx*2-1, j/ny; x = u*.50; y = -.95+v*1.35; dz = .035*math.exp(-((x-.1)**2*18+(y+.15)**2*9))+.012*math.sin(x*21+y*7)+.010*math.sin(y*17-x*9)+.03*math.exp(-((v-1)*9)**2); over = max(0,abs(x)-.405); V.append((x if not over else math.copysign(.405+over*.18,x)*1.02,y,.525+dz-over*2.1)); N.append((0,0,1)); U.append((x,y))
    G = np.array(V).reshape(ny+1,nx+1,3); nn = np.cross(np.gradient(G,axis=1),np.gradient(G,axis=0)); nn /= np.linalg.norm(nn,axis=2,keepdims=True); nn *= np.sign(nn[:,nx//2:nx//2+1,2:3])
    for j in range(ny):
        for i in range(nx): a = j*(nx+1)+i; F.append((a,a+1,a+nx+2,a+nx+1))
    k.emit('rug',V,nn.reshape(-1,3),U,F); k.box('fabric_white',(0,.70,.555),(.58,.36,.12),b=.055,seg=4); k.box('fabric_white',(0,.36,.548),(.84,.16,.022),b=.01)

def add(out, new, label):
    for f in (plantas, mano, objetos): f(new, label)
