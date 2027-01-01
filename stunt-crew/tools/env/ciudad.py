"""BAJO MANO — Villagrís entera: barrio viejo, centro, Alta Vega, el polígono y el muelle, en un solo sitio.
Ejes de Blender (x derecha, y norte). Las calles van centradas en H y V; la línea de fachada queda a 6.6 m del eje.
Se hornea dos veces, con cielo y con farolas, y el juego mezcla las dos según la hora."""
import math, random, numpy as np
from kit import Kit, rotz, rotx, roty, smooth
from warehouse import tyre
from puerto import container, stack, crane, mast
from rotulos import RR
from fachadas import *
from urbano import *
import locales
import oeste; from oeste import mark, MARKS, hierba
PI = math.pi
H = (64.0, 10.0, -50.0); V = (-96.0, -40.0, 30.0, 92.0); RW, LF = 4.0, 6.6         # media calzada y línea de fachada
QUAY = -84.0; PAV = .16; PB = 3.7                                                  # borde del muelle, acera, altura del bajo
BOUNDS = (-214, -90, 324, 172); COLS = {}
INT = []
R = random.Random(11)

CAL = ('cal_ocre','cal_teja','cal_blanco','cal_rosa','cal_gris','cal_verde','set_brick','cal_ocre','cal_blanco')
def fachada(k, w, h, mat, floors, kind='casa', seed=0, d=9.0, sign=None, signw=None, extra=None, room=None, name=None, st='viejo', cab=(False,False)):
    """Una casa entera: frente hacia -y, medianeras (con huecos si dan a la calle), trasera y cubierta. `room` abre el bajo para entrar."""
    rnd = random.Random(seed*131+7); dx = w*.76; frente(k,w,h,mat,floors,st,rnd,kind,sign if kind in ('tienda','local') else None); k.grp = 'lm'
    for i, (x, y, rz) in enumerate(((0,d,-PI/2),(w,0,PI/2))):
        with k.at(x,y,0,rz):
            if cab[i] and h > 5: frente(k,d,h,mat,floors,'viejo' if st == 'viejo' else 'ensanche',rnd,'ciego',lado=True)
            else: k.grp = 'lm'; k.sheet(mat,(0,0,0),(d,0,0),(0,0,h),2,3)
    k.grp = 'lm'; k.sheet(mat if rnd.random() < .5 else 'plaster_old',(w,d,0),(-w,0,0),(0,0,h),2,3); k.grp = 'vc'
    if sign and kind == 'casa': r = RR[sign]; sw = signw or min(w*.8,.5/r[4]); sh = sw*r[4]; z = 3.45 if sh < .7 else PB+.55; k.box('letrero',(w/2,-.2,z),(sw+.16,.12,sh+.12),b=.012); rot(k,sign,(w/2,-.262,z),sw,m='rotulo_luz')
    tejado(k,w,d,h,rnd,st)
    if room: interior(k,w,d,room,(dx-.8,dx+.8),(w*.07,w*.60),name)
    else: k.col((w/2,d/2,h/2),(w,d,h))
    if extra: extra(k,w,d,rnd)
def interior(k, w, d, room, door, win, name):
    """El bajo por dentro: suelo, paredes, techo, luz siempre encendida y lo que pida cada negocio."""
    h = 3.35; t = .12; m, floor, fill = room; k.grp = 'lm'; k.sheet(floor,(t,0,.012),(w-2*t,0,0),(0,d-t,0),3,3); k.sheet('plaster_old',(t,d-t,h),(w-2*t,0,0),(0,-d+t,0),2,2); k.sheet(m,(t,.0,0),(0,d-t,0),(0,0,h),2,1); k.sheet(m,(w-t,d-t,0),(0,-d+t,0),(0,0,h),2,1); k.sheet(m,(t,d-t,0),(w-2*t,0,0),(0,0,h),2,1)
    for a,b,z0,z1 in ((0,win[0],0,h),(win[1],door[0],0,h),(door[1],w,0,h),(win[0],win[1],0,.8),(win[0],win[1],2.75,h),(door[0],door[1],2.65,h)): k.sheet(m,(b,.16,z0),(a-b,0,0),(0,0,z1-z0)); k.grp = 'vc'; pbox(k,m,((a+b)/2,.08,(z0+z1)/2),(b-a-.002,.14,z1-z0-.002),faces='xXzZ') if z0 or b-a > .3 else None; k.grp = 'lm'
    k.grp = 'vc'
    for c,s in (((w/2,d+.0,2),(w,.3,4)),((0,d/2,2),(.3,d,4)),((w,d/2,2),(.3,d,4)),((door[0]/2,.09,2),(door[0],.2,4)),(((door[1]+w)/2,.09,2),(w-door[1],.2,4)),((w/2,d/2,h+2),(w,d,3.9))): k.col(c,s)
    k.col((w/2,d/2,-.4),(w,d,.84),tag='floor'); n = max(1,round(d/4.2))
    for i in range(n): y = d*(i+.5)/n; k.box('emis_int',(w/2,y,h-.05),(1.5,.24,.05),b=.01); k.box('cal_blanco',(w/2,y,h-.02),(1.6,.34,.05),b=.01); p = k.R@np.array((w/2,y,h-.14))+k.T; q = k.R@np.array((w/2,y,0))+k.T; INT.append((tuple(p),tuple(q),w))
    fill(k,w,d); locales.apunta(k,name,w,d,h,door); mark(k,'puerta_'+name,(door[0]+door[1])/2,-1.4,PAV,0); mark(k,'dentro_'+name,(door[0]+door[1])/2,1.5,.02,0)
def mostrador(k, x, y, L, rz=0, top='wood_dark', m='panel_wood'):
    with k.at(x,y,0,rz): k.box(m,(0,0,.5),(L,.55,1.0),b=.012); [k.box(m,(-L/2+(i+.5)*L/4,-.285,.5),(L/4-.12,.02,.74),b=.01) for i in range(4)]; k.box(top,(0,-.03,1.03),(L+.1,.68,.05),b=.014); k.col((0,0,.52),(L,.6,1.05))
def estanteria(k, x, y, L, rz, rnd, kinds, hh=2.1, dep=.4):
    with k.at(x,y,0,rz):
        for s in (-1,1): pbox(k,'wood_dark',(s*L/2,0,hh/2),(.05,dep,hh))
        pbox(k,'wood_dark',(0,dep/2,hh/2),(L,.02,hh)); g = k.grp; k.grp = 'dt'
        for j in range(5):
            z = .1+j*(hh-.15)/4.4; pbox(k,'wood_plank',(0,0,z),(L,dep,.03)); x0 = -L/2+.12
            while x0 < L/2-.14:
                t = rnd.choice(kinds); s = rnd.uniform(.14,.24); hz = rnd.uniform(.14,.3)
                if t == 'lata': k.lathe(rnd.choice(('paint_accent','brass','glaze','puerta_azul','cal_verde','steel_galv')),[(0,0),(s*.42,0),(s*.42,hz*.8),(0,hz*.8)],12,(x0+s/2,-.03,z+.015)); 
                elif t == 'caja': pbox(k,rnd.choice(('cardboard','cal_teja','cal_ocre','puerta_azul','paper','cal_verde')),(x0+s/2,-.02,z+.015+hz/2),(s,.24,hz))
                elif t == 'bote': k.lathe(rnd.choice(('glaze','brass','terracotta','cal_blanco')),[(0,0),(s*.36,0),(s*.4,hz*.5),(s*.2,hz*.8),(s*.22,hz),(0,hz)],12,(x0+s/2,-.02,z+.015))
                elif t == 'rollo': k.lathe('canvas_rope',[(.04,0),(s*.5,0),(s*.5,.07),(.04,.07)],14,(x0+s/2,-.02,z+.015))
                x0 += s+rnd.uniform(.02,.12)
        k.grp = g; k.col((0,0,hh/2),(L,dep,hh))
def taburete(k, x, y): k.lathe('steel_black',[(0,0),(.2,0),(.2,.03),(.03,.05),(.03,.68),(0,.68)],14,(x,y,0)); k.lathe('puerta_roja',[(0,.68),(.17,.68),(.18,.72),(.16,.77),(0,.77)],16,(x,y,0))
def mesa(k, x, y, sillas=2, m='wood_dark'):
    k.lathe('steel_black',[(0,0),(.26,0),(.26,.02),(.035,.05),(.035,.7),(0,.7)],14,(x,y,0)); k.lathe(m,[(0,.7),(.4,.7),(.41,.72),(.4,.74),(0,.74)],22,(x,y,0)); k.col((x,y,.37),(.6,.6,.74))
    for i in range(sillas):
        with k.at(x+math.cos(i*2*PI/sillas+.4)*.68,y+math.sin(i*2*PI/sillas+.4)*.68,0,i*2*PI/sillas+.4-PI/2): k.grp = 'dt'; [pbox(k,'steel_alu',(sx*.18,sy*.18,.22),(.025,.025,.44)) for sx in (-1,1) for sy in (-1,1)]; pbox(k,'wood_plank',(0,0,.45),(.42,.4,.03)); pbox(k,'wood_plank',(0,.19,.74),(.42,.025,.22)); [pbox(k,'steel_alu',(sx*.18,.19,.65),(.025,.025,.42)) for sx in (-1,1)]; k.grp = 'vc'
# ---- negocios
def ferreteria(k,w,d):
    r = random.Random(4); mostrador(k,w*.36,d-2.6,w*.5); estanteria(k,w*.36,d-.42,w*.6,0,r,('lata','bote','rollo','caja'),2.5); estanteria(k,.42,d*.42,d*.5,PI/2,r,('lata','rollo','caja')); estanteria(k,w-.42,d*.62,d*.45,-PI/2,r,('bote','lata','caja'))
    for i in range(7): x = w*.12+i*.16; k.cyl('wood_pine',(x,d-.25,.0+1.0),(x,d-.35,2.9),.014,6)
    for i in range(3): maceta(k,w*.2+i*.4,1.0,.02,.13,r)
    for i in range(4): k.box('soil' if i%2 else 'canvas_rope',(w*.18+(i%2)*.05,2.0,.12+i*.17),(.62,.42,.17),b=.06)
    k.col((w*.2,2.0,.35),(.7,.5,.7)); mark(k,'amparo',w*.36,d-1.55,0,0); mark(k,'mostrador_ferreteria',w*.36,d-3.5,0,PI)
def bar(k,w,d):
    r = random.Random(9); mostrador(k,w*.36,d-2.3,w*.58,0,'wood_dark','cal_teja'); estanteria(k,w*.36,d-.4,w*.55,0,r,('bote','bote','lata'),2.4,.3); [taburete(k,w*.12+i*.75,d-3.0) for i in range(5)]; [mesa(k,x,y,3) for x,y in ((1.3,1.6),(w*.52,2.0),(1.4,3.6),(w-1.1,d*.55))]
    k.box('steel_alu',(w*.5,d-2.3,1.28),(.6,.4,.45),b=.03); [k.cyl('steel_black',(w*.5-.15+i*.3,d-2.55,1.2),(w*.5-.15+i*.3,d-2.68,1.16),.02,8) for i in range(2)]; [k.cyl('brass',(w*.24+i*.09,d-2.3,1.05),(w*.24+i*.09,d-2.3,1.4),.018,8) for i in range(3)]
    rot(k,'menu',(w-.13,d*.4,1.9),1.0,(0,1,0)) if False else rot(k,'menu',(.13,d*.5,1.9),1.1,(0,1,0)); mark(k,'marga',w*.36,d-1.35,0,0); mark(k,'barra',w*.22,d-3.1,0,PI); mark(k,'mesa_bar',1.35,2.35,0,PI)
def ultramarinos(k,w,d):
    r = random.Random(14); mostrador(k,w*.72,d*.55,2.2,-PI/2); [estanteria(k,w*.32,y,w*.36,0,r,('caja','lata','bote'),1.6) for y in (d*.34,d*.62)]; estanteria(k,w*.36,d-.42,w*.6,0,r,('caja','caja','lata'),2.4); estanteria(k,.42,d*.45,d*.6,PI/2,r,('caja','lata','bote'),2.2)
    k.box('steel_alu',(w-.55,d-.7,1.0),(.8,.7,2.0),b=.02); k.sheet('glass_clear',(w-.93,d-1.06,.3),(.76,0,0),(0,0,1.5)); mark(k,'salva',w*.86,d*.55,0,-PI/2*1); mark(k,'mostrador_ultra',w*.56,d*.55,0,PI/2)
def tiro(k,w,d):
    r = random.Random(3); y0 = 5.6; mostrador(k,w*.3,1.9,2.6,PI/2) if False else mostrador(k,1.9,2.6,2.4,PI/2); estanteria(k,.36,2.6,2.6,PI/2,r,('caja','caja','lata'),2.0,.3); mark(k,'samir',1.1,2.6,0,PI/2); mark(k,'mostrador_tiro',2.9,2.6,0,-PI/2)
    n = 3; W = (w-.4)/n
    for i in range(n+1): x = .2+i*W; k.box('panel_int',(x,y0,1.2),(.08,1.6,2.4),b=.01); k.col((x,y0,1.2),(.1,1.6,2.4))
    for i in range(n): x = .2+(i+.5)*W; k.box('wood_dark',(x,y0+.55,1.0),(W-.1,.4,.06),b=.012); k.box('panel_int',(x,y0+.68,.5),(W-.1,.06,.96)); k.col((x,y0+.6,.5),(W-.1,.3,1.0)); mark(k,f'calle{i}',x,y0,0,PI); mark(k,f'diana{i}',x,d-1.4-i*2.6,1.45,0)
    for i in range(6): k.box('rubber',(w/2,d-.5,.25+i*.5),(w-.4,.35,.46),R=rotx(-.25),b=.04)
    for i in range(3): rot(k,'cartel_tiro',(w-.125,1.4+i*1.2,1.8),.7,(0,-1,0)) if i == 1 else None
def lavanderia(k,w,d):
    for i in range(5):
        x = .85+i*.82
        k.box('cal_blanco',(x,d-.5,.48),(.74,.68,.92),b=.02); k.lathe('steel_alu',[(.2,0),(.25,0),(.25,.05),(.2,.05)],22,(x,d-.86,.45),1); k.lathe('car_glass',[(0,.02),(.2,.02)],20,(x,d-.87,.45),1); k.box('steel_galv',(x,d-.845,.85),(.7,.02,.12),b=.004); k.lathe('steel_dark',[(0,-.03),(.03,-.03),(.03,.02),(0,.02)],10,(x+.2,d-.86,.85),1); k.box('cal_blanco',(x,d-.5,1.42),(.74,.68,.92),b=.02); k.lathe('steel_alu',[(.2,0),(.25,0),(.25,.05),(.2,.05)],22,(x,d-.86,1.4),1); k.lathe('car_glass',[(0,.02),(.2,.02)],20,(x,d-.87,1.4),1)
    k.col((.85+1.64,d-.5,1),(4.2,.72,2)); k.box('wood_plank',(w*.4,d*.42,.45),(2.4,.45,.05),b=.012); [k.box('steel_black',(w*.4+s,d*.42,.22),(.05,.4,.42)) for s in (-1,1)]; k.col((w*.4,d*.42,.24),(2.4,.45,.48))
    for i in range(3): k.lathe('canvas_rope',[(0,0),(.2,0),(.27,.42),(.29,.42),(.27,.46)],16,(w-.6,d*.45+i*.7,0)); k.lathe('fabric_white',[(0,.44),(.24,.4),(.0,.5)][::-1] if False else [(.25,.38),(.16,.5),(0,.54)],14,(w-.6,d*.45+i*.7,0))
    mark(k,'caja_lavanderia',w*.72,d-1.5,0,PI); mark(k,'mostrador_lavanderia',w*.72,d-2.0,0,PI); k.box('steel_dark',(w*.78,d-.5,.6),(.7,.5,1.2),b=.02); k.box('emis_led',(w*.78,d-.755,1.0),(.3,.01,.1)); k.col((w*.78,d-.5,.6),(.7,.5,1.2))
def caseta_in(k,w,d):
    r = random.Random(8); estanteria(k,w*.42,d-.42,w*.65,0,r,('rollo','caja'),2.0); k.box('wood_plank',(.7,d*.4,.75),(.7,1.6,.05)); [k.box('wood_pine',(.7+sx*.28,d*.4+sy*.7,.37),(.06,.06,.74)) for sx in (-1,1) for sy in (-1,1)]; k.col((.7,d*.4,.4),(.7,1.6,.8)); mark(k,'mesa_caseta',1.6,d*.4,0,-PI/2)

def vacio(k,w,d): pass                                             # lo amuebla el juego: src/world/locales
def L_(w, h, mat, f, name, muro, suelo, sign=None, **q): return (w,h,mat,f,'local',{**({'sign':sign} if sign else {}),'room':(muro,suelo,vacio),'name':name,**q})

# ------------------------------------------------------------------ calles
def suelo(k):
    X0, X1 = -112., 108.; k.grp = 'lm'; Y0, Y1 = QUAY, 82.
    def road(a,b,c,d): n = max(1,round((c-a)/14)); m = max(1,round((d-b)/14)); [k.sheet('calzada',(a+(c-a)*i/n,b+(d-b)*j/m,0),((c-a)/n,0,0),(0,(d-b)/m,0),1,1,uv=(a+(c-a)*i/n,b+(d-b)*j/m,a+(c-a)*(i+1)/n,b+(d-b)*(j+1)/m)) for i in range(n) for j in range(m)]
    for y in H: road(V[0]-RW,y-RW,V[3]+RW,y+RW)
    for x in V: road(x-RW,H[1]+RW,x+RW,H[0]-RW); road(x-RW,H[2]+RW,x+RW,H[1]-RW)
    k.col((-51,-1,-.5),(326,166,1),tag='floor')
    def pave(a,b,c,d,m='baldosa',col=True):
        n = max(1,round((c-a)/11)); q = max(1,round((d-b)/11)); k.grp = 'lm'; [k.sheet(m,(a+(c-a)*i/n,b+(d-b)*j/q,PAV),((c-a)/n,0,0),(0,(d-b)/q,0),1,1,uv=(a+(c-a)*i/n,b+(d-b)*j/q,a+(c-a)*(i+1)/n,b+(d-b)*(j+1)/q)) for i in range(n) for j in range(q)]; k.grp = 'vc'
        if col: k.col(((a+c)/2,(b+d)/2,PAV/2),(c-a,d-b,PAV),tag='floor')
    def curb(a,b,c,d):
        for (x0,y0,x1,y1) in ((a,b,c,b),(c,b,c,d),(c,d,a,d),(a,d,a,b)):
            L = math.hypot(x1-x0,y1-y0); n = max(1,int(L/3)); k.grp = 'vc'
            for i in range(n): t = (i+.5)/n; pbox(k,'bordillo',(x0+(x1-x0)*t,y0+(y1-y0)*t,PAV/2-.02),((L/n-.02 if y0 == y1 else .26),(L/n-.02 if x0 == x1 else .26),PAV+.045))
    for i in range(3):
        for j in range(2):
            a, c = V[i]+RW, V[i+1]-RW; d, b = H[j]-RW, H[j+1]+RW; inner = 'adoquin' if (i,j) == (1,0) else 'baldosa'
            if (i,j) == (1,1):                                           # el patio del polígono queda a ras de calle
                pave(a,b,-18.2,d); pave(-18.2,b,c,-22.5); pave(23.0,-22.5,c,d); pave(-18.2,1.6,-3,d); pave(11,1.6,23,d); road(-18.2,-22.5,23.0,1.6); road(-3,1.6,11,d)
            elif (i,j) == (2,1): pave(a,b,c,b+2.6); pave(a,-20.5,c,d); pave(a,b+2.6,40.5,-20.5); pave(82,b+2.6,c,-20.5); road(40.5,b+2.6,82,-20.5)
            else: pave(a,b,c,d,inner)
            curb(a,b,c,d)
    pave(-109.7,H[2]+RW+2.6,V[0]-RW,H[1]-9.7); pave(-109.7,H[1]+9.7,V[0]-RW,H[0]-RW-2.6); pave(-109.7,H[0]+RW+2.6,V[0]-RW,Y1); pave(V[3]+RW,H[2]-RW-2.6,X1,Y1); pave(V[0]-RW,H[0]+RW,V[3]+RW,Y1); curb(V[0]-RW-7,H[2]-RW,V[0]-RW,H[0]+RW) if False else None
    for y0,y1,x in ((H[2]+RW,H[1]-6.5,V[0]-RW),(H[1]+6.5,H[0]-RW,V[0]-RW),(H[2]-RW,H[0]+RW,V[3]+RW)): n = int((y1-y0)/3); [pbox(k,'bordillo',(x,y0+(i+.5)*(y1-y0)/n,PAV/2-.02),(.26,(y1-y0)/n-.02,PAV+.045)) for i in range(n)]
    n = int((V[3]-V[0]+8)/3); [pbox(k,'bordillo',(V[0]-4+(i+.5)*3,H[0]+RW,PAV/2-.02),(2.98,.26,PAV+.045)) for i in range(n)]
    pave(V[0]-RW,H[2]-RW-2.6,V[3]+RW,H[2]-RW); road(X0,QUAY,X1,H[2]-RW-2.6); [pbox(k,'bordillo',(V[0]-4+(i+.5)*3,H[2]-RW,PAV/2-.02),(2.98,.26,PAV+.045)) for i in range(n)]
    # pintura
    k.grp = 'vc'; line = lambda x,y,w,h: k.sheet('line_white',(x-w/2,y-h/2,.006),(w,0,0),(0,h,0),max(1,int(w/3)),max(1,int(h/3)))
    for y in H:
        x = V[0]+9
        while x < V[3]-8:
            if all(abs(x-v) > 8.4 for v in V): line(x,y,2.0,.12)
            x += 5
    for v in V:
        for y0,y1 in ((H[1]+9,H[0]-8),(H[2]+9,H[1]-8)):
            y = y0
            while y < y1: line(v,y,.12,2.0); y += 5
    for v in V:                                                          # pasos de cebra, en todos los brazos que hay
        for y in H:
            for s in (-1,1):
                if V[0] <= v+s*6 <= V[3]: cebra(k,v+s*5.4,y,True,7)
                if H[2] <= y+s*6 <= H[0]: cebra(k,v,y+s*5.4,False,7)
    r = random.Random(21)
    for y in H: desgaste(k,V[0],y-3,V[3],y+3,24,r)
    for v in V: desgaste(k,v-3,H[2],v+3,H[0],14,r)
    for v in V[1:3]:
        for y in H[:2]: suelo_d(k,'flecha',v-12,y-2,.9,-PI/2,.0075); suelo_d(k,'flecha_d',v+12,y+2,.95,PI/2,.0075)
    oeste.suelo_oeste(k,road,pave,curb,RW,H,V[0])
def fuente(k, x, y):
    k.lathe('piedra',[(0,.0),(3.0,0),(3.0,.5),(2.7,.56),(2.7,.3),(0,.3)],40,(x,y,PAV)); k.lathe('agua',[(0,.42),(2.72,.42)][::-1],40,(x,y,PAV)); k.lathe('piedra',[(.5,.3),(.4,.9),(.25,1.3),(.3,1.5),(1.2,1.7),(1.25,1.8),(1.0,1.78),(.2,1.7),(.16,2.3),(.22,2.5),(.55,2.62),(.58,2.7),(0,2.68)],28,(x,y,PAV)); k.col((x,y,.35),(5.4,5.4,.7)); k.col((x,y,1.3),(1,1,2.6))
def reloj(k, x, y):
    k.box('piedra',(x,y,.5+PAV),(1.1,1.1,1.0),b=.05); k.box('steel_black',(x,y,2.6),(.34,.34,3.2),b=.03); k.box('steel_black',(x,y,4.6),(.95,.95,.95),b=.05); [rot(k,'esfera',(x+dx*.48,y+dy*.48,4.6),.8,(-dy if dy else 0,dx,0) if dx else (-dy,0,0)) for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))]; k.lathe('steel_black',[(0,.5),(.6,0),(.62,-.05),(0,-.05)][::-1],4,(x,y,5.15)); k.col((x,y,2),(1.1,1.1,4))
# ------------------------------------------------------------------ traseras
FILAS = []                                                         # cada casa levantada: transformación, ancho, alto, fondo, plantas
def traseras(k):
    """Lo que se ve de las casas por detrás: ventanas de cocina, tendederos, bajantes. Se añade al montar, después de hornear."""
    k.grp = 'dt'
    for R, T, w, h, d, f, m in FILAS:
        r = random.Random(int(abs(T[0])*7+abs(T[1])*13+w*31)); k.push(tuple(T),R=R); n = max(1,int(w/2.7)); gap = w/n; fh = (h-PB-.35)/max(1,f)
        with k.at(w,d,0,PI):
            for j in range(f+1):
                for i in range(n):
                    if r.random() < (.35 if j == 0 else .12): continue
                    ww = r.choice((.75,.9,1.05)); hh = r.choice((1.0,1.15,1.3)); x = gap*(i+.5)+r.uniform(-.2,.2); z = (1.35 if j == 0 else PB+fh*(j-1)+.95); 
                    if z+hh > h-.25: continue
                    glass(k,'ventana',(x-ww/2,-.012,z),(ww,0,0),(0,0,hh)); fr = r.choice(('cal_blanco','wood_dark','steel_alu')); k.grp = 'dt'
                    [pbox(k,fr,(x+s*ww/2,-.025,z+hh/2),(.06,.05,hh+.06),faces='xXy') for s in (-1,0,1)]; [pbox(k,fr,(x,-.025,z+q),(ww,.05,.06),faces='yzZ') for q in (0,hh)]; pbox(k,'concrete',(x,-.07,z-.06),(ww+.2,.16,.07),faces='xXyzZ')
                    q = r.random()
                    if q < .4: pbox(k,'persiana',(x,-.035,z+hh*(1-.5*r.uniform(.3,1))),(ww-.06,.03,hh*r.uniform(.3,.9)),faces='y')
                    if j and q > .72:                               # la colada
                        [pbox(k,'steel_galv',(x+s*.75,-.35,z-.12),(.03,.62,.03)) for s in (-1,1)]; [pbox(k,'steel_galv',(x,-.18-.2*u,z-.10),(1.5,.008,.008),faces='yzZ') for u in range(3)]
                        o = -.68
                        while o < .55: L = r.uniform(.22,.42); pbox(k,r.choice(('fabric_white','fabric_accent','canvas_dummy','jersey','fabric_navy','paint_navy')),(x+o+L/2,-.18-.2*r.randrange(3),z-.12-(a_:=r.uniform(.3,.62))/2),(L-.03,.012,a_),faces='yYxX'); o += L+.04
                    elif j and q > .64: pbox(k,'paint_white',(x+ww/2+.55,-.17,z+.2),(.75,.3,.55)); pbox(k,'steel_black',(x+ww/2+.45,-.325,z+.2),(.42,.01,.42),faces='y')
            pbox(k,'puerta_verde' if r.random() < .5 else 'zocalo',(.16,-.06,h/2),(.09,.09,h),faces='xXy'); pbox(k,'zocalo',(w/2,-.03,.45),(w,.06,.9),faces='yZ')
        k.pop()

# ------------------------------------------------------------------ manzanas
def hilera(k, x, y, rz, casas, d=9.0, cab=(False,False), st=None):
    """Casas pegadas una a otra. Cada una: ancho, alto, revoco, plantas, clase, opciones."""
    with k.at(x,y,0,rz):
        o = 0
        for i, c in enumerate(casas):
            w, h, m, f, t = c[:5]; q = c[5] if len(c) > 5 else {}
            if t == 'hueco': o += w; continue
            q = {**({'st':st} if st else {}),**q}; vec = lambda j: not 0 <= j < len(casas) or casas[j][4] == 'hueco'; q['cab'] = (cab[0] if i == 0 else vec(i-1), cab[1] if i == len(casas)-1 else vec(i+1))
            with k.at(o,0,0): FILAS.append((k.R.copy(),k.T.copy(),w,h,q.get('d',d),f,m)); fachada(k,w,h,m,f,t,seed=int(abs(x)*3+abs(y)*7+i*17+rz*5),**{'d':d,**q})
            o += w
        return o
def relleno(L, seed, sign=(), st=('viejo',)):
    """Reparte casas al azar en L metros exactos, cada una de su época."""
    r = random.Random(seed); out = []; left = L; sign = list(sign); prev = None
    while left > .01:
        w = left if left < 9.5 else min(left-5.5,r.uniform(5.8,8.8)) if left < 15 else r.uniform(5.8,9.4); q = r.choice(st); f = r.choice((1,2,2,2,3)) if q == 'viejo' else r.choice((2,3,3)) if q == 'ensanche' else r.choice((3,4)); h = PB+f*(2.95 if q != 'ensanche' else 3.25)+r.uniform(.45,.9); s = sign.pop(0) if sign and w > 6 and r.random() < .85 else None
        m = r.choice([c for c in (CAL if q == 'viejo' else ('cal_blanco','cal_ocre','piedra','cal_gris','cal_rosa') if q == 'ensanche' else ('cal_blanco','set_brick','aplacado','cal_gris')) if c != prev]); prev = m
        out.append((w,h,m,f,'tienda' if s else r.choice(('casa','casa','casa','persiana')),{'st':q,**({'sign':s} if s else {})})); left -= w
    return out
def casa_puri(k, w, d, rnd):
    mark(k,'casa',w*.76,-1.3,PAV,0); rot(k,'cerrado',(w*.36,.04,1.7),1.5)
def manzanas(k):
    a, b = LF, LF; X = [(V[i]+LF,V[i+1]-LF) for i in range(3)]; YN = (H[1]+LF,H[0]-LF); YS = (H[2]+LF,H[1]-LF); D = 9.0
    # Barrio Viejo, sur: aquí empieza todo
    x0,x1 = X[0]; y0,y1 = YS; L = x1-x0; W = y1-y0
    r1 = [(8.6,10.6,'cal_ocre',2,'casa'),(9.4,9.9,'cal_verde',2,'local',{'sign':'ferreteria','room':('cal_blanco','baldosa',ferreteria),'name':'ferreteria'}),(3.4,0,'',0,'hueco'),(7.8,10.0,'cal_rosa',2,'tienda',{'sign':'puri','extra':casa_puri}),(6.4,12.6,'set_brick',3,'casa')]; r1.append((L-sum(c[0] for c in r1),10.4,'cal_blanco',2,'tienda',{'sign':'pan'}))
    hilera(k,x1,y1,PI,r1,cab=(True,True)); hilera(k,x0,y0,0,relleno(9.3,31,('farmacia',))+[L_(10.9,9.9,'cal_ocre',2,'empeno','cal_teja','wood_floor','empeno',d=11.0),(3.2,0,'',0,'hueco')]+relleno(L-23.4,33,('estanco','bazar')),cab=(True,True)); hilera(k,x1,y0+D,PI/2,relleno(W-2*D,35,('fruta',))); hilera(k,x0,y1-D,-PI/2,relleno(W-2*D,37,('zapatos',)))
    # Barrio Viejo, norte
    y0,y1 = YN; W = y1-y0
    r2 = [(7.6,10.2,'cal_blanco',2,'casa'),(9.6,9.8,'cal_teja',2,'local',{'sign':'gamba','room':('cal_ocre','baldosa_bar',bar),'name':'bar'}),(3.2,0,'',0,'hueco'),(8.4,9.9,'cal_rosa',2,'local',{'sign':'lavanderia','room':('cal_blanco','baldosa',lavanderia),'name':'lavanderia'})]; r2 += relleno(L-sum(c[0] for c in r2),41,('pelu',))
    hilera(k,x0,y0,0,r2,cab=(True,True)); hilera(k,x1,y1,PI,relleno(10.4,43,('libros',))+[L_(9.6,9.8,'cal_gris',2,'oculta','plaster_old','baldosa_bar','relojes',d=11.0)]+relleno(7.0,44,('pizza',))+[L_(9.4,12.4,'cal_rosa',3,'piso','cal_blanco','wood_floor')]+relleno(L-36.4,45),cab=(True,True)); hilera(k,x1,y0+D,PI/2,relleno(W-2*D,45,('musica',))); hilera(k,x0,y1-D,-PI/2,relleno(W-2*D,47))
    # Centro: la plaza, con el museo al norte
    x0,x1 = X[1]; L = x1-x0
    hilera(k,x1,y1,PI,relleno(L,51,('hotel','cine_no','libros')) if False else [L_(9.8,13.4,'cal_ocre',3,'cafe','cal_blanco','baldosa_bar','cafe',st='ensanche')]+relleno(7.2,51,('hotel',),('ensanche',))+[(3.4,0,'',0,'hueco')]+[(15.5,13.2,'piedra',2,'casa',{'sign':'museo','signw':7.0,'st':'ensanche'})]+[(3.0,0,'',0,'hueco')]+relleno(L-17-3.4-15.5-3.0,53,('sastre',),('ensanche',)),cab=(True,True))
    fuente(k,-5,28); reloj(k,-24,22.4); MARKS['fuente'] = [-5,.16,-28,0]
    for i,(x,y) in enumerate(((-29,20),(-29,28),(-29,36),(-17,20.5),(-17,37),(8,20.5),(8,37),(18,21),(18,29),(18,37),(-5,38.5))): arbol(k,x,y,r_(i),60+i,True,'platano' if i%3 else 'olmo')
    for x,y,rz in ((-11,24,PI),(1,24,PI),(-11,32.4,0),(1,32.4,0),(-24,29,PI/2),(13.5,29,-PI/2),(-24,34,PI/2),(13.5,24,-PI/2)): banco(k,x,y,rz)
    for x,y in ((-14,20),(4,20),(-20,33),(12,34)): papelera(k,x,y)
    rt = random.Random(6); [mesa_terraza(k,x,y,rt,'cal_blanco',m) for x,y,m in ((-27.0,45.6,'fabric_accent'),(-24.0,46.6,None),(-21.2,45.4,'fabric_white'),(6.5,45.8,'fabric_accent'),(9.4,46.6,'fabric_white'))]; bolardos(k,-33.6,14.6,-9,14.6,2.4); bolardos(k,1,14.6,23.6,14.6,2.4); [jardinera(k,x,y,2.6,rz,rt) for x,y,rz in ((-11.6,20.2,0),(1.6,20.2,0),(-26.4,33,PI/2),(15.6,33.4,PI/2))]
    kiosco(k,13.2,19.8); puesto(k,-20.5,25.2)
    # Alta Vega
    AV_ = ('ensanche','moderno','ensanche','viejo')
    x0,x1 = X[2]; L = x1-x0
    r3 = [(8.6,12.4,'piedra',2,'casa',{'st':'ensanche'}),(9.8,10.2,'cal_verde',2,'local',{'st':'ensanche','sign':'ultra','room':('cal_blanco','baldosa',ultramarinos),'name':'ultra'}),(3.2,0,'',0,'hueco'),(15.0,11.6,'cal_teja',1,'casa',{'st':'ensanche','sign':'bingo','signw':8.0,'extra':bingo})]; r3.append(L_(L-sum(c[0] for c in r3),14.2,'piedra',3,'ropa','cal_blanco','floor_pulido','ropa',st='moderno'))
    hilera(k,x0,y0,0,r3,cab=(True,True)); hilera(k,x1,y1,PI,relleno(16.0,57,('muebles','joyas'),AV_)+[L_(9.8,13.6,'cal_blanco',3,'oficina','panel_wood','wood_floor','oficina',st='ensanche')]+relleno(L-25.8,58,('clinica','movil'),AV_),cab=(True,True)); hilera(k,x1,y0+D,PI/2,relleno(W-2*D,59,('flores',),AV_)); hilera(k,x0,y1-D,-PI/2,relleno(W-2*D,61,('musica','clinica'),AV_))
    # Alta Vega sur: club de tiro, coches y aparcamiento
    y0,y1 = YS
    r4 = relleno(11,63,('flores',),AV_)+[(8.4,9.4,'cal_gris',2,'local',{'sign':'tiro','room':('panel_int','cemento',tiro),'name':'tiro','d':23.0})]+[(3.4,0,'',0,'hueco')]; r4.append(L_(12.6,11.2,'aplacado',2,'cultivo','set_brick','cemento','cultivo',st='moderno',d=13.6)); r4 += relleno(L-sum(c[0] for c in r4),65,('optica','movil'),AV_)
    hilera(k,x1,y1,PI,r4,cab=(True,True)); aparcamiento(k); poligono(k); muelle(k); locales.sueltos(k,mark,LAMPS,INT,farola)
    # el cierre del pueblo: casas mirando hacia dentro
    hilera(k,V[0]-LF,H[2]+LF,PI/2,relleno(H[1]-10.2-H[2]-LF,71,('fruta','relojes','pelu','zapatos')),7,cab=(True,True)); hilera(k,V[0]-LF,H[1]+10.2,PI/2,relleno(H[0]-LF-H[1]-10.2,72,('cafe','libros')),7,cab=(True,True)); hilera(k,V[3]+LF,H[0]+LF,-PI/2,relleno(H[0]-H[2]+2*LF,73,('sastre','libros','flores','trasteros'),AV_),7,cab=(True,True)); hilera(k,V[0]-LF,H[0]+LF,0,relleno(V[3]-V[0]+2*LF,75,('hotel','farmacia','joyas','optica','pan','musica','fruta','cine_s'),('viejo','ensanche','viejo')),7,cab=(True,True))
    oeste.gasolinera(k); oeste.bloques(k,hilera); oeste.parque(k); oeste.afueras(k)
    # calles con nombre
    for n,x,y,rz in (('c_faro',X[0][1]-1.2,H[1]-LF,PI),('c_faro',X[2][0]+1.4,H[1]+LF,0),('c_aliso',X[0][1],H[1]-LF-1.5,PI/2),('c_aliso',X[0][1],H[1]+LF+1.6,PI/2),('c_mayor',X[2][0],H[1]+LF+1.5,-PI/2),('c_pez',X[0][0],H[1]-LF-1.4,-PI/2),('c_ronda',X[0][0]+1.4,H[0]-LF,PI),('c_vega',X[2][1],H[1]+LF+1.6,PI/2)):
        with k.at(x,y,3.0+.35,rz): rot(k,n,(0,-.0,0),1.5,off=.03)
def r_(i): return (1.15,1.3,1.05,1.25,1.2)[i%5]
def bingo(k, w, d, rnd):
    k.box('letrero',(w/2,-1.0,3.62),(8.6,2.0,.2),b=.02); 
    for i in range(10):
        for j in range(3): k.lathe('emis_warm',[(0,-.05),(.04,-.03),(.05,0),(0,.01)],8,(w/2-3.9+i*.86,-.4-j*.6,3.5))
    k.box('steel_black',(w/2,-.14,7.4),(6.4,.18,1.6),b=.03); rot(k,'bingo_neon',(w/2,-.24,7.4),5.6); mark(k,'bingo',w/2+2.2,-2.6,PAV,0)
def kiosco(k, x, y):
    with k.at(x,y,PAV,0): k.box('puerta_verde',(0,0,.5),(2.6,1.8,1.0),b=.03); k.box('puerta_verde',(0,.8,1.6),(2.6,.12,1.3)); [k.box('puerta_verde',(s*1.25,0,1.6),(.1,1.8,1.3)) for s in (-1,1)]; k.box('puerta_verde',(0,-.1,2.35),(3.2,2.7,.16),b=.04); k.lathe('puerta_verde',[(1.7,0),(1.2,.25),(.3,.55),(0,.9)],8,(0,-.1,2.42)); [pbox(k,random.Random(i).choice(('paper','cal_teja','puerta_azul','cal_ocre')),(-1.05+(i%8)*.3,-.86-(i//8)*.0,1.04+(i//8)*.0),(.24,.2,.05+.03*(i%3))) for i in range(8)]; k.box('emis_int',(0,0,2.24),(1.6,.3,.03)); k.col((0,0,1.2),(2.6,1.8,2.4)); rot(k,'kiosco',(0,-1.46,2.35),2.2); mark(k,'kiosco',0,-1.9,0,0)
def puesto(k, x, y):
    with k.at(x,y,PAV,0):
        for sx in (-1,1):
            for sy in (-1,1): k.box('steel_galv',(sx*1.5,sy*.8,1.15+.1*sy),(.05,.05,2.3+.2*sy),b=.006)
        for s in range(12): k.box('puerta_verde' if s%2 else 'fabric_white',(-1.6+s*.29,0,2.32),(.29,2.2,.014),R=rotx(.12),b=.002)
        k.box('wood_plank',(0,.35,.86),(2.9,.8,.05),b=.006); [k.box('wood_plank',(0,-.04,.2+i*.22),(2.9,.03,.18),b=.005) for i in range(3)]; [k.box('wood_pine',(-1.2+i*.48,.35,.97),(.42,.6,.16),b=.006) for i in range(6)]; [k.lathe('duck' if i%3 else 'paint_accent',[(0,-.045),(.04,-.02),(.045,.01),(.02,.04),(0,.042)],8,(-1.33+(i%12)*.24,.2+.13*(i//12),1.08)) for i in range(30)]
        k.col((0,.35,.5),(2.9,.8,1.0)); [k.col((sx*1.5,sy*.8,1.2),(.08,.08,2.4)) for sx in (-1,1) for sy in (-1,1)]; mark(k,'puesto',0,-1.2,0,0); mark(k,'puesto_dentro',0,1.3,0,0); rot(k,'se_vende',(0,-.16,.55),.7)
def aparcamiento(k):
    for i in range(8): k.sheet('line_white',(41.5+i*5,-41.0,.006),(.12,0,0),(0,5.0,0),1,2)
    for i in range(8): k.sheet('line_white',(41.5+i*5,-27.0,.006),(.12,0,0),(0,5.0,0),1,2)
    with k.at(82.2,-33,0,-PI/2): k.box('cal_gris',(0,1.6,1.5),(9,3,3),b=.02); k.box('concrete',(0,1.4,3.08),(9.6,3.8,.18),b=.02); glass(k,'escaparate',(-3.6,.08,.8),(4.6,0,0),(0,0,1.7)); k.box('puerta_azul',(2.8,.06,1.15),(1.1,.1,2.3),b=.01); k.col((0,1.6,1.5),(9,3,3)); mark(k,'autos',.6,-1.6,0,0)
    for i in range(6): mark(k,f'plaza_venta{i}',44+i*5,-24.4,0,0); mark(k,f'plaza_libre{i}',44+i*5,-38.4,0,PI)
    farola(k,41,-31,-PI/2); farola(k,63.4,-20.9,0) 
    for i in range(9): x = 40.8+i*5.1; pbox(k,'steel_galv',(x,-43.0,.55),(.07,.07,.8)); i < 8 and pbox(k,'steel_galv',(x+2.55,-43.0,.85),(5.1,.05,.18)) if i not in (3,) else None
def poligono(k):
    # taller, con el portón siempre abierto
    with k.at(-20.0,H[1]-LF,0,PI):
        w, d, h = 13.4, 13.0, 6.4; k.grp = 'lm'; k.sheet('cemento',(0,0,.012+PAV),(w,0,0),(0,d,0),3,3); [k.sheet(m,o,u,v,n,2) for m,o,u,v,n in (('set_brick',(0,d,0),(0,-d,0),(0,0,h),3),('set_brick',(w,0,0),(0,d,0),(0,0,h),3),('set_brick',(w,d,0),(-w,0,0),(0,0,h),3),('cal_gris',(.2,0,0),(0,d-.2,0),(0,0,h-.2),3),('cal_gris',(w-.2,d-.2,0),(0,-d+.2,0),(0,0,h-.2),3),('cal_gris',(.2,d-.2,0),(w-.4,0,0),(0,0,h-.2),3))]
        k.sheet('cladding',(0,0,4.0),(w,0,0),(0,0,h-4)); [k.sheet('set_brick',(a,0,0),(b-a,0,0),(0,0,4.0)) for a,b in ((0,1.2),(8.4,9.4),(10.7,w))]; k.sheet('set_brick',(9.4,0,2.5),(1.3,0,0),(0,0,1.5)); k.sheet('cal_gris',(w,.2,4.0),(-w,0,0),(0,0,h-4.2)); k.sheet('cladding',(.2,d-.2,h-.2),(w-.4,0,0),(0,-d+.4,0),2,2); k.sheet('roof',(0,0,h),(w,0,0),(0,d,0),2,2); k.grp = 'vc'
        for a,b in ((0,1.2),(8.4,9.4),(10.7,w)): k.col(((a+b)/2,.1,2),(b-a,.25,4))
        for c,s in (((0,d/2,3),(.3,d,6)),((w,d/2,3),(.3,d,6)),((w/2,d,3),(w,.3,6)),((w/2,d/2,h+.5),(w,d,1.2))): k.col(c,s)
        for x in (1.2,8.4): k.box('steel_dark',(x,.06,2),(.2,.34,4),b=.02)
        k.box('steel_dark',(4.8,.1,4.1),(7.6,.5,.5),b=.03); [pbox(k,'steel_slat',(4.8,.1,3.86-i*.09),(7.2,.05,.08)) for i in range(3)]; k.box('letrero',(w/2,-.08,5.15),(7.2,.12,.95),b=.02); rot(k,'taller',(w/2,-.145,5.15),6.8)
        for x in (3.0,6.7): s = 1 if x < 5 else -1; k.box('paint_grey',(x,6.5,1.9),(.3,.34,3.6),b=.02); k.box('paint_accent',(x+s*.17,6.5,.6),(.12,.3,.5),b=.02); k.col((x,6.5,1.9),(.32,.36,3.8)); [k.beam('steel_dark',(x+s*.2,6.5+sy*.05,.36),(x+s*1.0,6.5+sy*1.05,.36),.1,.07) for sy in (-1,1)]
        with k.at(w-.7,d-4,PAV,-PI/2):
            for bx,m in ((-1,'paint_accent'),(1,'steel_black')): k.box(m,(bx,0,.5),(.95,.5,.95),b=.015); [k.box('steel_galv',(bx,-.265,.2+i*.14),(.8,.016,.014)) for i in range(6)]
            k.box('steel_dark',(0,.24,1.75),(3.2,.03,1.1)); [k.cyl('steel_galv',(-1.45+i*.19,.21,2.2),(-1.45+i*.19,.21,2.0-.02*(i%5)),.011,6) for i in range(16)]; k.col((0,0,.5),(3,.55,1.0))
        for i in range(4): tyre(k,(.8,d-1.2,PAV+.12+i*.22),2)
        for i in range(3): tyre(k,(1.6,d-1.1,PAV+.12+i*.22),2)
        k.col((1.2,d-1.2,.5),(1.4,.7,1)); INT.append((tuple(k.R@np.array((4.8,4,h-.5))+k.T),tuple(k.R@np.array((4.8,4,0))+k.T),6)); INT.append((tuple(k.R@np.array((4.8,9,h-.5))+k.T),tuple(k.R@np.array((4.8,9,0))+k.T),6)); [k.box('emis_int',(4.8,y,h-.3),(1.8,.3,.06)) for y in (4,9)]
        k.col((w/2,d/2,-.3),(w,d,.94),tag='floor'); mark(k,'tono',9.2,6.2,PAV,.6); mark(k,'taller',7.6,4.0,PAV,0); mark(k,'elevador',4.85,6.5,PAV,0)
    # tapia y cancela del patio de Transportes Norte
    for a,b in ((-18.6,-3.2),(11.2,23.2)): k.grp = 'lm'; [k.sheet('set_brick',(a if s > 0 else b,1.9+(-.12 if s > 0 else .12),0),(s*(b-a),0,0),(0,0,2.3),2,1) for s in (1,-1)]; k.grp = 'vc'; pbox(k,'concrete',((a+b)/2,1.9,2.36),(b-a+.1,.36,.14)); k.col(((a+b)/2,1.9,1.2),(b-a,.3,2.5))
    for y0,y1,x in ((-22.4,1.9,-18.5),(-22.4,1.9,23.2)): k.grp = 'lm'; [k.sheet('set_brick',(x+s*.12,y0 if s > 0 else y1,0),(0,s*(y1-y0),0),(0,0,2.3),2,1) for s in (1,-1)]; k.grp = 'vc'; pbox(k,'concrete',(x,(y0+y1)/2,2.36),(.36,y1-y0+.1,.14)); k.col((x,(y0+y1)/2,1.2),(.3,y1-y0,2.5))
    for s,x in ((-1,-3.2),(1,11.2)): k.box('concrete',(x,1.9,1.35),(.5,.5,2.7),b=.03)
    k.box('steel_dark',(4,1.9,5.0),(15,.3,.3),b=.03); [k.box('steel_dark',(4+s*7.3,1.9,2.5),(.24,.24,5.0),b=.02) for s in (-1,1)]; k.box('letrero',(4,1.72,5.7),(8.2,.14,1.2),b=.02); rot(k,'norte',(4,1.80,5.7),7.8,(-1,0,0)); rot(k,'norte',(4,1.645,5.7),7.8)
    for x,y in ((-6.9,-21.4),(12.2,-21.4)): farola(k,x,y,0)
    mark(k,'patio',4,-1,0,PI); mark(k,'iker',-6,0.2,0,PI)
    # la nave: fachada al muelle y portón
    x0,x1,y0,y1,h = -17.6,23.2,H[2]+LF,-22.9,9.6; k.grp = 'lm'; w = x1-x0
    for o,u in (((x0,y0,0),(w,0,0)),((x1,y0,0),(0,y1-y0,0)),((x1,y1,0),(-w,0,0)),((x0,y1,0),(0,y0-y1,0))): L = np.linalg.norm(u); k.sheet('set_brick',o,u,(0,0,3.0),max(1,int(L/8)),1); k.corr('cladding',np.array(o)+(0,0,3.0),u,(0,0,h-3),.3,.04)
    k.corr('roof',(x0-.4,y0-.4,h),(w+.8,0,0),(0,(y1-y0)/2+.4,1.9),.4,.05); k.corr('roof',(x1+.4,y1+.4,h),(-w-.8,0,0),(0,-(y1-y0)/2-.4,1.9),.4,.05); k.grp = 'vc'; [k.emit('cladding',[(x,y0,h),(x,(y0+y1)/2,h+1.9),(x,y1,h)],[(s,0,0)]*3,[(0,0),(9,2),(18,0)],[(0,1,2) if s < 0 else (0,2,1)]) for x,s in ((x0,-1),(x1,1))]
    k.col(((x0+x1)/2,(y0+y1)/2,h/2),(w,y1-y0,h)); k.box('steel_dark',((x0+x1)/2,y0-.05,3.02),(w,.14,.12),seg=4)
    for i,x in enumerate((-11,-1,16)): k.box('steel_dark',(x,y0-.06,2.15),(4.9,.16,4.3),b=.02); [pbox(k,'steel_slat',(x,y0-.17,.1+j*.158),(4.5,.04,.15)) for j in range(26)]; k.box('emis_warm',(x,y0-.5,4.75),(.5,.14,.08)); LAMPS.append((x,y0-.7,4.6))
    k.box('steel_dark',(7.4,y0-.05,1.2),(1.4,.14,2.4),b=.02); k.box('puerta_roja',(7.4,y0-.11,1.2),(1.1,.08,2.2),b=.02); k.box('steel_galv',(7.8,y0-.17,1.1),(.05,.05,.22)); k.box('letrero',(7.4,y0-.1,6.4),(9,.12,1.5),b=.02); rot(k,'olvido',(7.4,y0-.17,6.4),8.4); mark(k,'nave',7.4,y0-1.3,PAV,0)
    for i,(x,y) in enumerate(((-29.5,-20),(-24,-20),(-29.5,-36),(-24,-36))): mark(k,f'garaje{i}',x,y,PAV,PI if i > 1 else 0)
    for x in (-32,-26.7,-21.4): [k.sheet('line_white',(x,y,PAV+.006),(.12,0,0),(0,5,0),1,2) for y in (-22.5,-38.5)]
    farola(k,-32.6,-29,-PI/2); [contenedor(k,-19.6,-38+i*1.8,PI/2,('puerta_verde','puerta_azul','cal_ocre')[i]) for i in range(3)]
def muelle(k):
    k.grp = 'vc'; [k.box('concrete',(x,QUAY+.35,.12),(5.9,.7,.36),b=.05,seg=3) for x in np.arange(-108,108,6)]; k.grp = 'lm'; [k.sheet('concrete',(x,QUAY,-3.0),(20,0,0),(0,0,3.0)) for x in np.arange(-112,108,20)]; k.grp = 'vc'
    for x in np.arange(-100,104,9): k.lathe('steel_black',[(0,0),(.22,0),(.2,.1),(.14,.3),(.22,.42),(.24,.5),(0,.52)],14,(x,QUAY+1.0,.02)); k.col((x,QUAY+1,.3),(.45,.45,.6))
    k.col((-2,QUAY-.1,1.0),(220,.3,2.4)); st = lambda x,y,n,rz=0,s=1: stack(k,x,y,n,12.19,rz,s)
    for i,(x,y,n) in enumerate(((-70,-66,3),(-70,-69,2),(-70,-72,4),(-55,-66,2),(-55,-69,3),(-29,-72,2),(-29,-75,3),(-14,-75,1),(34,-66,2),(34,-69,3),(34,-72,2),(49,-66,3),(49,-69,2),(49,-72,1),(76,-66,2),(76,-69,4),(76,-72,3))): st(x,y,n,0,i+2)
    st(-100,-64,3,PI/2,31); st(-103,-76,2,PI/2,32); st(102,-64,3,PI/2,33); st(102,-77,4,PI/2,34)
    with k.at(0,-38.6,0): crane(k,-44)
    for x,y,a in ((-84,-60,0),(-38,-60,0),(20,-60,0),(64,-60,0)): mast(k,x,y,a); LAMPS.append((x,y-2,16.))
    # la caseta
    with k.at(1.5,-70,0,0): fachada(k,6.4,3.9,'wood_plank',0,'local',seed=5,d=5.4,sign='muelle9',room=('wood_plank','wood_floor',caseta_in),name='caseta')
    for i in range(3): barca(k,-22+i*14,QUAY-3.2-(i%2)*.6,.1*(i-1),('puerta_azul','puerta_roja','cal_blanco')[i])
    for x,y,n in ((13,-73,4),(14.6,-73.3,2),(-8,-64,3)):
        for i in range(n):
            with k.at(x,y,i*.145,.04*i): [k.box('wood_pine',(0,-.5+j*.25,.12),(1.2,.1,.022),b=.003) for j in range(5)]; [k.box('wood_pine',(-.55+j*.55,0,.05),(.1,1.0,.09),b=.003) for j in range(3)]
        k.col((x,y,n*.0725),(1.25,1.1,n*.145))
    mark(k,'gaspar',12,-79,0,PI); mark(k,'espigon',24,-80,0,0)
def barca(k, x, y, rz, m):
    with k.at(x,y,-1.15,rz):
        n = 13; P = []
        for i in range(n): t = -1+2*i/(n-1); w = 1.15*(1-abs(t)**2.6*(1 if t > 0 else .35)); P.append((t*3.2,w,.9+.35*max(0,t)**2))
        V0, N, F = [], [], []
        for px,w,h in P: V0 += [(px,-w,h),(px*.94,-w*.7,.1),(px*.9,0,-.15),(px*.94,w*.7,.1),(px,w,h)]; N += [(0,-1,.2),(0,-.7,-.7),(0,0,-1),(0,.7,-.7),(0,1,.2)]
        for i in range(n-1): F += [(i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1) for j in range(4)]
        k.emit(m,V0,N,[(v[0],v[2]) for v in V0],F); k.emit('wood_plank',[(a[0]*.97,a[1]*.93,a[2]-.32) for a in V0],[(-a[0],-a[1],1) for a in N],[(v[0],v[1]) for v in V0],[f[::-1] for f in F]); [k.box('wood_plank',(q,0,.62),(.3,1.9,.05),b=.01) for q in (-1.6,0,1.4)]; k.box('cal_blanco',(-1.0,0,1.25),(1.2,1.2,1.2),b=.05); k.box('car_glass',(-.39,0,1.5),(.03,1.0,.5)); k.cyl('wood_pine',(-.4,0,1.8),(-.4,0,3.6),.04,8)
def calle_vida(k):
    """Farolas, árboles, bancos, contenedores: lo que hay en cualquier acera."""
    r = random.Random(77); O = RW+.45
    for y in H:
        for i in range(12):
            x = V[0]+10+i*15.4
            if min(abs(x-v) for v in V) < 7: x += 6
            if x < V[3]-6:
                s = 1 if i%2 else -1
                if y == H[2] and s < 0: farola(k,x,y-O,PI)
                elif not (y == H[1] and s < 0 and -4 < x < 12): farola(k,x,y+s*O,0 if s > 0 else PI)
    for v in V:
        for y0,y1 in ((H[1]+11,H[0]-9),(H[2]+11,H[1]-9)):
            for i in range(3): y = y0+(y1-y0)*(i+.3)/2.8; s = 1 if i%2 else -1; farola(k,v+s*O,y,-PI/2 if s > 0 else PI/2)
    for i in range(9):
        x = V[0]+16+i*20.6
        if min(abs(x-v) for v in V) > 9: arbol(k,x,H[0]-O-.35,1.12,90+i,True,'naranjo'); i%3 != 1 and not -36 < x < 27 and arbol(k,x+5,H[1]+O+.35,1.1,110+i,True,'naranjo')
    for v,s in ((V[1],1),(V[2],-1),(V[3],1),(V[0],-1)):
        for i in range(3): arbol(k,v+s*(O+.4),H[1]+16+i*13.5,.8,130+i+int(v),True,'olmo'); arbol(k,v+s*(O+.4),H[2]+17+i*14,1.1,150+i+int(v),True,'naranjo') if i != 1 else None
    for x,y,a in ((-71,H[1]+LF-2.1,0),(-52,H[1]-LF+2.1,PI),(44,H[1]+LF-2.1,0),(70,H[1]-LF+2.1,PI),(-66,H[2]+LF-2.1,0),(60,H[0]-LF+2.0,PI)): pass
    for x,y,a in ((-58.5,16.0,PI*0),(76,16.0,0),(-80,3.9,PI),(80,3.9,PI),(-60,-56.0,PI),(10,-56.0,PI),(50,-56.0,PI)): banco(k,x,y-(.35 if a == 0 else -.35)*0,a) if False else None
    for x,y,rz in ((-48.6,-4.8,0),(-55,-55.6,0),(40,57.0,0)): papelera(k,x,y)
    for x,y in ((-70,-5.0),(-60,-16),(60,30),(-72,36)): pass
    # patios interiores: tendederos, macetas, cajas
    for cx,cy in ((-68,-20),(-68,37),(61,37)):
        for j in range(2):
            y = cy-3+j*6; [k.box('steel_galv',(cx+s*7,y,1.3),(.06,.06,2.4)) for s in (-1,1)]; k.cyl('canvas_rope',(cx-7,y,2.4),(cx+7,y,2.4),.008,4)
            for i in range(9): m = r.choice(('fabric_white','puerta_azul','cal_rosa','cal_ocre','fabric_accent')); w = r.uniform(.5,1.1); h = r.uniform(.6,1.2); x = cx-6.2+i*1.45; [k.sheet(m,(x-s*w/2,y,2.38-h),(s*w,0,0),(0,0,h)) for s in (-1,1)]
        arbol(k,cx+3,cy+8 if cy > 0 else cy+7,1.2,int(200+cx+cy),False,'platano'); [maceta(k,cx-9+i*.6,cy-8,PAV,.16,r) for i in range(4)]; contenedor(k,cx+9.4,cy-7,PI/2); banco(k,cx-4,cy+8,PI)
    for a,x,y,rz in (('graf1',-46.62,-26,PI/2),('graf2',-33.42,25,PI/2),('graf1',36.58,-9,-PI/2),('graf2',-17.0,-22.88,PI)): pass
def mobiliario(k):
    """Semáforos, señales, bolardos, marquesinas: lo que ordena la calle."""
    r = random.Random(19); C = RW+.42
    for v in V[1:3]: [semaforo(k,v+sx*C,H[1]+sy*C,a) for sx,sy,a in ((1,-1,-PI/2),(-1,1,PI/2),(-1,-1,PI),(1,1,0))]
    for v in V:
        for y in H:
            if y == H[1] and v in V[1:3]: continue
            v < V[3] and senal(k,v+RW+7.4,y+C,'s_paso',PI/2); y > H[2] and v > V[0] and senal(k,v+C,y-RW-3.0,'s_stop' if v == V[3] else 's_ceda',0)
    [senal(k,x,y,n,a) for x,y,n,a in ((-70,H[1]-C,'s_30',-PI/2),(62,H[1]-C,'s_30',-PI/2),(40.2,-22.0,'s_p',PI),(-34.6,-27,'s_prohibido',PI/2),(0,H[2]+C,'s_30',PI/2))]
    marquesina(k,46.5,H[1]+RW+1.75,0); marquesina(k,-58.5,H[2]+RW+1.75,0)
    for v in V[1:3]:
        for y in H[:2]:
            for sx in (-1,1):
                for sy in (-1,1): (y == H[0] and sy > 0) or [bolardo(k,v+sx*(RW+.4+(i+1)*1.2 if j else RW+.4),y+sy*(RW+.4 if j else RW+.4+(i+1)*1.2)) for i in range(2) for j in (0,1)]
    [boca(k,x,y) for x,y in ((-48.4,H[1]+C),(37.8,H[1]-C),(-88,H[0]-C),(80,H[2]+C))]; [contenedor(k,x,y,0 if s > 0 else PI,m) for x,y,s,m in ((-81.2,H[1]-C-.35,1,'puerta_verde'),(-79.6,H[1]-C-.35,1,'cal_ocre'),(51.5,H[0]-C-.35,1,'puerta_verde'),(53.1,H[0]-C-.35,1,'puerta_azul'))]
    [banco(k,x,y,rz) for x,y,rz in ((-66.5,H[1]+C+1.5,0),(70,H[1]+C+1.5,0),(-60,H[0]-C-1.6,PI) )]; valla(k,40.0,-45.6,-PI/2-.5,'anuncio1'); valla(k,-58,-86,0,'anuncio3') if False else None
    with k.at(-112.2,-70.4,0,0): k.box('concrete',(0,0,.9),(.4,27.6,1.8),b=.03); k.col((0,0,1.5),(.5,27.8,3))
    oeste.vida_oeste(k,H)
def lejos(k):
    """Más allá: bloques con sus plantas y ventanas, lomas arboladas y la otra orilla."""
    r = random.Random(7); [k.sheet('monte',(a,b,-.35),(c-a,0,0),(0,d-b,0)) for a,b,c,d in ((-420,62,420,420),(-420,-60,-205,62),(107,-84,420,62))]
    for i in range(40):
        a = -.08+i/39*(PI+.1); d = r.uniform(.94,1.2); x = -32+math.cos(a)*222*d; y = 4+math.sin(a)*128*d; f = r.choice((3,4,4,5,6,8,11)); h = f*3.1+1.2; w = r.uniform(13,24)
        if x < -205 and y < 40: continue
        k.push((x,y,0),rz=a+PI/2); m = r.choice(('lejos','lejos_b','lejos_c')); pbox(k,m,(0,0,h/2),(w,13,h),faces='xXyYZ'); [pbox(k,'lejos_b',(0,-6.9,1.4+q*3.1),(w-1.5 if f > 5 else w,1.0,.22 if f < 5 else .95),faces='xXyzZ') for q in range(1,f)]; pbox(k,'lejos_b',(0,0,h+.4),(w+.4,13.4,.8),faces='xXyYZz'); pbox(k,'lejos',(w*.2,1,h+1.8),(3.4,4,2.4),faces='xXyYZ')
        for q in range(f): [glass(k,'ventana',(-w/2+1+j*2.1,-6.52,1.9+q*3.1),(1.25,0,0),(0,0,1.45)) for j in range(int((w-1.6)/2.1))]
        k.pop()
    def loma(cx, cy, rx, ry, hh, n, seed):
        q = random.Random(seed); f = [(q.uniform(1,5),q.uniform(0,6),q.uniform(.04,.14)) for _ in range(5)]; Z = lambda u, a: hh*(math.cos(min(1,u)*PI)*.5+.5)*(1+u*2*sum(b*math.sin(round(c)*a+d*3+u*c) for c,d,b in f)); V0, N, F = [], [], []; A, B = 26, 7; P = lambda i, j: np.array((cx+math.cos(i/A*2*PI)*rx*j/B,cy+math.sin(i/A*2*PI)*ry*j/B,Z(j/B,i/A*2*PI)-1))
        for j in range(B+1):
            for i in range(A+1): p = P(i,j); e1 = P(i+1,j)-P(i-1,j)+1e-6; e2 = P(i,min(B,j+1))-P(i,max(0,j-1)); n_ = np.cross(e2,e1) if j else np.array((0,0,1.)); n_ = n_ if n_[2] > 0 else -n_; V0.append(p); N.append(n_)
        for j in range(B):
            for i in range(A): b = j*(A+1)+i; F.append((b,b+A+1,b+A+2,b+1))
        k.emit('monte',V0,N,[(v[0],v[1]) for v in V0],F)
        for _ in range(n): a = q.uniform(0,2*PI); u = math.sqrt(q.random())*.9; x, y = cx+math.cos(a)*rx*u, cy+math.sin(a)*ry*u; z = Z(u,a)-1; h = q.uniform(5,9); copa(k,(x,y,z+h*.55),h*.36,h*.55,9,h*.42,q,q.choice(('aguja','aguja','hoja_a')))
    for i, (cx,cy,rx,ry,hh) in enumerate(((-330,120,120,90,46),(-300,-30,90,80,30),(-210,250,150,80,52),(-40,300,170,90,64),(140,270,150,90,50),(280,140,110,110,44),(265,-10,80,90,24))): loma(cx,cy,rx,ry,hh,26,i+3)
    for i in range(26): x = -330+i*27+r.uniform(-4,4); h = r.uniform(6,24); pbox(k,'lejos',(x,-330-r.uniform(0,50),h/2-3),(r.uniform(12,26),12,h),faces='xXyYZ')

def build():
    k = Kit(); k.seg = 2.4
    for f in (suelo, manzanas, calle_vida, mobiliario, lejos): f(k); assert not k.stack, f.__name__
    return k
LAMP_W = 560
ALB = dict(aplacado=(.42,.40,.36), cesped=(.085,.13,.04), albero=(.42,.31,.18), seto=(.06,.11,.03), zinc=(.3,.31,.32), naranja=(.7,.28,.03), pintura=(.4,.4,.4), rotulo_luz=(.4,.4,.4), semaforo_off=(.03,.03,.03), car_pantalla=(.02,.03,.06), lejos_b=(.4,.39,.37), lejos_c=(.34,.24,.18), calzada=(.075,.075,.08), baldosa=(.3,.28,.25), adoquin=(.2,.18,.16), floor_pulido=(.3,.295,.285), cemento=(.24,.235,.225), bordillo=(.32,.31,.29), cal_ocre=(.55,.38,.18), cal_teja=(.45,.2,.11), cal_blanco=(.66,.63,.56), cal_rosa=(.56,.34,.27), cal_gris=(.36,.37,.37), cal_verde=(.3,.38,.29), zocalo=(.25,.24,.22), teja=(.42,.17,.09), piedra=(.42,.38,.31), corteza=(.12,.085,.06), follaje=(.09,.16,.045), lejos=(.2,.21,.23), monte=(.1,.13,.09), persiana=(.34,.33,.3), contra=(.08,.14,.11), puerta_verde=(.04,.12,.08), puerta_azul=(.05,.12,.22), puerta_roja=(.32,.05,.035), letrero=(.03,.035,.035), agua=(.05,.1,.11), baldosa_bar=(.3,.2,.14), ventana=(.05,.06,.07), escaparate=(.1,.08,.06), soil=(.03,.02,.013), terracotta=(.42,.155,.075), decal3=(.4,.4,.4), brass=(.5,.36,.16), glaze=(.05,.16,.2), duck=(.8,.5,.05), paper=(.7,.68,.62), rubber_tyre=(.03,.03,.03), car_glass=(.02,.02,.02), car_trim=(.02,.02,.02), wood_floor=(.2,.12,.06), cont_rust=(.24,.075,.035), cont_navy=(.035,.06,.095), cont_bone=(.46,.43,.37), cont_char=(.05,.053,.057), cont_red=(.42,.06,.03), cont_grey=(.17,.19,.2), panel_wood=(.05,.088,.076), plaster_old=(.5,.45,.36), line_white=(.5,.49,.45), decal2=(.4,.4,.4))
