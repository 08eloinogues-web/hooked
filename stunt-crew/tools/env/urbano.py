"""Lo que hay en una calle: árboles, señales, semáforos, terrazas, marquesinas, jardineras, y la pintura del suelo."""
import math, random, numpy as np
from kit import smooth, rotx, rotz
from rotulos import RR
from fachadas import pbox, rot, glass, moldura, mata, maceta, PAV, PI
LAMPS, TREES = [], []
def carta(k, o, u, v, celda, centro, m='fronda'):
    r = RR[celda]; P = [o-u-v,o+u-v,o+u+v,o-u+v]; c = np.array(centro); N = [(p-c) for p in P]; k.emit(m,P,N,[(r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3])],[(0,1,2,3)],'vc',raw=True)
def copa(k, c, rx, rz, n, s, r, celda):
    """Copa de hojas: cartas en la piel de un elipsoide algo irregular, con la normal hacia fuera."""
    c = np.array(c,float); lob = [(np.array([r.gauss(0,1) for _ in range(3)]),r.uniform(.1,.3)) for _ in range(5)]; lob = [(d/np.linalg.norm(d),a) for d, a in lob]
    for i in range(n):
        z = 1-2*(i+.5)/n; a = i*2.399963+r.uniform(-.2,.2); q = math.sqrt(1-z*z); d = np.array((q*math.cos(a),q*math.sin(a),z)); f = (.78+sum(b*max(0,np.dot(d,e))**2 for e, b in lob))*r.uniform(.72,1.06)
        o = c+d*np.array((rx,rx,rz))*f; t = np.array([r.gauss(0,1) for _ in range(3)]); u = np.cross(d*.7+t*.5,(r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))); u /= np.linalg.norm(u); v = np.cross(d+t*.35,u); v /= np.linalg.norm(v); h = s*r.uniform(.8,1.2); carta(k,o,u*h,v*h,celda,c-np.array((0,0,rz*.5)))
def arbol(k, x, y, s=1.0, seed=0, alcorque=True, tipo=None, z0=PAV):
    r = random.Random(seed*7+3); k.grp = 'vc'; tipo = tipo or ('platano','platano','olmo','naranjo')[seed%4]
    if tipo == 'palmera':
        H = 6.6*s; b = r.uniform(-.5,.5); P = [(x+b*(t**2),y+b*.4*t*t,z0+H*t) for t in np.linspace(0,1,8)]; k.sweep('corteza',P,[.26,.21,.19,.18,.17,.17,.18,.2],10); top = np.array(P[-1])
        for i in range(26):
            a = i*2.4; e = 1.15-1.75*(i/26); L = r.uniform(2.1,2.7)*s; d = np.array((math.cos(a),math.sin(a),0)); sd = np.array((-math.sin(a),math.cos(a),0)); rr = RR['palma']; Q, N, U, F = [], [], [], []
            for j in range(6):
                t = j/5; an = e-t*t*1.35; q = top+d*L*(math.sin(e+1.2)-math.sin(an+1.2)+t*1.0)*.0+sum(((d*math.cos(e-(g/5)**2*1.35)+np.array((0,0,1))*math.sin(e-(g/5)**2*1.35))*L/5 for g in range(j)),np.zeros(3)); up = np.cross(d*math.cos(an)+np.array((0,0,math.sin(an))),sd); up = up if up[2] > 0 else -up
                for sg in (-1,1): Q.append(q+sd*sg*.42*s-np.array((0,0,.05))); N.append(up+np.array((0,0,.4))); U.append((lerp_(rr[0],rr[2],(sg+1)/2),lerp_(rr[1],rr[3],t)))
            for j in range(5): F.append((2*j,2*j+1,2*j+3,2*j+2))
            k.emit('fronda',Q,N,U,F,'vc',raw=True)
        alt = H
    elif tipo in ('cipres','pino'):
        H = 7.5*s if tipo == 'cipres' else 6.4*s; P = [(x+r.uniform(-.05,.05)*i,y+r.uniform(-.05,.05)*i,z0+H*i/5) for i in range(6)]; k.sweep('corteza',P,[.2*s,.17*s,.14*s,.12*s,.1*s,.06*s],8)
        if tipo == 'cipres': [copa(k,(x,y,z0+1.2+i*H*.2),(.95-.17*i)*s,H*.17,14,.55*s,r,'aguja') for i in range(5)]
        else: copa(k,(P[-1][0],P[-1][1],z0+H+.5*s),2.9*s,1.05*s,64,.95*s,r,'aguja'); [k.sweep('corteza',[np.array(P[-2]),np.array(P[-1])+(math.cos(a)*1.4*s,math.sin(a)*1.4*s,.2)],[.07*s,.03*s],5) for a in (0,1.3,2.6,3.9,5.1)]
    else:
        q = dict(platano=(3.0,2.5,2.05,112,.74,'hoja_a'),olmo=(2.6,2.0,2.2,96,.70,'hoja_b'),naranjo=(1.9,1.25,1.2,58,.52,'hoja_a'))[tipo]; H = q[0]*s; b = [r.uniform(-.09,.09) for _ in range(2)]; P = [(x+b[0]*i,y+b[1]*i,z0+H*i/4) for i in range(5)]; R0 = .16*s if tipo != 'naranjo' else .10*s; k.sweep('corteza',P,[R0*1.35,R0,R0*.88,R0*.82,R0*.8],9); top = np.array(P[-1]); C = top+np.array((0,0,q[2]*s*.72))
        for i in range(6):
            a = i*1.05+r.uniform(-.3,.3); e = r.uniform(.55,1.2); L = r.uniform(.75,1.1)*q[1]*s; d = np.array((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))); m = top+d*L*.5+(0,0,-.06); k.sweep('corteza',[top-(0,0,.12),m,top+d*L],[R0*.6,R0*.4,R0*.16],6)
            for g in (-1,1): e2 = d+np.array((-math.sin(a),math.cos(a),.3))*g*.6; k.sweep('corteza',[m,m+e2*L*.4],[R0*.3,R0*.1],4)
        copa(k,C,q[1]*s,q[2]*s,q[3],q[4]*s,r,q[5]); copa(k,C-(0,0,.1),q[1]*s*.55,q[2]*s*.55,18,q[4]*s*1.15,r,q[5])
        if tipo == 'naranjo': [k.lathe('naranja',[(0,-.05),(.05,0),(0,.05)],6,C+np.array((math.cos(i*2.4)*1.05,math.sin(i*2.4)*1.05,math.sin(i*1.7)*.8))*s) for i in range(16)]
    if alcorque: [pbox(k,'bordillo',(x+sx*.62,y+sy*.62,PAV+.02),(1.34 if sy else .1,1.34 if sx else .1,.09)) for sx,sy in ((0,1),(0,-1),(1,0),(-1,0))]; k.sheet('soil',(x-.57,y-.57,PAV+.02),(1.14,0,0),(0,1.14,0)); k.grp = 'dt'; [mata(k,(x+r.uniform(-.4,.4),y+r.uniform(-.4,.4),PAV+.02),.13,5,r) for _ in range(4)]; k.grp = 'vc'
    k.col((x,y,1.5),(.34*s,.34*s,3)); TREES.append((x,y))
lerp_ = lambda a, b, t: a+(b-a)*t
def farola(k, x, y, a):
    g = k.grp; k.grp = 'vc'; k.lathe('steel_black',[(.19,0),(.19,.06),(.15,.10),(.13,.22),(.10,.26),(.095,.62),(.12,.66),(.12,.72),(.065,.8),(.055,1.2),(.07,1.24),(.055,1.28)],12,(x,y,PAV)); k.cyl('steel_black',(x,y,1.3),(x,y,4.6),.045,8,seg=2)
    with k.at(x,y,4.5,a): k.sweep('steel_black',smooth([(0,0,-.3),(0,0,.4),(0,-.35,.66),(0,-.95,.56)],4),.03,6); k.sweep('steel_black',smooth([(0,0,-.1),(0,-.3,.1),(0,-.45,.4)],3),.014,5); k.lathe('steel_black',[(.03,.18),(.08,.15),(.12,.08),(.27,-.02),(.28,-.05),(.25,-.05)],16,(0,-.95,.44)); k.lathe('emis_farola',[(0,-.1),(.09,-.07),(.12,0),(.1,.05),(0,.06)],10,(0,-.95,.36)); p = k.R@np.array((0,-.95,.18))+k.T; LAMPS.append(tuple(p))
    k.col((x,y,1.5),(.22,.22,3.0),tag='metal'); k.grp = g
def farola_alta(k, x, y, a, h=8.0):
    """La de las avenidas: báculo de acero y luminaria plana."""
    g = k.grp; k.grp = 'vc'; k.box('concrete',(x,y,PAV+.05),(.42,.42,.12),b=.02); k.sweep('steel_galv',[(x,y,PAV),(x,y,h*.5),(x,y,h)],[.10,.08,.055],10)
    with k.at(x,y,h,a): k.sweep('steel_galv',smooth([(0,0,-.2),(0,-.2,.22),(0,-1.5,.34)],3),.04,6); k.box('steel_dark',(0,-1.8,.35),(.30,.85,.10),b=.03); pbox(k,'emis_farola',(0,-1.84,.292),(.22,.62,.02)); p = k.R@np.array((0,-1.84,.1))+k.T; LAMPS.append(tuple(p))
    pbox(k,'cal_gris',(x,y-.0,PAV+1.0),(.22,.22,.4)); k.col((x,y,1.5),(.24,.24,3.0),tag='metal'); k.grp = g
def senal(k, x, y, n, a=0., n2=None, h=2.35):
    g = k.grp; k.grp = 'dt'
    with k.at(x,y,PAV,a):
        k.cyl('steel_galv',(0,0,0),(0,0,h+.3),.028,7)
        for i, q in enumerate([n]+([n2] if n2 else [])): z = h-i*.66; rot(k,q,(0,-.034,z),.6); k.lathe('steel_alu',[(0,0),(.29,0),(.29,.012),(0,.012)],20,(0,-.024,z),axis=1) if q not in ('s_paso','s_dir','s_p','s_ceda','s_stop') else pbox(k,'steel_alu',(0,-.016,z),(.52 if q != 's_ceda' else .3,.014,.52 if q != 's_ceda' else .3))
    k.col((x,y,1.2),(.1,.1,2.4),tag='metal'); k.grp = g
def semaforo(k, x, y, a):
    g = k.grp; k.grp = 'dt'
    with k.at(x,y,PAV,a):
        k.lathe('steel_dark',[(.12,0),(.12,.05),(.06,.12),(.052,3.4),(0,3.42)],10); 
        for z, s, n in ((2.85,1.,3),(1.75,.62,2)):
            pbox(k,'steel_black',(0,-.16 if n == 3 else 0,z),(.28*s if n == 3 else .2,.18,.30*s*n)); 
            for i in range(n):
                zz = z+(n/2-.5-i)*.29*s; yy = -.26 if n == 3 else -.1; q = ('emis_rojo','semaforo_off','semaforo_off')[i] if n == 3 else ('semaforo_off','emis_verde')[i]; k.lathe(q,[(0,yy-.012),(.09*s,yy),(.09*s,yy+.02)],14,(0,0,zz),axis=1); k.lathe('steel_black',[(.11*s,yy-.10),(.115*s,yy),(.10*s,yy)],12,(0,0,zz+.012),axis=1)
        pbox(k,'steel_black',(0,-.06,2.85),(.06,.12,.08))
    k.col((x,y,1.5),(.18,.18,3),tag='metal'); k.grp = g
def bolardo(k, x, y): k.grp = 'dt'; k.lathe('steel_black',[(.075,0),(.075,.05),(.05,.08),(.05,.72),(.066,.74),(.066,.80),(.05,.86),(0,.9)],9,(x,y,PAV)); k.lathe('steel_alu',[(.052,.60),(.053,.61),(.053,.68),(.052,.69)],9,(x,y,PAV)); k.grp = 'vc'; k.col((x,y,.6),(.16,.16,.95),tag='metal')
def bolardos(k, x0, y0, x1, y1, paso=1.7): n = max(1,int(math.hypot(x1-x0,y1-y0)/paso)); [bolardo(k,x0+(x1-x0)*i/n,y0+(y1-y0)*i/n) for i in range(n+1)]
def banco(k, x, y, rz):
    with k.at(x,y,PAV,rz):
        k.grp = 'dt'; [pbox(k,'wood_plank',(0,-.2+i*.105,.45+(.012 if i in (0,4) else 0)),(1.8,.085,.035)) for i in range(5)]; [pbox(k,'wood_plank',(0,.27+i*.035,.58+i*.115),(1.8,.03,.09),R0=rotx(-.25)) for i in range(4)]
        for s in (-1,0,1): k.sweep('steel_black',smooth([(s*.78,-.26,0),(s*.78,-.22,.38),(s*.78,.2,.42),(s*.78,.30,.6),(s*.78,.40,.98)],3),.022,6); k.sweep('steel_black',smooth([(s*.78,.32,0),(s*.78,.2,.25),(s*.78,.1,.42)],3),.02,5)
        k.grp = 'vc'; k.col((0,0,.4),(1.8,.6,.8))
def papelera(k, x, y): k.lathe('puerta_verde',[(0,.16),(.19,.16),(.23,.80),(.25,.83),(.22,.84),(.2,.6),(0,.5)],14,(x,y,PAV)); k.cyl('steel_black',(x+.28,y,PAV),(x+.28,y,PAV+1.1),.022,6); pbox(k,'steel_black',(x+.24,y,PAV+.7),(.1,.05,.05)); k.col((x,y,.5),(.44,.44,.85))
def contenedor(k, x, y, rz, m='puerta_verde'):
    with k.at(x,y,PAV,rz):
        k.box(m,(0,0,.62),(1.42,.92,.92),b=.06); [pbox(k,m,(-.56+i*.28,-.475,.62),(.07,.03,.78),grp='dt') for i in range(5)]; k.box('car_trim',(0,.02,1.13),(1.56,1.04,.09),b=.03); k.sweep('car_trim',[(-.72,-.46,1.2),(-.72,0,1.33),(-.72,.46,1.24)],.05,6); k.sweep('car_trim',[(.72,-.46,1.2),(.72,0,1.33),(.72,.46,1.24)],.05,6); k.box('car_trim',(0,0,1.24),(1.42,.95,.14),b=.06); [k.cyl('steel_galv',(s*.72,-.2,1.0),(s*.9,-.2,1.0),.03,6) for s in (-1,1)]; [k.cyl('rubber',(sx*.56-.03,sy*.34,.09),(sx*.56+.03,sy*.34,.09),.09,10) for sx in (-1,1) for sy in (-1,1)]; k.col((0,0,.65),(1.5,1,1.3))
def jardinera(k, x, y, L, rz, rnd):
    with k.at(x,y,PAV,rz): k.box('concrete',(0,0,.26),(L,.62,.52),b=.03); k.sheet('soil',(-L/2+.07,-.24,.5),(L-.14,0,0),(0,.48,0)); [mata(k,(-L/2+.2+i*.24,rnd.uniform(-.12,.12),.48),rnd.uniform(.26,.42),12,rnd) for i in range(int((L-.3)/.24))]; k.col((0,0,.4),(L,.62,.8))
def marquesina(k, x, y, rz):
    with k.at(x,y,PAV,rz):
        [k.box('steel_dark',(s*1.9,.62,1.22),(.08,.08,2.44),b=.01) for s in (-1,0,1)]; k.box('steel_dark',(0,.1,2.5),(4.2,1.5,.09),b=.03); k.sheet('glass_clear',(-1.86,.62,.3),(3.72,0,0),(0,0,1.95)); k.sheet('glass_clear',(-1.9,.6,.3),(0,-1.0,0),(0,0,1.95)); k.box('steel_dark',(1.9,.12,1.25),(.14,1.0,2.0),b=.02); rot(k,'anuncio1',(1.975,.12,1.3),.92,(0,1,0),h=1.75,m='rotulo_luz'); rot(k,'anuncio2',(1.825,.12,1.3),.92,(0,-1,0),h=1.75,m='rotulo_luz'); [pbox(k,'wood_plank',(-.35,.36+i*.1,.46),(2.6,.08,.035)) for i in range(3)]; [pbox(k,'steel_dark',(-.35+s*1.0,.46,.23),(.05,.3,.46)) for s in (-1,1)]; pbox(k,'emis_int',(0,.1,2.44),(1.6,.1,.02)); k.col((0,.62,1.2),(3.9,.12,2.4)); k.col((1.9,.12,1.2),(.16,1.0,2.4)); k.col((-.35,.46,.25),(2.6,.35,.5))
def mesa_terraza(k, x, y, rnd, m='cal_blanco', sombrilla=None):
    k.grp = 'dt'; k.lathe('steel_alu',[(.24,0),(.03,.04),(.025,.70),(.02,.71)],10,(x,y,PAV)); k.lathe('steel_alu',[(0,.71),(.33,.71),(.345,.725),(.33,.74),(0,.74)],20,(x,y,PAV)); n = rnd.choice((2,3,4)); o = rnd.uniform(0,6)
    for i in range(n):
        a = o+i*2*PI/n
        with k.at(x+math.cos(a)*.66,y+math.sin(a)*.66,PAV,a-PI/2): [k.cyl('steel_alu',(sx*.2,sy*.19,0),(sx*.18,sy*.17,.44 if sy < 0 else .82),.011,5) for sx in (-1,1) for sy in (-1,1)]; [pbox(k,m,(-.17+j*.085,0,.45),(.07,.4,.015)) for j in range(5)]; [pbox(k,m,(0,.185,.60+j*.1),(.4,.014,.06)) for j in range(3)]
    if rnd.random() < .7: [k.lathe(rnd.choice(('cal_blanco','brass','glaze')),[(.03,.74),(.035,.82),(.03,.83)],8,(x+math.cos(q)*.16,y+math.sin(q)*.16,PAV)) for q in (.5,3.3)]
    if sombrilla:
        k.cyl('steel_alu',(x,y,PAV+.74),(x,y,PAV+2.55),.022,7); P, N, U, F = [], [], [], []
        for i in range(8):
            a, b = i*PI/4+.39, (i+1)*PI/4+.39; q = [(x,y,PAV+2.6),(x+math.cos(a)*1.45,y+math.sin(a)*1.45,PAV+2.15),(x+math.cos(b)*1.45,y+math.sin(b)*1.45,PAV+2.15)]; nn = np.cross(np.array(q[1])-q[0],np.array(q[2])-q[0]); k.emit(sombrilla,q,[nn]*3,[(0,0)]*3,[(0,1,2)]); k.emit(sombrilla,q[::-1],[-nn]*3,[(0,0)]*3,[(0,1,2)]); k.emit(sombrilla,[q[1],q[2],np.array(q[2])-(0,0,.16),np.array(q[1])-(0,0,.16)][::-1],[nn]*4,[(0,0)]*4,[(0,1,2,3)])
    k.grp = 'vc'; k.col((x,y,.45),(.6,.6,.9))
def valla(k, x, y, rz, n='anuncio3'):
    with k.at(x,y,0,rz): [k.box('steel_dark',(s*1.9,.12,2.0),(.16,.16,4.0),b=.01) for s in (-1,1)]; k.box('steel_dark',(0,.05,4.1),(5.6,.16,2.9),b=.02); rot(k,n,(0,-.04,4.1),5.4,m='rotulo_luz'); [k.box('steel_black',(q*1.7,-.75,2.7),(.3,.14,.12)) for q in (-1,0,1)]; k.col((0,.12,1.5),(4.1,.3,3))
def boca(k, x, y): k.lathe('puerta_roja',[(.16,0),(.16,.05),(.1,.08),(.1,.55),(.13,.58),(.12,.66),(.05,.74),(0,.76)],12,(x,y,PAV)); [k.cyl('puerta_roja',(x,y,PAV+.45),(x+s*.18,y,PAV+.45),.05,8) for s in (-1,1)]; k.col((x,y,.5),(.3,.3,.8),tag='metal')
def suelo_d(k, n, x, y, w, a=0., z=.008, h=None): u = np.array((math.cos(a),math.sin(a),0)); v = np.array((-math.sin(a),math.cos(a),0)); rot(k,n,(x,y,z),w,u,v,off=0,m='pintura',h=h)
def cebra(k, x, y, horizontal, ancho=8.0, z=.007):
    """Franjas a lo largo de la marcha. `horizontal`: se cruza una calle que corre en x."""
    n = int(ancho/1.0); 
    for i in range(n):
        q = -ancho/2+.5+i*1.0+.0; k.sheet('line_white',(x-1.3,y+q-.25,z),(2.6,0,0),(0,.5,0),2,1) if horizontal else k.sheet('line_white',(x+q-.25,y-1.3,z),(.5,0,0),(0,2.6,0),1,2)
def desgaste(k, x0, y0, x1, y1, n, rnd):
    for i in range(n):
        x, y = rnd.uniform(x0,x1), rnd.uniform(y0,y1); q = rnd.random()
        if q < .5: suelo_d(k,'grieta',x,y,rnd.uniform(3,6),rnd.uniform(0,6.28),.004)
        elif q < .85: suelo_d(k,'alga',x,y,rnd.uniform(1.2,3),rnd.uniform(0,6.28),.005)
        else: suelo_d(k,'tapa',x,y,.72,0,.009)
