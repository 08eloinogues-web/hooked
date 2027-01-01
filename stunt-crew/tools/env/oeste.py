"""El oeste de Villagrís: la avenida y su glorieta, la gasolinera, el parque, los bloques nuevos y Las Afueras."""
import math, random, numpy as np
from kit import smooth, rotx, rotz
from fachadas import *
from urbano import *
from rotulos import RR
VW = -152.0; GC = (-152.0,10.0); GR = 14.0; GI = 6.4; AV = 6.5              # eje de la calle nueva, glorieta y media avenida
def hierba(k, a, b, c, d, z=.02, m='cesped'):
    k.grp = 'lm'; z > .04 and k.col(((a+c)/2,(b+d)/2,z/2),(c-a,d-b,z),tag='floor'); n = max(1,round((c-a)/16)); q = max(1,round((d-b)/16)); [k.sheet(m,(a+(c-a)*i/n,b+(d-b)*j/q,z),((c-a)/n,0,0),(0,(d-b)/q,0),uv=(a+(c-a)*i/n,b+(d-b)*j/q,a+(c-a)*(i+1)/n,b+(d-b)*(j+1)/q)) for i in range(n) for j in range(q)]; k.grp = 'vc'
def esquina(k, sx, sy, L=17.0):
    """Acera de una esquina de la glorieta: un cuadrado al que se le quita el círculo."""
    x0, y0 = GC; P, N, U, F = [], [], [], []; m = 14; k.grp = 'vc'; a0, a1 = math.asin((AV if False else RWX(sy))/GR), math.acos((RWX(sx,True))/GR)
    ex, ey = RWX(sx,True), RWX(sy); far = [(L,ey+(L-ey)*i/7) for i in range(8)]+[(L-(L-ex)*i/7,L) for i in range(1,8)]
    for i in range(m+1):
        a = a0+(a1-a0)*i/m; c, s = math.cos(a)*GR, math.sin(a)*GR; ox, oy = far[i]
        for q in (0,.5,1): P.append((x0+sx*(c+(ox-c)*q),y0+sy*(s+(oy-s)*q),PAV)); N.append((0,0,1)); U.append((P[-1][0],P[-1][1]))
    X = np.arange(ex,L,1.45); [k.col((x0+sx*(x+.725),y0+sy*(max(ey,math.sqrt(max(0,GR*GR-(x+.7)**2)))+L)/2,PAV/2),(1.45,L-max(ey,math.sqrt(max(0,GR*GR-(x+.7)**2))),PAV),tag='floor') for x in X if x+1.4 < L+.8]
    for o, u in (((math.sqrt(GR*GR-ey*ey)+L)/2,'x'),((math.sqrt(GR*GR-ex*ex)+L)/2,'y')): w = 2*(L-o); pbox(k,'bordillo',(x0+sx*(o if u == 'x' else ex),y0+sy*(ey if u == 'x' else o),PAV/2-.02),((w,.26) if u == 'x' else (.26,w))+(PAV+.045,))
    for i in range(m):
        for j in (0,1): f = (i*3+j,i*3+j+1,i*3+j+4,i*3+j+3); F.append(f if sx*sy > 0 else f[::-1])
    k.emit('baldosa',P,N,U,F,raw=True)
    for i in range(m):
        a = a0+(a1-a0)*(i+.5)/m; w = GR*(a1-a0)/m; ang = math.atan2(sy*math.sin(a),sx*math.cos(a)); k.push((x0+math.cos(ang)*(GR+.1),y0+math.sin(ang)*(GR+.1),0),rz=ang); pbox(k,'bordillo',(0,0,PAV/2-.02),(.26,w-.02,PAV+.045)); k.pop()
def RWX(s, vert=False): return 4.0 if vert else AV
def suelo_oeste(k, road, pave, curb, RW, H, V0):
    x0, y0 = GC; W0 = VW-RW; E0 = VW+RW; Xe = V0-RW
    k.grp = 'lm'; road(x0-GR-3,y0-GR-3,x0+GR+3,y0+GR+3)                    # todo el cuadro de la glorieta
    road(x0+GR+3,y0-AV,Xe,y0+AV); road(-212,y0-RW,x0-GR-3,y0+RW)
    road(W0,y0+GR+3,E0,H[0]+RW); road(W0,H[2]-RW,E0,y0-GR-3); road(E0,H[0]-RW,Xe,H[0]+RW); road(E0,H[2]-RW,Xe,H[2]+RW)
    for sx in (-1,1):
        for sy in (-1,1): esquina(k,sx,sy) if sx > 0 else esquina_o(k,sy,RW)
    # isleta: bordillo, aro de piedra, césped y un olivo viejo con su letrero
    k.grp = 'vc'; [ (k.push((x0+math.cos(a)*GI,y0+math.sin(a)*GI,0),rz=a), pbox(k,'bordillo',(0,0,.09),(.3,GI*2*PI/40-.02,.24)), k.pop()) for a in np.arange(40)*2*PI/40]; k.lathe('adoquin',[(GI-.12,.2),(GI-1.5,.26)][::-1],40,(x0,y0,0)); k.lathe('piedra',[(GI-1.5,.2),(GI-1.5,.62),(GI-1.95,.62),(GI-1.95,.4)][::-1],40,(x0,y0,0)); k.lathe('cesped',[(GI-1.95,.52),(GI-3.2,.72),(0,.95)][::-1],32,(x0,y0,0)); k.col((x0,y0,.35),(8.6,8.6,.7)); [k.col((x0,y0,.35),(GI*1.7,GI*.9,.6),R=rotz(q)) for q in (0,PI/3,2*PI/3)]
    arbol(k,x0,y0,1.35,402,False,'olmo',.9); r = random.Random(4); [mata(k,(x0+math.cos(a)*3.6,y0+math.sin(a)*3.6,.62),.42,14,r,'follaje') for a in np.arange(22)*2*PI/22]
    for a in (0,PI): 
        with k.at(x0,y0,0,a): k.box('piedra',(0,-GI+1.0,.75),(4.6,.4,.9),b=.04); rot(k,'afueras',(0,-GI+.79,.78),4.0,off=.012)
    # aceras de los tramos
    m = 2.6; pave(E0,y0+GR+3,E0+m,H[0]-RW); pave(W0-m,y0+GR+3,W0,H[0]+RW); pave(E0,H[2]+RW,E0+m,y0-GR-3); pave(W0-m,H[2]-RW,W0,y0-GR-3); pave(x0+GR+3,y0+AV,Xe-0,y0+AV+3.2); pave(x0+GR+3,y0-AV-3.2,Xe,y0-AV)
    pave(E0+m,H[0]-RW-m,Xe,H[0]-RW); pave(W0-m,H[0]+RW,Xe,H[0]+RW+m); pave(E0+m,H[2]+RW,Xe,H[2]+RW+m); pave(W0-m,H[2]-RW-m,Xe,H[2]-RW); pave(-212,y0+RW,x0-GR-3,y0+RW+1.6); pave(-212,y0-RW-1.6,x0-GR-3,y0-RW)
    def bord(ax,ay,bx,by):
        L = math.hypot(bx-ax,by-ay); n = max(1,int(L/3)); [pbox(k,'bordillo',(ax+(bx-ax)*(i+.5)/n,ay+(by-ay)*(i+.5)/n,PAV/2-.02),((L/n-.02,.26) if ay == by else (.26,L/n-.02))+(PAV+.045,)) for i in range(n)]
    for x in (E0,W0): bord(x,y0+GR+3,x,H[0]-RW if x == E0 else H[0]+RW); bord(x,H[2]+RW if x == E0 else H[2]-RW,x,y0-GR-3)
    for y in (y0+AV,y0-AV): bord(x0+GR+3,y,Xe,y)
    for y in (H[0]-RW,H[2]+RW): bord(E0,y,Xe,y)
    for y in (H[0]+RW,H[2]-RW): bord(W0,y,Xe,y)
    for y in (y0+RW,y0-RW): bord(-212,y,x0-GR-3,y)
    # pintura
    k.grp = 'vc'; line = lambda x,y,w,h: k.sheet('line_white',(x-w/2,y-h/2,.006),(w,0,0),(0,h,0),max(1,int(w/3)),max(1,int(h/3)))
    [line(x,y0,2.4,.13) for x in np.arange(x0+GR+8,Xe-6,5)]; [line((x0+GR+3+Xe)/2-1,y0+s*4.05,Xe-x0-GR-14,.12) for s in (-1,1)]
    for y1,y2 in ((y0+GR+8,H[0]-9),(H[2]+9,y0-GR-8)): [line(VW,y,.13,2.2) for y in np.arange(y1,y2,5)]
    for y in (H[0],H[2]): [line(x,y,2.2,.13) for x in np.arange(VW+9,V0-8,5)]
    [line(x,y0,2.2,.13) for x in np.arange(-206,x0-GR-6,5)]
    cebra(k,x0+GR+4.6,y0,True,2*AV-1); cebra(k,V0-RW-1.7,y0,True,2*AV-1); cebra(k,x0-GR-4.6,y0,True,7); cebra(k,VW,y0+GR+4.6,False,7); cebra(k,VW,y0-GR-4.6,False,7); cebra(k,VW,H[0]-5.6,False,7); cebra(k,VW,H[2]+5.6,False,7); cebra(k,V0-5.6,H[0],True,7); cebra(k,V0-5.6,H[2],True,7)
    for a,r_ in ((0,GR-1.6),(PI/2,GR-1.6),(PI,GR-1.6),(-PI/2,GR-1.6)):       # ceda el paso
        for i in range(5): t = a-.06-.075*i*(1 if True else 1); w = .5; c, s = math.cos(t), math.sin(t); k.emit('line_white',[(x0+c*GR-s*.22,y0+s*GR+c*.22,.007),(x0+c*GR+s*.22,y0+s*GR-c*.22,.007),(x0+c*(GR+.6)+s*.22,y0+s*(GR+.6)-c*.22,.007),(x0+c*(GR+.6)-s*.22,y0+s*(GR+.6)+c*.22,.007)],[(0,0,1)]*4,[(0,0)]*4,[(0,1,2,3)])
    [suelo_d(k,'flecha',x,y,1.0,a) for x,y,a in ((-116,y0+2,PI/2),(-132,y0-2,-PI/2),(VW+2,44,0),(VW-2,-34,PI))]
    r = random.Random(12); desgaste(k,-138,y0-6,-102,y0+6,7,r); desgaste(k,VW-3,24,VW+3,60,6,r); desgaste(k,VW-3,-46,VW+3,-6,6,r)
def esquina_o(k, sy, RW):
    """Lado oeste: la carretera es estrecha a los dos lados."""
    global AV; v, AV = AV, RW; esquina(k,-1,sy); AV = v
def gasolinera(k):
    """Marquesina con seis surtidores, tienda y tótem de precios. Frente a la glorieta."""
    x0, x1, y0, y1 = -145.4, -112.4, -27.0, .2; k.grp = 'lm'; [k.sheet('cemento',(a,b,.03),(c-a,0,0),(0,d-b,0),uv=(a,b,c,d)) for a,b,c,d in ((x0,y0,-129,-17),(-129,y0,x1,-17),(x0,-17,-129,-7),(-129,-17,x1,-7),(-135,-7,x1,y1))]; k.grp = 'vc'
    cx, cy, w, d, h = -128.5, -10.0, 17.0, 11.0, 5.0; k.box('paint_white',(cx,cy,h+.35),(w,d,.7),b=.04); [k.box('puerta_azul',c,s,b=.02) for c,s in (((cx,cy-d/2-.03,h+.35),(w+.1,.08,.74)),((cx,cy+d/2+.03,h+.35),(w+.1,.08,.74)),((cx-w/2-.03,cy,h+.35),(.08,d+.1,.74)),((cx+w/2+.03,cy,h+.35),(.08,d+.1,.74)))]; [k.box('emis_int',c,s) for c,s in (((cx,cy-d/2-.06,h+.03),(w,.05,.05)),((cx,cy+d/2+.06,h+.03),(w,.05,.05)))]
    rot(k,'gaso',(cx,cy+d/2+.08,h+.36),5.2,(-1,0,0),m='rotulo_luz'); rot(k,'gaso',(cx,cy-d/2-.08,h+.36),5.2,m='rotulo_luz')
    for i in range(3):
        for j in range(2): pbox(k,'emis_int',(cx-5.6+i*5.6,cy-2.6+j*5.2,h-.02),(1.2,.6,.04)); LAMPS.append((cx-5.6+i*5.6,cy-2.6+j*5.2,h-.25)) if j == i%2 else None
    for i in (-1,1):
        x = cx+i*4.6; k.box('bordillo',(x,cy,.11),(1.2,7.6,.22),b=.05); [k.cyl('paint_white',(x,cy+s*3.2,.2),(x,cy+s*3.2,h),.16,12) for s in (-1,1)]; k.col((x,cy,.12),(1.2,7.6,.24))
        for s in (-1,1):
            y = cy+s*1.4
            with k.at(x,y,.2,0):
                k.box('paint_white',(0,0,.85),(.62,1.0,1.7),b=.05); k.box('puerta_azul',(0,0,1.86),(.66,1.04,.32),b=.03); [k.box('steel_black',(q*.315,0,1.25),(.02,.62,.42),b=.004) for q in (-1,1)]; [k.sheet('emis_led',(q*.328,-q*.22,1.28),(0,q*.44,0),(0,0,.12)) for q in (-1,1)]
                for q in (-1,1):
                    for g_ in (-1,0,1): k.box(('puerta_verde','puerta_roja','steel_black')[g_+1],(q*.34,g_*.26,.72),(.07,.09,.26),b=.02); k.sweep('car_trim',smooth([(q*.36,g_*.26,.6),(q*.62,g_*.30,.25),(q*.5,g_*.4,.9),(q*.33,g_*.42,1.62)],4),.018,6)
                k.col((0,0,.9),(.66,1.04,2.0),tag='metal')
        k.lathe('puerta_roja',[(0,.22),(.13,.22),(.13,.72),(.05,.82),(0,.82)],10,(x,cy+3.7,0)); papelera(k,x,cy-3.7)
    with k.at(-138.5,-20.0,0,0):                                         # la tienda, con sus neveras
        w, d, h = 17.0, 6.6, 3.9; k.grp = 'lm'; [k.sheet(m,o,u,(0,0,h),2,1) for m,o,u in (('aplacado',(0,-d,0),(w,0,0)),('aplacado',(w,-d,0),(0,d,0)),('aplacado',(0,0,0),(0,-d,0)))]; k.sheet('aplacado',(w,0,2.95),(-w,0,0),(0,0,h-2.95)); [k.sheet('aplacado',(a,0,0),(b-a,0,0),(0,0,2.95)) for a,b in ((w,w-.5),(3.0,0))]; k.sheet('roof',(0,-d,h),(w,0,0),(0,d,0)); k.grp = 'vc'
        with k.at(w,0,0,PI): pbox(k,'steel_dark',(w/2-1.2,-.1,3.3),(13.6,.26,.8)); rot(k,'gaso',(w/2-1.2,-.24,3.3),4.6,m='rotulo_luz'); escaparate(k,.5,5.6,.4,2.95,2.4,random.Random(3),'comida'); escaparate(k,8.0,14.0,.4,2.95,2.4,random.Random(5),'comida'); [(luz_tienda(k,a,b,.4,2.95,.05),carpinteria(k,a,b,.4,2.95,.05,'steel_alu',max(1,round((b-a)/1.6)))) for a,b in ((.5,5.6),(8.0,14.0))]; k.sheet('aplacado',(.5,0,0),(5.1,0,0),(0,0,.4)); k.sheet('aplacado',(8.0,0,0),(6.0,0,0),(0,0,.4)); glass(k,'escaparate',(5.6,1.2,0),(2.4,0,0),(0,0,2.95)); luz_tienda(k,5.7,7.9,0.05,2.9,.1); carpinteria(k,5.7,7.9,.05,2.9,.1,'steel_alu',2); rot(k,'abierto',(6.2,.06,2.2),.7); k.box('concrete',(w/2,-.7,.06),(w,1.6,.12),b=.02); [k.box('paint_white',(1.2+i*.95,-.45,.98),(.8,.6,1.72),b=.03) or k.sheet('escaparate',(.86+i*.95,-.757,.4),(.68,0,0),(0,0,1.2),grp='vc') for i in range(2)]; pbox(k,'paint_white',(13.0,-.5,.7),(1.4,.7,1.1)); [k.lathe('naranja',[(0,0),(.13,0),(.13,.5),(.06,.58),(.06,.66),(0,.66)],10,(12.5+i*.32,-.5,1.25)) for i in range(4)]
        k.col((w/2,-d/2,h/2),(w,d,h)); [k.box('steel_galv',(4+i*4,-3,h+.4),(1.4,1.0,.7),b=.03) for i in range(2)]
    with k.at(-114.6,-18.5,0,0):                                         # lavado de coches a mano
        [k.box('steel_dark',(sx*2.4,sy*3.2,1.6),(.16,.16,3.2),b=.01) for sx in (-1,1) for sy in (-1,1)]; k.box('puerta_azul',(0,0,3.3),(5.2,6.9,.3),b=.03); k.sheet('glass_clear',(2.4,-3.2,.2),(0,6.4,0),(0,0,2.6)); rot(k,'lavado',(0,3.46,3.3),2.9,(-1,0,0),off=.02,m='rotulo_luz',h=.28); k.sheet('steel_grate',(-1.8,-.15,.045),(3.6,0,0),(0,.3,0)); k.box('puerta_azul',(1.9,-2.7,.8),(.5,.6,1.5),b=.04); k.sweep('car_trim',smooth([(1.6,-2.7,1.2),(1.2,-2.4,.3),(1.0,-1.6,.08),(1.6,-1.2,.06)],4),.02,6); [k.col((sx*2.4,sy*3.2,1.6),(.2,.2,3.2),tag='metal') for sx in (-1,1) for sy in (-1,1)]; k.col((1.9,-2.7,.8),(.5,.6,1.5))
    with k.at(-138.4,-3.4,PAV,-PI*.75): k.box('steel_dark',(0,.0,3.0),(1.7,.24,6.0),b=.03); [rot(k,'precios',(0,q*.125,3.9),1.55,(-q,0,0),m='rotulo_luz') for q in (-1,1)]; k.col((0,0,1.5),(1.7,.3,3))
    k.grp = 'vc'; [k.box('concrete',(x1+.1,y0+1+i*3.0,.3),(.24,2.9,.6),b=.02) for i in range(9)]; k.col((x1+.1,(y0+y1)/2,1),(.3,y1-y0,2))
def bloques(k, hilera):
    """Pisos de los ochenta: seis plantas de terrazas, bajos comerciales y portal de aluminio."""
    L = [(13.4,19.9,'cal_blanco',5,'tienda',dict(st='moderno',sign='super')),(11.6,22.8,'set_brick',6,'casa',dict(st='moderno')),(12.0,19.9,'cal_ocre',5,'tienda',dict(st='moderno',sign='gym'))]; hilera(k,-147.0,-43.4,0,L,11.5,(True,True))
    k.grp = 'lm'; k.sheet('cemento',(-147.4,-31.8,.03),(37.8,0,0),(0,4.8,0),2,1); k.grp = 'vc'; [k.sheet('line_white',(-145+i*2.7,-31.6,.036),(.1,0,0),(0,4.2,0)) for i in range(13)]
def parque(k, hilera=None):
    x0, x1, y0, y1 = -145.4, -109.8, 19.8, 57.4; r = random.Random(41); hierba(k,x0,27,x1,y1,.13); hierba(k,-135,y0,x1,27,.13); cx, cy = -127.5, 38.0; k.grp = 'vc'
    def senda(P, w=1.25):
        P = np.array(smooth([(x,y,0) for x,y in P],6)); V, N, U, F = [], [], [], []
        for i, p in enumerate(P): t = P[min(i+1,len(P)-1)]-P[max(i-1,0)]; t /= np.linalg.norm(t); n = np.array((-t[1],t[0],0)); [(V.append(p+n*s*w+np.array((0,0,.15))),N.append((0,0,1)),U.append((V[-1][0],V[-1][1]))) for s in (-1,1)]
        for i in range(len(P)-1): F.append((2*i+1,2*i,2*i+2,2*i+3)[::-1])
        q = np.cross(np.array(V[F[0][1]])-V[F[0][0]],np.array(V[F[0][2]])-V[F[0][0]]); F = F if q[2] > 0 else [f[::-1] for f in F]; k.emit('albero',V,N,U,F,raw=True)
    k.lathe('albero',[(0,.152),(9.6,.152)][::-1],48,(cx,cy,0)); senda([(-137,25.6),(-135,29),(-133,33),(cx-6,cy-3)]); senda([(x1+.5,y0+1),(-116,25),(-119,32),(cx+6,cy-4)]); senda([(x0-.5,y1-1),(-139,50),(-135,44),(cx-7,cy+3)]); senda([(x1,y1-1),(-117,51),(-120,45),(cx+6,cy+4)]); senda([(cx,cy+7),(-128,52),(-127,y1+.5)])
    # estanque con surtidor, y su barandilla baja
    k.lathe('piedra',[(4.9,.1),(4.9,.5),(5.3,.52),(5.35,.14)][::-1],48,(cx,cy,0)); k.lathe('piedra',[(4.9,.1),(4.9,.5)],48,(cx,cy,0)); k.lathe('agua',[(0,.36),(4.92,.36)][::-1],48,(cx,cy,0)); k.lathe('piedra',[(.0,.2),(.7,.2),(.55,.7),(.3,.85),(.22,1.3),(.9,1.55),(.95,1.62),(.2,1.55),(.12,2.0),(0,2.05)],20,(cx,cy,0)); [k.col((cx,cy,.3),(9.6,4.4,.55),R=rotz(q)) for q in (0,PI/4,PI/2,3*PI/4)]
    [banco(k,cx+math.cos(a)*7.6,cy+math.sin(a)*7.6,a-PI/2) for a in np.arange(6)*PI/3+.3]; [papelera(k,cx+math.cos(a)*7.8,cy+math.sin(a)*7.8) for a in (.85,3.9)]; [farola(k,cx+math.cos(a)*8.9,cy+math.sin(a)*8.9,a+PI/2) for a in (0,PI/2+.2,PI,-PI/2-.2)]
    # juegos: tobogán, columpios y un caballito, en su foso de arena
    gx, gy = -138.6, 38.5; k.sheet('albero',(gx-4,gy-4.6,.155),(8,0,0),(0,9.2,0),grp='vc'); [k.box('wood_plank',c,s,b=.03) for c,s in (((gx,gy-4.7,.2),(8.2,.18,.26)),((gx,gy+4.7,.2),(8.2,.18,.26)),((gx-4.1,gy,.2),(.18,9.4,.26)),((gx+4.1,gy,.2),(.18,9.4,.26)))]
    [k.cyl('puerta_roja',(gx-2.6,gy+q+s*.55,.15),(gx-2.2,gy+q,2.5),.045,7) for q in (-1.9,1.9) for s in (-1,1)]; k.cyl('puerta_roja',(gx-2.2,gy-2.1,2.5),(gx-2.2,gy+2.1,2.5),.045,7); [(k.cyl('steel_galv',(gx-2.2,gy+q+s*.22,2.5),(gx-2.2,gy+q+s*.22,.62),.008,4),pbox(k,'car_trim',(gx-2.2,gy+q,.6),(.22,.5,.04))) for q in (-.8,.8) for s in (-1,1)]; k.col((gx-2.3,gy,1.2),(.5,4.6,2.4))
    k.box('wood_plank',(gx+1.9,gy+2.6,1.5),(1.2,1.2,.08)); [k.cyl('wood_plank',(gx+1.9+a*.55,gy+2.6+b*.55,.15),(gx+1.9+a*.55,gy+2.6+b*.55,2.9),.06,7) for a in (-1,1) for b in (-1,1)]; [k.emit('puerta_azul',[(gx+1.9-.8,gy+2.6+s*.8,2.85),(gx+1.9+.8,gy+2.6+s*.8,2.85),(gx+1.9+.8,gy+2.6,3.5),(gx+1.9-.8,gy+2.6,3.5)][::s],[(0,s,1.2)]*4,[(0,0)]*4,[(0,1,2,3)][::1]) for s in (-1,1)]; S_ = np.array(smooth([(gx+1.9,gy+2.0,1.5),(gx+1.9,gy+.9,1.05),(gx+1.9,gy-.4,.42),(gx+1.9,gy-1.2,.32)],4)); [k.beam('cal_ocre',a,b,.5,.03) for a,b in zip(S_,S_[1:])]; [k.sweep('puerta_roja',S_+np.array((s*.27,0,.08)),.03,5) for s in (-1,1)]; [k.cyl('steel_galv',(gx+2.15,gy+3.3,.3+i*.28),(gx+1.65,gy+3.3,.3+i*.28),.018,5) for i in range(5)]; k.col((gx+1.9,gy+1.6,.8),(1.3,3.8,1.6))
    # quiosco de música
    qx, qy = -116.5, 38.0; k.lathe('piedra',[(0,.13),(3.1,.13),(3.1,.7),(0,.7)],8,(qx,qy,0)); [k.lathe('puerta_verde',[(.09,0),(.06,.1),(.05,2.6),(.1,2.75)],8,(qx+math.cos(a)*2.7,qy+math.sin(a)*2.7,.7)) for a in np.arange(8)*PI/4+PI/8]; k.lathe('zinc',[(3.4,3.42),(3.3,3.55),(1.6,4.25),(.5,4.8),(.12,5.4),(0,5.5)],8,(qx,qy,0)); k.lathe('puerta_verde',[(3.2,3.3),(3.45,3.3),(3.45,3.45),(3.2,3.45)],8,(qx,qy,0)); [k.cyl('puerta_verde',(qx+math.cos(a)*2.7,qy+math.sin(a)*2.7,1.55),(qx+math.cos(a+PI/4)*2.7,qy+math.sin(a+PI/4)*2.7,1.55),.03,5) for a in np.arange(1,8)*PI/4+PI/8]; k.col((qx,qy,.4),(5.6,5.6,.7)); k.box('piedra',(qx-3.3,qy,.28),(.7,1.6,.3),b=.02); mark(k,'parque',cx,cy-6.4,.15,0)
    for i, (x,y,s,t) in enumerate(((-142,54,1.25,'pino'),(-134,55,1.2,'platano'),(-121,55,1.3,'platano'),(-112.5,54,1.1,'pino'),(-143,46,1.1,'olmo'),(-143,29,1.2,'platano'),(-131,23,1.25,'olmo'),(-127.5,22.5,1.1,'palmera'),(-120,22,1.2,'platano'),(-112,28,1.2,'olmo'),(-111.8,46,1.15,'platano'),(-133,49,1.0,'cipres'),(-122,48,1.0,'cipres'),(-132,27,1.0,'naranjo'),(-122.5,28,1.0,'naranjo'))): arbol(k,x,y,s,500+i,False,t,.13)
    [mata(k,(r.uniform(x0+1,x1-1),r.uniform(y0+1,y1-1),.13),r.uniform(.16,.3),8,r) for _ in range(70) if True]
    for y in (y0-.2,y1+.2):                                            # setos y arco de entrada
        for a,b in ((-133 if y < 30 else x0+4,-131),(-124,x1-4)): seto(k,a,b,y,r)
    
    with k.at(-140.2,25.0,PAV,-PI/4): k.box('piedra',(0,0,.62),(4.0,.36,1.0),b=.03); rot(k,'parque',(0,-.19,.64),3.6,off=.02); k.col((0,0,.6),(4,.4,1.2))
def seto(k, a, b, y, r, z=.13, h=.9):
    k.box('seto',((a+b)/2,y,z+h/2),(b-a,.62,h),b=.12); k.col(((a+b)/2,y,z+h/2),(b-a,.62,h)); [mata(k,(x,y+r.uniform(-.3,.3),z+h*r.uniform(.3,.98)),.22,7,r) for x in np.arange(a,b,.3)]
def chalet(k, var, seed, name=None):
    """Una casa con jardín. Parcela de 16 × 25, entrada por -y."""
    r = random.Random(seed); W, D = 16.0, 25.0; hierba(k,.0,.3,W,D,.1); k.grp = 'vc'; m = ('cal_blanco','cal_ocre','aplacado')[var]
    # cerca: murete, pilares, reja, verja y buzón
    for a,b in ((0,2.2),(6.2,9.2),(10.6,W)): pbox(k,'cal_blanco',((a+b)/2,.12,.35),(b-a,.22,.7)); pbox(k,'concrete',((a+b)/2,.12,.73),(b-a+.06,.3,.07)); reja_balcon(k,a+.05,b-.05,.12,.74,.85,False,.14); k.col(((a+b)/2,.12,.9),(b-a,.25,1.8))
    [pbox(k,'cal_blanco',(x,.12,.95),(.36,.36,1.9)) or pbox(k,'concrete',(x,.12,1.94),(.46,.46,.09)) for x in (2.2,6.2,9.2,10.6)]; reja_balcon(k,9.4,10.4,.12,.18,1.4,False,.12); [pbox(k,'wood_dark',(2.4+i*.32,-.0,.95),(.28,.05,1.5)) for i in range(0)]; k.box('steel_black',(8.9,-.10,1.15),(.3,.14,.36),b=.02)
    for x in (0,W): seto(k,0,0.01,-50,r) if False else (pbox(k,'cal_blanco',(.055 if x == 0 else W-.055,D/2,.8),(.10,D-.1,1.6)),k.col((x,D/2,.9),(.25,D,1.8)))
    pbox(k,'cal_blanco',(W/2,D,.8),(W,.2,1.6)); k.col((W/2,D,.9),(W,.25,1.8)); k.sheet('baldosa',(2.3,0,.115),(3.8,0,0),(0,8,0),grp='vc'); [k.box('concrete',(9.9,1.0+i*.95,.12),(1.1,.7,.06),b=.02) for i in range(6)]
    hx, hy, w, d = 2.0, 7.2, 12.0, 9.5; h = 6.5 if var != 2 else 6.2
    with k.at(hx,hy,.1,0):
        op, P = [], []; o, p = portal(k,7.9,r,'moderno' if var == 2 else 'viejo',2.55,1.1); op += o; P.append(p); o, p = garaje(k,.5,3.8,r); op += o; P.append(p); V = [(9.3,11.2,.95,2.4,'v'),(5.0,6.2,1.1,2.4,'r'),(.9,2.4,3.7,5.0,'v'),(4.6,6.0,3.05,5.2,'b'),(7.4,8.9,3.05,5.2,'b'),(9.8,11.2,3.7,5.0,'v')] if var != 2 else [(9.2,11.6,.5,2.5,'t'),(5.0,6.4,1.2,2.4,'t'),(.6,5.6,3.4,5.4,'t'),(6.6,11.4,3.4,5.4,'t')]
        op += V; cortes(k,w,h,m,op,.7,'zocalo' if var < 2 else 'aplacado'); st = 'viejo' if var < 2 else 'moderno'
        for a,b,c,e,t in op:
            if t in 'vbr': ventana(k,a,b,c,e,'viejo',r,t,'cal_blanco')
            elif t == 't': jambas(k,a,b,c,e,.2); glass(k,'ventana',(a,.2,c),(b-a,0,0),(0,0,e-c)); carpinteria(k,a,b,c,e,.17,'steel_dark',max(2,round((b-a)/1.3)))
        [p() for p in P]; k.grp = 'vc'
        with k.at(0,d,0,-PI/2): frente(k,d,h,m,1,'viejo',r,'ciego',lado=True)
        with k.at(w,0,0,PI/2): frente(k,d,h,m,1,'viejo',r,'ciego',lado=True)
        with k.at(w,d,0,PI): op = [(1,3.4,.2,2.3,'t'),(5,7.4,.2,2.3,'t'),(1.4,2.8,3.7,5,'t'),(5,6.4,3.7,5,'t'),(8.6,10,3.7,5,'t')]; cortes(k,w,h,m,op,.7); [(jambas(k,a,b,c,e,.2),glass(k,'ventana',(a,.2,c),(b-a,0,0),(0,0,e-c)),carpinteria(k,a,b,c,e,.17,'cal_blanco',2)) for a,b,c,e,_ in op]
        if var < 2:                                                    # cubierta a cuatro aguas
            a = 1.9; o_ = .6; A, B, C_, D_ = (-o_,-o_,h),(w+o_,-o_,h),(w+o_,d+o_,h),(-o_,d+o_,h); E, F_ = (d/2,d/2,h+a),(w-d/2,d/2,h+a); teja4(k,(A,B,F_,E)); teja4(k,(C_,D_,E,F_)); teja4(k,(B,C_,F_)); teja4(k,(D_,A,E)); pbox(k,'wood_dark',(w/2,d/2,h-.04),(w+2*o_,d+2*o_,.07)); [k.lathe('teja',[(0,0),(.1,0),(.1,1),(0,1)],8,(0,0,0)) for _ in range(0)]; k.beam('teja',E,F_,.2,.14); [k.beam('teja',p,q,.18,.12) for p,q in ((A,E),(D_,E),(B,F_),(C_,F_))]; [k.sweep('zinc',[(p[0],p[1],h-.08),(q[0],q[1],h-.08)],.06,7) for p,q in ((A,B),(C_,D_))]; pbox(k,'cal_blanco',(w*.7,d*.62,h+1.6),(.7,.6,2.2)); pbox(k,'concrete',(w*.7,d*.62,h+2.74),(.86,.76,.08))
        else: pbox(k,'cal_blanco',(w/2,d/2,h+.16),(w+1.0,d+1.0,.34)); pbox(k,'steel_dark',(w/2,-.5,h+.16),(w+1.0,.03,.34)); [k.box('car_pantalla',(3+i*1.2,d*.6,h+.8),(1.05,1.7,.05),R=rotx(.5),b=.004) for i in range(4)]
        k.col((w/2,d/2,h/2),(w,d,h)); k.box('concrete',(7.9,-.8,.05),(2.0,1.7,.16),b=.02)
        if var != 2: k.box('concrete',(7.9,-.75,2.78),(2.2,1.6,.12),b=.02); [k.box('cal_blanco',(7.9+s*.95,-1.4,1.4),(.2,.2,2.7),b=.02) for s in (-1,1)]
    if var != 1:                                                       # piscina
        with k.at(4.4,20.4,0,0): k.box('baldosa',(0,0,.13),(7.0,5.0,.08),b=.01); k.box('piedra',(0,0,.17),(5.8,3.8,.08),b=.03); k.sheet('agua',(-2.6,-1.6,.215),(5.2,0,0),(0,3.2,0)); [k.sweep('steel_alu',smooth([(2.4,q,.2),(2.4,q,.95),(2.05,q,1.0),(1.95,q,.22)],3),.02,6) for q in (-.25,.25)]; [k.box('fabric_white',(-2+i*1.4,2.35+.25,.36),(.65,1.8,.08),b=.03) for i in range(2)]
    arbol(k,13.2,3.6,.85,seed,False,('naranjo','olmo','palmera')[var],.1); arbol(k,13.0,20.8,1.0,seed+1,False,('platano','cipres','naranjo')[var],.1); r2 = random.Random(seed); [mata(k,(r2.uniform(7,15.4),r2.uniform(.7,6.6),.1),r2.uniform(.2,.42),10,r2) for _ in range(14)]; [mata(k,(.45,y,.1),.5,12,r2) for y in np.arange(9,24,.9)]; k.grp = 'vc'
    if name: mark(k,name,9.9,-1.6,PAV,0); mark(k,name+'_coche',4.2,2.9,.12,PI); rot(k,'se_vende',(12.6,-.02,1.2),.95)
def teja4(k, P):
    """Faldón de teja: canales reales que bajan hacia el alero (primer lado)."""
    P = [np.array(p,float) for p in P]; u = P[1]-P[0]; L = np.linalg.norm(u); u /= L; tip = P[2:] ; n = np.cross(u,tip[0]-P[0]); n /= np.linalg.norm(n); n = n if n[2] > 0 else -n; v = np.cross(n,u); v = v if v[2] > 0 else -v; H = np.dot(tip[0]-P[0],v); a = np.dot(tip[-1]-P[0],u); b = np.dot(tip[0]-P[0],u); m = int(L/.115); V, N, U, F = [], [], [], []
    for i in range(m+1):
        x = L*i/m; t = min(1,x/a if x < a else 1.) if True else 0; t = x/a if x < a else (L-x)/(L-b) if x > b else 1.; h = H*max(0,min(1,t)); ph = i%4; z = (.0,.05,.075,.05)[ph]; nn = n+u*(-.7,-.5,0,.6)[ph]*(1 if ph else 0); 
        for q in (0,h): V.append(P[0]+u*x+v*q+n*z); N.append(nn); U.append((x,q))
    for i in range(m): f = (2*i,2*i+2,2*i+3,2*i+1); g = np.cross(V[f[1]]-V[f[0]],n); F.append(f)
    q = np.cross(V[2]-V[0],V[2*(m//2)+1]-V[0]); k.emit('teja',V,N,U,F if np.dot(q,n) > 0 else [f[::-1] for f in F])
MARKS = {}
def mark(k, n, x, y, z=0., yaw=0.):
    p = k.R@np.array((x,y,z),float)+k.T; d = k.R@np.array((math.sin(yaw),-math.cos(yaw),0)); MARKS[n] = [round(float(p[0]),2), round(float(p[2]),2), round(float(-p[1]),2), round(math.atan2(d[0],-d[1]),3)]
def afueras(k):
    for i, y in enumerate((27.0,43.0)):                              # frente a la calle, mirando al este
        with k.at(-158.8,y,0,PI/2): chalet(k,(0,2)[i],600+i*7,'chalet' if i == 0 else None)
    for i, y in enumerate((-23.0,-39.0)):                           # la tercera parcela es la villa (locales.py)
        with k.at(-158.8,y,0,PI/2): chalet(k,(1,0,2)[i],660+i*7)
    r = random.Random(5); hierba(k,-212,16,-184,72,.05); hierba(k,-212,-56,-184,4,.05); hierba(k,-184,15.6,-169,27,.05); hierba(k,-184,-7,-169,4.4,.05); hierba(k,-184,59,-158.6,68,.05)
    k.box('steel_galv',(-205,10,.75),(.12,7.6,.3),b=.02); [k.box('steel_galv',(-205,10+i*2.4,.4),(.1,.12,.8)) for i in (-1,0,1)]; [k.box('paint_accent' if i%2 else 'paint_white',(-204.8,7+i*.75,1.25),(.05,.74,.3)) for i in range(9)]; k.col((-205,10,1.5),(.4,90,3)); k.col((-205,40,1.5),(.4,70,3)); k.col((-205,-25,1.5),(.4,70,3)); valla(k,-186,2.6,PI+.3,'anuncio2')
    for i in range(16): x = -188-r.uniform(0,14); y = -52+i*7.8; abs(y-10) > 9 and not (-203 < x < -186 and -9 < y < 30) and arbol(k,x,y,r.uniform(.9,1.3),700+i,False,r.choice(('pino','cipres','olmo','pino')),.05)
def vida_oeste(k, H):
    O = 4.45; [farola_alta(k,x,10+s*(AV+.5),0 if s > 0 else PI) for x,s in ((-130,1),(-120,-1),(-110,1))]; [farola(k,VW+s*O,y,-PI/2 if s > 0 else PI/2) for y,s in ((30,1),(40,-1),(50,1),(58,-1),(-12,-1),(-22,1),(-32,-1),(-42,1))]; [farola(k,x,H[0]+O,0) for x in (-140,-124,-108)]; [farola(k,x,H[2]+O,0) for x in (-138,-122,-106)]; [farola_alta(k,GC[0]+math.cos(a)*15.6,GC[1]+math.sin(a)*15.6,a+PI/2+PI) for a in (PI/4,3*PI/4,5*PI/4,7*PI/4)]
    [arbol(k,x,10+s*(AV+1.6),1.0,440+i,True,'palmera') for i,(x,s) in enumerate(((-134.5,1),(-125,1),(-115.5,1),(-105,1),(-106,-1)))]; [arbol(k,VW+O+.5,y,.95,460+int(y)) for y in (35,45,54)]
    r = random.Random(8); marquesina(k,-117,10-AV-2.2,PI) if False else marquesina(k,-119.8,10+AV+1.7,0); senal(k,GC[0]+GR+7.2,10-AV-.5,'s_ceda',PI/2,'s_rotonda'); senal(k,VW+O,30-3,'s_ceda',PI,'s_rotonda'); senal(k,VW-O,-9,'s_ceda',0,'s_rotonda'); senal(k,-104,10+AV+.5,'s_30',PI/2); senal(k,VW-O,56,'s_paso',PI/2); jardinera(k,-128,10-AV-2.4,3,0,r); papelera(k,-122.8,10+AV+2.0)
    # pretil del sur y tapia del norte: hasta aquí llega el pueblo
    k.grp = 'vc'; [pbox(k,'concrete',(-206+i*6.0+3,H[2]-RWO-2.9,.55),(5.96,.3,1.1)) for i in range(18)]; k.col((-152,H[2]-RWO-2.9,1.5),(108,.4,3)); hierba(k,-212,-74,-112,H[2]-RWO-3.0,.0); [arbol(k,-196+i*9.5,H[2]-RWO-6.5-(i%3)*2,1.1,800+i,False,('pino','pino','cipres')[i%3],0) for i in range(9)]
    pbox(k,'cal_blanco',(-128,H[0]+7.2,1.1),(56,.24,2.2)); pbox(k,'teja',(-128,H[0]+7.2,2.26),(56.2,.5,.12)); k.col((-128,H[0]+7.2,1.5),(56,.3,3)); hierba(k,-212,H[0]+7.3,-100,H[0]+22,.05); [arbol(k,-152+i*6.4,H[0]+10+(i%3)*1.7,1.15,830+i,False,('cipres','pino','platano')[i%3],.05) for i in range(8)]; pbox(k,'cal_blanco',(-184.0,H[0]+6.6,.8),(50,.24,1.6)); k.col((-184,H[0]+6.6,1.5),(50,.3,3))
RWO = 4.0
