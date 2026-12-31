"""Las casas de Villagrís, pieza a pieza. El frente mira a -y; x a lo largo, z arriba.
Tres maneras de construir: `viejo` (revoco, hierro y teja), `ensanche` (piedra abajo, miradores, cornisa) y `moderno` (terrazas corridas, aluminio, toldos)."""
import math, random, numpy as np
from kit import smooth, rotx, rotz
from rotulos import RR
PI = math.pi; PAV = .16; PB = 3.7
WID = [0]
def pbox(k, m, c, s, R0=None, faces='xXyYzZ', grp=None):
    """Caja sin biseles, para lo pequeño."""
    c = np.array(c,float); h = np.array(s,float)/2; V0, N, U, F = [], [], [], []
    for a, ch in enumerate('xyz'):
        for sg, q in ((-1,ch),(1,ch.upper())):
            if q not in faces: continue
            i, j = (a+1)%3, (a+2)%3; b = len(V0)
            for u, v in ((-1,-1),(1,-1),(1,1),(-1,1)):
                p = np.zeros(3); p[a] = sg*h[a]; p[i] = sg*u*h[i]; p[j] = v*h[j]; n = np.zeros(3); n[a] = sg; V0.append(p); N.append(n); U.append((p[i]+c[i],p[j]+c[j]) if a != 1 else (p[0],p[2]))
            F.append((b,b+1,b+2,b+3))
    M = np.eye(3) if R0 is None else R0; k.emit(m, np.array(V0)@M.T+c, np.array(N)@M.T, U, F, grp)
def rot(k, n, c, w, u=(1,0,0), v=(0,0,1), off=.006, m='decal3', h=None):
    r = RR[n]; u, v = np.array(u,float), np.array(v,float); h = h or w*r[4]; o = np.array(c,float)-u*w/2-v*h/2+np.cross(u,v)*off; k.sheet(m, o, u*w, v*h, 1, 1, uv=r[:4], grp='vc')
def glass(k, m, o, u, v):
    WID[0] = (WID[0]*7+3)%509; i = WID[0]; k.sheet(m, o, u, v, uv=(i+.02,.02,i+.98,.98), grp='vc')
def moldura(k, m, x0, x1, prof, ends=True, grp='vc'):
    """Perfil [(saliente, z)…] de abajo arriba, corrido de x0 a x1, con sus vueltas en los extremos."""
    P, N, U, F = [], [], [], []; g = k.grp; k.grp = grp
    for (a,za),(b,zb) in zip(prof,prof[1:]):
        L = math.hypot(b-a,zb-za) or 1e-6; n = np.array((0,-(zb-za)/L,(a-b)/L)); n = -n if False else n; i = len(P); P += [(x0,-a,za),(x1,-a,za),(x1,-b,zb),(x0,-b,zb)]; N += [n]*4; U += [(x0,za),(x1,za),(x1,zb),(x0,zb)]; F.append((i,i+1,i+2,i+3))
    k.emit(m,P,N,U,F)
    if ends:
        for x, s in ((x0,-1),(x1,1)):
            for (a,za),(b,zb) in zip(prof,prof[1:]):
                if zb-za > 1e-4: q = [(x,.02,za),(x,-a,za),(x,-b,zb),(x,.02,zb)]; k.emit(m,q if s > 0 else q[::-1],[(s,0,0)]*4,[(0,0)]*4,[(0,1,2,3)])
    k.grp = g
CORNISA = lambda z, s=.34: [(0,z-.42),(.05,z-.42),(.05,z-.30),(.11*s/.34,z-.24),(.12*s/.34,z-.17),(s*.8,z-.12),(s,z-.05),(s,z),(0,z+.02)]
IMPOSTA = lambda z, s=.09: [(0,z-.09),(s*.6,z-.07),(s,z-.02),(s,z+.03),(0,z+.06)]
def cortes(k, w, h, mat, op, zoc=1.0, zmat='zocalo', dz=(), x0=0.):
    k.grp = 'lm'; xs = sorted({x0,w}|{q for o in op for q in o[:2]}); zs = sorted({0.,zoc,h}|{q for o in op for q in o[2:4]}|set(dz)); zs = [z for z in zs if z <= h]
    for j in range(len(zs)-1):
        run = None
        for i in range(len(xs)):
            libre = i < len(xs)-1 and not any(o[0] < (xs[i]+xs[i+1])/2 < o[1] and o[2] < (zs[j]+zs[j+1])/2 < o[3] for o in op)
            if libre and run is None: run = xs[i]
            if not libre and run is not None: a, b = run, xs[i]; run = None; k.sheet(zmat if zs[j+1] <= zoc+.001 and zmat else mat,(a,0,zs[j]),(b-a,0,0),(0,0,zs[j+1]-zs[j]),uv=(a,zs[j],b,zs[j+1]))
    k.grp = 'vc'
def jambas(k, a, b, c, d, t, m='cal_blanco', suelo=True):
    for o, u, v in (((a,0,c),(0,t,0),(0,0,d-c)),((b,t,c),(0,-t,0),(0,0,d-c)),((a,t,d),(b-a,0,0),(0,-t,0)))+((((a,0,c),(b-a,0,0),(0,t,0)),) if suelo else ()): k.sheet(m,o,u,v,grp='vc')
def reja_balcon(k, x0, x1, y, z, h=1.0, lados=True, fino=.155):
    k.grp = 'dt'; m = 'steel_black'; [pbox(k,m,((x0+x1)/2,y,z+q),(x1-x0,.035,s)) for q, s in ((.07,.025),(h-.14,.018),(h,.045))]; n = max(2,int((x1-x0)/fino))
    for i in range(n+1): x = x0+(x1-x0)*i/n; pbox(k,m,(x,y,z+h/2),(.016,.016,h-.1),faces='xXy'); i < n and i%2 == 0 and pbox(k,m,(x+(x1-x0)/n/2,y,z+h-.07),(.05,.012,.05),R0=rotx(0),faces='yY')
    if lados: [(pbox(k,m,(x,y/2,z+q),(.035,-y,.03)),[pbox(k,m,(x,y+i*.13,z+h/2),(.016,.016,h-.1),faces='xXy') for i in range(1,int(-y/.13))]) for x in (x0,x1) for q in (.07,h)]
    k.grp = 'vc'
def maceta(k, x, y, z, r, rnd):
    g = k.grp; k.grp = 'dt'; k.lathe('terracotta',[(r*.7,0),(r,r*1.5),(r*1.08,r*1.5),(r*1.08,r*1.75),(0,r*1.7)],7,(x,y,z)); k.grp = g; mata(k,(x,y,z+r*1.7),r*1.9,14,rnd)
def mata(k, c, s, n, rnd, m='follaje'):
    P, N, U, F = [], [], [], []
    for i in range(n):
        a = rnd.uniform(0,2*PI); e = rnd.uniform(.1,1.35); d = np.array((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))); L = s*rnd.uniform(.7,1.25); side = np.array((-math.sin(a),math.cos(a),0)); w = L*.26; b = len(P); up = np.cross(d,side); up = up if up[2] > 0 else -up
        for t, dr in ((0,0),(.5,.0),(1,-.35)):
            q = np.array(c)+d*L*t+np.array((0,0,dr*L)); [(P.append(q+side*sg*w*(1 if t < 1 else .9)), N.append(up*.6+np.array((0,0,.4))+d*.3), U.append(((sg+1)/2,t))) for sg in (-1,1)]
        F += [(b,b+1,b+3,b+2),(b+2,b+3,b+5,b+4)]
    k.emit(m,P,N,U,F,raw=True)
def carpinteria(k, a, b, c, d, y, m, hojas=2, trav=None, g=.06):
    k.grp = 'dt'; w = b-a; [pbox(k,m,(a+w*i/hojas+(g/2 if i == 0 else -g/2 if i == hojas else 0),y,(c+d)/2),(g if 0 < i < hojas else g,.05,d-c),faces='xXy') for i in range(hojas+1)]; [pbox(k,m,((a+b)/2,y,z),(w,.05,g),faces='yzZ') for z in (c+g/2,d-g/2)+((c+(d-c)*trav,) if trav else ())]; k.grp = 'vc'
def aire(k, x, y, z):
    k.grp = 'dt'; pbox(k,'paint_white',(x,y-.17,z+.3),(.82,.3,.58)); k.lathe('steel_black',[(.21,0),(.23,.012),(0,.02)],14,(x-.12,y-.322,z+.3),axis=1) if False else pbox(k,'steel_black',(x-.12,y-.325,z+.3),(.44,.012,.44),faces='y'); [pbox(k,'paint_white',(x-.12,y-.335,z+.12+i*.06),(.44,.006,.012),faces='y') for i in range(7)]; [pbox(k,'steel_dark',(x+s*.3,y-.14,z-.03),(.04,.3,.04)) for s in (-1,1)]; k.cyl('cal_blanco',(x+.44,y-.05,z+.2),(x+.52,y-.03,z-1.2),.018,5); k.grp = 'vc'
def persiana(k, a, b, d, q, y):
    pbox(k,'persiana',((a+b)/2,y,d-q/2),(b-a-.02,.02,q),faces='yz',grp='dt'); n = int(q/.09); [pbox(k,'zocalo',((a+b)/2,y-.011,d-i*.09),(b-a-.04,.004,.012),faces='y',grp='dt') for i in range(1,n)]
def toldo_brazo(k, x, y, z, w, s, m, caida=.36):
    n = max(4,int(w/.24)); u = np.array((0,-s,-caida*s)); L = np.linalg.norm(u); k.grp = 'dt'
    for i in range(n):
        q = m if i%2 else 'fabric_white'; a = x-w/2+w*i/n; b = a+w/n; o = np.array((0,y,z)); P = [(a,*o[1:]),(b,*o[1:]),(b,*(o+u)[1:]),(a,*(o+u)[1:])]; nn = np.array((0,-caida,1.)); nn /= np.linalg.norm(nn); k.emit(q,P[::-1],[nn]*4,[(0,0)]*4,[(0,1,2,3)]); k.emit(q,P,[-nn]*4,[(0,0)]*4,[(0,1,2,3)]); pbox(k,q,((a+b)/2,y-s,z-caida*s-.11),(w/n,.012,.22),faces='yY')
    pbox(k,'cal_blanco',(x,y-.06,z+.04),(w+.1,.14,.14)); pbox(k,'cal_blanco',(x,y-s,z-caida*s),(w+.04,.04,.05)); [k.beam('steel_alu',(x+q*(w/2-.15),y-.05,z-.1),(x+q*(w/2-.4),y-s,z-caida*s-.02),.03,.03) for q in (-1,1)]; k.grp = 'vc'
def escaparate(k, a, b, c, d, fondo, rnd, tema):
    """Un escaparate con cosas de verdad detrás del cristal."""
    w = b-a; mx = (a+b)/2; y1 = fondo; k.grp = 'vc'; k.sheet('wood_plank',(a,.06,c+.02),(w,0,0),(0,y1-.06,0)); k.sheet('cal_blanco',(a,y1,c),(w,0,0),(0,0,d-c)); [k.sheet('cal_blanco',(x,.06 if s > 0 else y1,c),(0,s*(y1-.06),0),(0,0,d-c)) for x, s in ((a,1),(b,-1))]; k.sheet('cal_blanco',(a,y1,d),(w,0,0),(0,-y1+.06,0)); k.grp = 'dt'; [pbox(k,'emis_int',(a+w*(i+.5)/max(1,round(w/1.6)),y1*.4,d-.03),(.9,.09,.03)) for i in range(max(1,round(w/1.6)))]
    pal = dict(comida=('cal_teja','puerta_verde','cal_ocre','brass','puerta_roja','paper','puerta_azul'),ropa=('jersey','fabric_navy','canvas_dummy','cal_rosa','fabric_accent','paper'),salud=('paint_white','cal_verde','paper','puerta_verde','paint_white','cal_gris'),varios=('cardboard','cal_teja','cal_verde','puerta_azul','brass','cal_blanco','terracotta'),libros=('puerta_roja','puerta_azul','cal_ocre','paper','puerta_verde','wood_dark')).get(tema,('cardboard','cal_teja','brass','paper'))
    n = max(2,int((d-c-.35)/.42))
    for j in range(n):                                                 # estantes al fondo, llenos
        z = c+.18+j*(d-c-.25)/n; pbox(k,'wood_dark',(mx,y1-.17,z),(w-.1,.32,.03)); x = a+.12
        while x < b-.2:
            s = rnd.uniform(.05,.09) if tema == 'libros' else rnd.uniform(.11,.24); hh = rnd.uniform(.16,.30); q = rnd.choice(pal)
            if tema in ('comida','salud') and rnd.random() < .5: rep = rnd.randint(2,4); [pbox(k,q,(x+s*.35+i*s*.8,y1-.2,z+.015+hh*.4),(s*.68,.18,hh*.8),faces='xXyZ') for i in range(rep)]; x += rep*s*.8+.04
            else: pbox(k,q,(x+s/2,y1-.19,z+.015+hh/2),(s*.92,.2,hh),faces='xXyZ'); x += s+(.004 if tema == 'libros' else rnd.uniform(.02,.1))
    if tema == 'ropa':
        for i in range(max(1,int(w/1.0))): x = a+.5+i*(w-1)/max(1,int(w/1.0)-1 or 1); m = rnd.choice(pal); k.lathe('steel_alu',[(0,0),(.16,0),(.15,.02),(.015,.03),(.015,.8),(0,.8)],10,(x,.5,c+.02)); k.lathe(m,[(.13,.62),(.17,.72),(.13,.98),(.19,1.26),(.17,1.36),(.05,1.43),(.045,1.5),(0,1.5)],12,(x,.5,c+.02)); [k.beam(m,(x+s*.18,.5,c+1.34),(x+s*.27,.46,c+.92),.075,.075) for s in (-1,1)]
    else:
        for i in range(int(w/.55)): x = a+.3+i*.55; hh = rnd.uniform(.14,.42); q = rnd.choice(pal); pbox(k,q,(x,.38,c+.02+hh/2),(rnd.uniform(.2,.38),.26,hh),faces='xXyZ')
    k.grp = 'vc'
def luz_tienda(k, a, b, c, d, y=0.): glass(k,'glass_clear',(a,y,c),(b-a,0,0),(0,0,d-c))
TEMA = dict(farmacia='salud',pan='comida',fruta='comida',ultra='comida',super='comida',zapatos='ropa',sastre='ropa',libros='libros',musica='libros',estanco='libros',flores='varios',cafe='comida')
VERDES = ('puerta_verde','puerta_azul','puerta_roja','wood_dark','steel_black')

def comercio(k, w, sign, rnd, st, abierto=False, dx=None, hue=None):
    """El bajo comercial: zócalo, escaparate, puerta retranqueada, rótulo y toldo. Devuelve sus huecos."""
    dx = w*.76 if dx is None else dx; a, b = (w*.07,w*.60) if abierto else (.45,dx-.72); c, d = (.8,2.75) if abierto else (.42,2.75); m = rnd.choice(VERDES) if st != 'moderno' else rnd.choice(('steel_alu','steel_dark','steel_alu')); r = RR[sign] if sign else None; dw = .8 if abierto else .62
    def pinta():
        jambas(k,a,b,c,d,.14,'steel_dark' if st == 'moderno' else 'cal_blanco')
        if not abierto: escaparate(k,a,b,c,d,1.25,rnd,TEMA.get(sign,'varios'))
        luz_tienda(k,a,b,c,d,.05); n = max(1,round((b-a)/1.5)); carpinteria(k,a,b,c,d,.05,m,n,None if st == 'moderno' else .78,.07)
        if st != 'moderno':                                            # forro de madera pintada, con cuarterones
            pbox(k,m,((a+b)/2,-.035,(PAV+c)/2),(b-a+.16,.07,c-PAV)); q = max(2,round((b-a)/.9)); [pbox(k,m,(a+(b-a)*(i+.5)/q,-.08,(PAV+c)/2+.01),((b-a)/q-.14,.03,c-PAV-.12)) for i in range(q)]; [pbox(k,m,(x,-.05,(PAV+3.0)/2),(.16,.10,3.0-PAV)) for x in (a-.12,dx-dw-.10,dx+dw+.10)]; moldura(k,m,a-.2,dx+dw+.18,[(0,2.84),(.08,2.84),(.08,2.92),(.05,2.93),(.05,3.42),(.13,3.45),(.17,3.53),(0,3.55)])
            sign and rot(k,sign,((a+dx+dw)/2,-.05,3.18),min(dx+dw-a-.2,.42/r[4]),off=.012)
        else:
            pbox(k,'steel_dark',((a+dx+dw)/2,-.05,3.16),(dx+dw-a+.3,.12,.66)); sign and rot(k,sign,((a+dx+dw)/2,-.11,3.16),min(dx+dw-a,.56/r[4]),off=.012,m='rotulo_luz'); pbox(k,'steel_alu',((a+b)/2,.02,(PAV+c)/2),(b-a+.1,.05,c-PAV))
        if not abierto:                                                # puerta de cristal, metida hacia dentro
            for o, u, v in (((dx-dw,0,PAV),(0,.55,0),(0,0,2.6-PAV)),((dx+dw,.55,PAV),(0,-.55,0),(0,0,2.6-PAV)),((dx-dw,.55,2.6),(2*dw,0,0),(0,-.55,0)),((dx-dw,0,PAV+.004),(2*dw,0,0),(0,.55,0))): k.sheet('cal_blanco' if u[1] or v[1] < 0 else 'concrete',o,u,v)
            glass(k,'escaparate',(dx-dw,.60,PAV),(2*dw,0,0),(0,0,2.6-PAV)); luz_tienda(k,dx-dw,dx+dw,PAV,2.6,.55); carpinteria(k,dx-dw,dx+dw,PAV,2.6,.54,m,2 if dw > .7 else 1,.86,.08); k.cyl('steel_alu',(dx+dw*.55,.48,PAV+.75),(dx+dw*.55,.48,PAV+1.45),.016,8); rnd.random() < .7 and rot(k,rnd.choice(('abierto','horario')),(dx-.12,.53,1.62),.34,off=.01)
        if sign == 'farmacia': cruz(k,w-.35,-.75,3.9)
        elif rnd.random() < .55 and st != 'moderno':                   # banderola
            x = w-.3; k.grp = 'dt'; k.cyl('steel_black',(x,0,3.95),(x,-.85,3.95),.018,6); k.lathe('steel_black',[(0,-.03),(.03,0),(0,.05)],6,(x,-.87,3.95)); pbox(k,m,(x,-.5,3.6),(.05,.56,.5)); k.grp = 'vc'
        q = rnd.random()
        if q < .55 and not abierto: toldo_brazo(k,(a+b)/2,-.12,2.86 if st != 'moderno' else 2.8,b-a+.1,1.05,rnd.choice(('fabric_accent','puerta_verde','puerta_azul','fabric_navy')))
        if q > .35 and st != 'moderno': [(k.cyl('steel_black',(x,-.12,3.62),(x,-.42,3.72),.012,5,grp='dt'),k.lathe('emis_warm',[(0,-.02),(.05,0),(.03,.05),(0,.05)],8,(x,-.44,3.66))) for x in np.linspace(a+.3,dx+dw-.3,max(2,round((dx-a)/1.6)))]
    return [(a,b,c,d,'x'),(dx-dw,dx+dw,PAV if not abierto else 0.,2.6 if not abierto else 2.65,'x')], pinta
def cruz(k, x, y, z):
    k.grp = 'vc'; k.cyl('steel_black',(x,0,z),(x,y,z),.03,8); [pbox(k,'steel_dark',(x,y-.05,z),s) for s in ((.16,.98,.36),(.16,.36,.98))]; [k.sheet('emis_cruz',(x+s*.085,y-.05-s*w/2,z-h/2),(0,s*w,0),(0,0,h)) for s in (-1,1) for w, h in ((.9,.28),(.28,.9))]
def portal(k, x, rnd, st, alto=2.75, ancho=1.15):
    """Puerta de vecinos: hueco y dibujo."""
    a, b = x-ancho/2, x+ancho/2
    def pinta():
        jambas(k,a,b,PAV,alto,.26,'cal_blanco',False)
        if st == 'moderno': luz_tienda(k,a,b,PAV,alto,.22); glass(k,'escaparate',(a,.26,PAV),(b-a,0,0),(0,0,alto-PAV)); carpinteria(k,a,b,PAV,alto,.2,'steel_alu',1,.84,.09); k.cyl('steel_alu',(b-.2,.13,PAV+.7),(b-.2,.13,PAV+1.5),.018,8); pbox(k,'steel_alu',(b+.22,-.02,1.5),(.18,.05,.34)); [pbox(k,'steel_black',(b+.19+i*.05,-.05,1.42+j*.05),(.03,.01,.03),faces='y',grp='dt') for i in range(2) for j in range(5)]; pbox(k,'concrete',(x,-.5,alto+.22),(ancho+1.2,1.15,.14))
        else:
            m = rnd.choice(('puerta_verde','wood_dark','puerta_azul','puerta_roja','wood_dark')); k.box(m,(x,.24,(PAV+alto-.5)/2),(ancho,.07,alto-.5-PAV),b=.01); glass(k,'ventana',(a,.22,alto-.46),(ancho,0,0),(0,0,.44)); k.grp = 'dt'; pbox(k,m,(x,.2,alto-.48),(ancho,.09,.07)); [pbox(k,m,(x+s*ancho*.24,.195,z),(ancho*.36,.03,hh)) for s in (-1,1) for z, hh in ((PAV+.36,.5),(PAV+1.15,.86),(PAV+1.86,.28))]; [pbox(k,m,(x+s*ancho*.24,.18,z),(ancho*.26,.02,hh)) for s in (-1,1) for z, hh in ((PAV+.36,.38),(PAV+1.15,.74))]; pbox(k,'steel_black',(x,.19,(PAV+alto-.5)/2),(.02,.03,alto-.6-PAV)); [k.lathe('brass',[(0,-.05),(.024,-.04),(.028,-.01),(.012,0)],8,(x+s*.1,.17,PAV+1.05),axis=1) for s in (-1,1)]; [k.cyl('steel_black',(a+ancho*i/6,.2,alto-.42),(a+ancho*i/6,.2,alto-.04),.008,4) for i in range(1,6)]; pbox(k,'brass',(b+.2,-.012,1.45),(.09,.02,.2)); k.grp = 'vc'
            [pbox(k,'concrete',(x+s*(ancho/2+.10),-.035,(alto+PAV)/2),(.2,.13,alto-PAV)) for s in (-1,1)]; moldura(k,'concrete',a-.26,b+.26,[(0,alto),(.06,alto),(.07,alto+.16),(.16,alto+.2),(.18,alto+.27),(0,alto+.3)])
        k.box('concrete',(x,-.02,PAV/2+.05),(ancho+.12,.62,PAV+.1),b=.015)
    return [(a,b,PAV,alto,'x')], pinta
def garaje(k, a, b, rnd):
    def pinta(): jambas(k,a,b,PAV-.1,2.7,.2,'cal_blanco',False); m = rnd.choice(('steel_slat','puerta_verde','paint_grey','puerta_azul')); pbox(k,m,((a+b)/2,.18,1.4),(b-a,.04,2.6),faces='y'); [pbox(k,m,((a+b)/2,.15,.2+i*.125),(b-a-.02,.03,.105),faces='yzZ',grp='dt') for i in range(20)]; pbox(k,'steel_dark',((a+b)/2,-.01,2.82),(b-a+.2,.2,.26)); rnd.random() < .5 and rot(k,'vado',((a+b)/2,.13,1.75),.42,off=.01)
    return [(a,b,PAV-.1,2.7,'x')], pinta
def ventana(k, a, b, c, d, st, rnd, tipo, marco):
    """tipo: 'v' ventana, 'b' balcón, 'r' reja."""
    mx = (a+b)/2; w = b-a; t = .2; jambas(k,a,b,c,d,t); q = rnd.random(); glass(k,'ventana',(a,t,c),(w,0,0),(0,0,d-c)); carpinteria(k,a,b,c,d,t-.03,marco,2,None if tipo == 'b' else .72)
    if st == 'moderno': q < .75 and persiana(k,a,b,d,(d-c)*rnd.uniform(.1,.65),t-.09); pbox(k,'concrete',(mx,-.02,c-.03),(w+.1,.12,.05))
    else:
        g = .13; [pbox(k,'cal_blanco' if st == 'viejo' else 'concrete',(mx+s*(w/2+g/2),-.022,(c+d)/2),(g,.05,d-c),faces='xXy') for s in (-1,1)]; 
        if st == 'ensanche': moldura(k,'concrete',a-.22,b+.22,[(0,d+.02),(.05,d+.02),(.05,d+.16),(.12,d+.2),(.16,d+.27),(0,d+.3)]); rnd.random() < .5 and pbox(k,'concrete',(mx,-.07,d+.1),(.16,.1,.26))
        else: pbox(k,'cal_blanco',(mx,-.022,d+g/2),(w+2*g,.05,g),faces='xXyzZ')
        if tipo != 'b': moldura(k,'concrete',a-.18,b+.18,[(0,c-.12),(.05,c-.11),(.10,c-.05),(.13,c-.04),(.13,c),(0,c+.01)])
        if q < .38: persiana(k,a,b,d,(d-c)*rnd.uniform(.12,.6),t-.09)
        elif q < .78 and tipo != 'r':                                  # contraventanas de lamas
            m = marco if marco != 'cal_blanco' else 'contra'; k.grp = 'dt'
            for s in (-1,1): x = mx+s*(w*.75+.15); [pbox(k,'contra',(x+e*(w*.25-.03),-.05,(c+d)/2),(.05,.035,d-c)) for e in (-1,1)]; [pbox(k,'contra',(x,-.05,z),(w*.5,.035,.06)) for z in (c+.03,(c+d)/2,d-.03)]; pbox(k,'contra',(x,-.035,(c+d)/2),(w*.5-.06,.01,d-c),faces='y'); [pbox(k,'contra',(x,-.052,c+.1+i*.11),(w*.5-.1,.02,.05),R0=rotx(.6),faces='yZ') for i in range(int((d-c-.15)/.11))]
            k.grp = 'vc'
        if tipo == 'r': k.grp = 'dt'; [pbox(k,'steel_black',(a+.05+i*(w-.1)/7,-.06,(c+d)/2),(.018,.018,d-c+.1),faces='xXy') for i in range(8)]; [pbox(k,'steel_black',(mx,-.06,z),(w+.06,.022,.03)) for z in (c+.04,(c+d)/2,d-.04)]; k.grp = 'vc'
    if tipo == 'b':
        s = .62 if st == 'viejo' else .8; z = c-.02; x0, x1 = a-.34, b+.34; k.box('concrete',(mx,-s/2,z-.045),(x1-x0,s,.09),b=.012); pbox(k,'concrete',(mx,-s/2+.03,z-.12),(x1-x0-.1,s-.06,.06)); 
        k.grp = 'dt'
        for e in (-1,1): k.sweep('steel_black' if st == 'viejo' else 'concrete',smooth([(mx+e*w*.38,0,z-.55),(mx+e*w*.38,-s*.3,z-.44),(mx+e*w*.38,-s*.72,z-.16)],2),.022 if st == 'viejo' else .05,4)
        k.grp = 'vc'; reja_balcon(k,x0+.03,x1-.03,-s+.04,z)
        if rnd.random() < .45: [maceta(k,x0+.2+rnd.random()*(x1-x0-.4),-s+.17,z,.095,rnd) for _ in range(rnd.randint(1,4))]
    if q > .87 and tipo == 'v' and st != 'ensanche': aire(k,b+.62,0,c-.1)
def mirador(k, x, w, z0, z1, n, rnd):
    """Galería acristalada que vuela sobre la calle, planta a planta."""
    s = .72; m = 'cal_blanco'; H = (z1-z0)/n; moldura(k,'concrete',x-w/2-.06,x+w/2+.06,[(0,z0-.5),(.25,z0-.36),(.5,z0-.16),(s+.06,z0-.06),(s+.06,z0),(0,z0)])
    for i in range(n):
        z = z0+i*H; pbox(k,m,(x,-s/2,z+.36),(w,s,.72),faces='xXyzZ'); [pbox(k,m,(x-w/2+w*(j+.5)/3,-s-.012,z+.38),(w/3-.12,.03,.5),grp='dt') for j in range(3)]; c, d = z+.76, z+H-.34; glass(k,'ventana',(x-w/2+.03,-s+.05,c),(w-.06,0,0),(0,0,d-c)); [glass(k,'ventana',(x+e*(w/2-.03),-s+.04 if e > 0 else 0,c),(0,e*(s-.04),0),(0,0,d-c)) for e in (-1,1)]; k.grp = 'dt'
        [pbox(k,m,(x-w/2+.04+(w-.08)*j/3,-s+.04,(c+d)/2),(.075,.08,d-c)) for j in range(4)]; [pbox(k,m,(x,-s+.03,q),(w,.07,.06)) for q in (c,c+(d-c)*.76,d)]; [pbox(k,m,(x+e*(w/2-.03),-s/2,q),(.06,s,.06)) for e in (-1,1) for q in (c,c+(d-c)*.76,d)]; k.grp = 'vc'; pbox(k,m,(x,-s/2,z+H-.17),(w,s,.34),faces='xXyzZ'); moldura(k,m,x-w/2-.05,x+w/2+.05,[(s,z+H-.10),(s+.06,z+H-.06),(s+.06,z+H),(0,z+H)])
    pbox(k,'zinc',(x,-s/2,z1+.05),(w+.16,s+.12,.1))
def terraza(k, x0, x1, z, fh, st, rnd, tono, pinta_techo=True):
    """Terraza corrida: forjado, antepecho, mampara, toldo y lo que cada vecino deja fuera."""
    s = 1.35; mx = (x0+x1)/2; w = x1-x0; k.box('concrete',(mx,-s/2,z-.09),(w,s,.2),b=.015); p = tono
    if p == 'cristal': k.sheet('glass_clear',(x0+.05,-s+.05,z+.1),(w-.1,0,0),(0,0,.86)); k.grp = 'dt'; [pbox(k,'steel_alu',(x0+.05+(w-.1)*i/max(1,round(w/1.3)),-s+.05,z+.5),(.04,.05,1.0)) for i in range(max(1,round(w/1.3))+1)]; pbox(k,'steel_alu',(mx,-s+.05,z+1.0),(w,.07,.045)); [pbox(k,'steel_alu',(x,-s/2,z+1.0),(.05,s,.045)) for x in (x0+.03,x1-.03)]; k.grp = 'vc'
    elif p == 'obra': k.box('cal_blanco',(mx,-s+.07,z+.42),(w,.14,.84),b=.01); pbox(k,'steel_dark',(mx,-s+.07,z+1.0),(w,.05,.045)); [pbox(k,'steel_dark',(x0+.1+(w-.2)*i/4,-s+.07,z+.92),(.03,.03,.16),grp='dt') for i in range(5)]; [pbox(k,'cal_blanco',(x,-s/2,z+.42),(.12,s-.1,.84)) for x in (x0+.06,x1-.06)]
    else: reja_balcon(k,x0+.04,x1-.04,-s+.05,z,1.02,True,.11)
    q = rnd.random()
    if q < .5: toldo_brazo(k,mx+rnd.uniform(-.2,.2),-.05,z+fh-.28,min(w-.3,rnd.uniform(2.2,3.6)),rnd.uniform(.6,1.25),rnd.choice(('puerta_verde','fabric_navy','cal_teja','cal_ocre')),.45)
    if rnd.random() < .5: aire(k,x1-.6,-.0,z+.12)
    for _ in range(rnd.randint(0,3)): maceta(k,rnd.uniform(x0+.3,x1-.3),-s+.32,z+.01,rnd.uniform(.1,.17),rnd)
    if rnd.random() < .3: k.grp = 'dt'; x = rnd.uniform(x0+.6,x1-1.4); [pbox(k,'steel_alu',(x+e*.42,-.75+f*.2,z+.5),(.02,.02,1.0)) for e in (-1,1) for f in (-1,1)]; [pbox(k,rnd.choice(('fabric_white','cal_rosa','fabric_navy','cal_verde')),(x-.3+i*.2,-.75,z+.68),(.17,.02,rnd.uniform(.35,.62)),faces='xXyY') for i in range(4)]; k.grp = 'vc'
    if rnd.random() < .35: k.grp = 'dt'; x = rnd.uniform(x0+.6,x1-.6); k.lathe('cal_blanco',[(0,.68),(.34,.68),(.34,.71),(0,.71)],14,(x,-.7,z)); k.lathe('cal_blanco',[(.2,0),(.03,.04),(.03,.68)],8,(x,-.7,z)); [pbox(k,'cal_blanco',(x+e*.55,-.7,z+.42),(.4,.4,.03)) for e in (-1,1)]; [pbox(k,'cal_blanco',(x+e*.74,-.7,z+.65),(.03,.4,.45)) for e in (-1,1)]; k.grp = 'vc'
def tejado(k, w, d, h, rnd, st, lados=(False,False)):
    k.grp = 'vc'
    if st == 'viejo' and rnd.random() < .75:                          # teja a dos aguas, con alero de canecillos y canalón
        a = d*.17; k.corr('teja',(-.06,-.55,h-.02),(w+.12,0,0),(0,d/2+.55,a),.23,.055); k.corr('teja',(w+.06,d+.25,h-.02),(-w-.12,0,0),(0,-d/2-.25,a),.23,.055); [k.emit('cal_blanco',[(x,0,h-.05),(x,d/2,h+a-.05),(x,d,h-.05)],[(1 if x else -1,0,0)]*3,[(0,0),(d/2,1),(d,0)],[(0,1,2)[::-1]] if x else [(0,1,2)]) for x in (0,w)]
        pbox(k,'wood_dark',(w/2,-.27,h-.07),(w+.1,.54,.05)); k.grp = 'dt'; [pbox(k,'wood_dark',(.2+i*.48,-.22,h-.15),(.09,.44,.11),faces='xXyz') for i in range(int((w-.2)/.48)+1)]; k.grp = 'vc'; k.lathe('teja',[(0,0),(.1,0),(.1,w+.12),(0,w+.12)],8,(-.06,d/2,h+a+.0),axis=0); k.sweep('zinc',[(-.05,-.60,h-.09),(w+.05,-.60,h-.12)],.065,8); X, Z = w-.12, h-.12
        if rnd.random() < .4 and w > 6: x = w*rnd.uniform(.3,.7); y = d*.22; z = h+a*.44; pbox(k,'cal_blanco',(x,y+.4,z+.55),(1.3,1.6,1.3),faces='xXy'); glass(k,'ventana',(x-.4,y-.42,z+.15),(.8,0,0),(0,0,.85)); carpinteria(k,x-.4,x+.4,z+.15,z+1.0,y-.43,'cal_blanco',2); k.corr('teja',(x-.85,y-.65,z+1.12),(.85,0,.4),(0,2.6,0),.23,.04); k.corr('teja',(x,y-.65,z+1.52),(.85,0,-.4),(0,2.6,0),.23,.04); k.emit('cal_blanco',[(x-.65,y-.4,z+1.18),(x+.65,y-.4,z+1.18),(x,y-.4,z+1.48)],[(0,-1,0)]*3,[(0,0)]*3,[(0,1,2)])
    else:
        k.sheet('roof',(0,0,h-.02),(w,0,0),(0,d,0),2,2); s = .42 if st == 'ensanche' else .2; H = 1.0
        if st == 'ensanche': moldura(k,'concrete',-.0,w,CORNISA(h+.05,.46)); k.grp = 'dt'; [pbox(k,'concrete',(.22+i*.42,-.19,h-.13),(.13,.3,.12),faces='xXyz') for i in range(int(w/.42))]; k.grp = 'vc'
        elif st == 'viejo': moldura(k,'cal_blanco',0,w,CORNISA(h+.04,.3))
        if st == 'ensanche':                                           # balaustrada entre pilastras
            n = max(2,round(w/2.4)); [pbox(k,'cal_blanco',(w*i/n+(.14 if i == 0 else -.14 if i == n else 0),.12,h+.5),(.28,.28,.95)) for i in range(n+1)]; [pbox(k,'cal_blanco',(w/2,.12,z),(w,.24,q)) for z, q in ((h+.12,.16),(h+.92,.12))]; k.grp = 'dt'; [k.lathe('cal_blanco',[(.05,0),(.075,.12),(.035,.34),(.035,.42),(.06,.6),(.06,.66)],6,(x,.12,h+.2)) for x in np.arange(.4,w-.3,.27)]; k.grp = 'vc'
        else: [k.sheet('cal_blanco',o,u,(0,0,H-.2)) for o, u in (((0,0,h),(w,0,0)),((w,.2,h),(-w,0,0)))] if st != 'moderno' else (pbox(k,'cal_blanco',(w/2,.1,h+.4),(w,.2,.9)),pbox(k,'steel_alu',(w/2,.1,h+.87),(w+.06,.28,.05))); st != 'moderno' and pbox(k,'concrete',(w/2,.1,h+H-.17),(w+.04,.3,.08))
        [pbox(k,'cal_blanco',(x,d/2,h+.35),(.2,d,.8)) for x in (.1,w-.1)]; pbox(k,'cal_blanco',(w/2,d-.1,h+.35),(w,.2,.8)); X, Z = w-.12, h-.45
        if st == 'moderno':                                            # ático retranqueado, con placas
            a = 2.6; pbox(k,'cal_gris',(w*.5,a+(d-a-1)/2,h+1.35),(w*.62,d-a-1,2.7),faces='xXyYZ'); [glass(k,'ventana',(w*.22+i*1.5,a-.01,h+.3),(1.3,0,0),(0,0,2.0)) for i in range(int(w*.6/1.5))]; pbox(k,'concrete',(w*.5,a+(d-a-1)/2-.3,h+2.76),(w*.68,d-a+.1,.14)); [k.box('car_pantalla',(w*.3+i*1.15,d*.6,h+3.25),(1.0,1.65,.05),R=rotx(.5),b=.004) for i in range(min(4,int(w*.45/1.15)))]
        else:
            if rnd.random() < .55: x, y = w*rnd.uniform(.3,.7), d*.55; pbox(k,'cal_blanco',(x,y,h+1.2),(2.4,2.6,2.4),faces='xXyYZ'); k.box('puerta_verde',(x-.4,y-1.31,h+1.05),(.8,.06,2.0),b=.008); pbox(k,'concrete',(x,y,h+2.45),(2.7,2.9,.12))
            if rnd.random() < .4: k.lathe('steel_galv',[(0,0),(.62,0),(.62,1.2),(0,1.38)],14,(w*.25,d*.7,h+.6)); [pbox(k,'steel_dark',(w*.25+sx*.45,d*.7+sy*.45,h+.3),(.07,.07,.6)) for sx in (-1,1) for sy in (-1,1)]
    k.grp = 'dt'                                                       # bajante, chimenea, antena, parabólica
    k.sweep('zinc',smooth([(X,-.55 if st == 'viejo' else -.05,Z),(X,-.3 if st == 'viejo' else -.06,Z-.22),(X,-.07,Z-.45),(X,-.07,PB),(X,-.07,.5)],2),.045,6); [pbox(k,'steel_dark',(X,-.06,z),(.13,.05,.04)) for z in np.arange(1.2,Z-.6,1.9)]
    x = w*rnd.uniform(.55,.85); y = d*.68; pbox(k,'set_brick' if rnd.random() < .5 else 'cal_teja',(x,y,h+1.3),(.62,.5,1.9)); pbox(k,'concrete',(x,y,h+2.28),(.76,.64,.08)); [k.lathe('terracotta',[(.09,0),(.1,.3),(.075,.34)],8,(x+s*.16,y,h+2.3)) for s in (-1,1)]
    if rnd.random() < .7: x = w*rnd.uniform(.15,.5); k.cyl('steel_galv',(x,d*.45,h+.3),(x,d*.45,h+3.0),.018,5); [k.cyl('steel_galv',(x-.45+i*.05,d*.45,h+2.1+i*.15),(x+.45-i*.05,d*.45,h+2.1+i*.15),.008,4) for i in range(6)]
    if rnd.random() < .4: x = w*rnd.uniform(.2,.8); k.lathe('cal_blanco',[(0,.06),(.18,.09),(.33,.17),(.33,.155),(.18,.075),(0,.045)],14,(x,d*.3,h+1.5),axis=1); k.cyl('steel_galv',(x,d*.33,h+.4),(x,d*.33,h+1.6),.02,5)
    k.grp = 'vc'
def cables(k, w, h, rnd):
    k.grp = 'dt'; z = PB+rnd.uniform(-.02,.12); [k.sweep('steel_black',[(w*i/6,-.04-.012*j,z+j*.05-.035*math.sin(PI*(i%3)/3)) for i in range(7)],.009,4) for j in range(2)]; x = w*rnd.uniform(.12,.3); pbox(k,'cal_gris',(x,-.06,z-.16),(.2,.1,.26)); k.sweep('steel_black',[(x,-.05,z),(x+.02,-.05,h-.6)],.008,4); k.grp = 'vc'

def frente(k, w, h, mat, floors, st, rnd, bajo, sign=None, lado=False, puerta=.5):
    """Una cara entera: del zócalo a la última planta. `bajo`: casa, tienda, local, persiana, ciego."""
    op, P = [], []; fh = (h-PB-(.55 if st != 'moderno' else .25))/max(1,floors); z0 = PB+.05
    if st == 'moderno':
        n = max(1,round(w/5.2)); g = w/n; tono = rnd.choice(('cristal','obra','hierro'))
        for f in range(floors):
            for i in range(n): a = g*i+.35; b = g*(i+1)-.35; q = a+(b-a)*.58; op += [(a+.1,q-.12,z0+f*fh+.02,z0+f*fh+2.3,'t'),(q+.35,b-.1,z0+f*fh+.9,z0+f*fh+2.3,'m')]
    else:
        n = max(1,int(w/(2.35 if st == 'viejo' else 2.5))); g = w/n; bal = rnd.random(); mir = st == 'ensanche' and n >= 3 and not lado and rnd.random() < .6; cm = n//2 if n%2 else rnd.choice((0,n-1))
        for f in range(floors):
            for i in range(n):
                if mir and i == cm and f < floors: continue
                cx = g*(i+.5); b = (bal < .25 or (i+f)%2 == 0 or f == 0) and bal < .85 if st == 'viejo' else f < floors-1 or floors < 3; b = b and not lado; aw = .54 if st == 'viejo' else .58; z = z0+f*fh+(.10 if b else .85); op.append((cx-aw,cx+aw,z,min(z0+f*fh+fh-.42,z0+f*fh+2.5),'b' if b else 'v'))
        if mir: P.append(lambda: mirador(k,g*(cm+.5),min(2.1,g*.86),z0+.45,z0+floors*fh-.25,floors,rnd))
    if bajo in ('tienda','local'): o, p = comercio(k,w,sign,rnd,st,bajo == 'local'); op += o; P.append(p)
    elif bajo == 'casa':
        x = w*puerta; o, p = portal(k,x,rnd,st); op += o; P.append(p)
        if w > 4.6: op += [(x+s*w*.31-.5,x+s*w*.31+.5,1.15,2.6,'r') for s in (-1,1)] if st != 'moderno' or w < 9 else []
        if st == 'moderno' and w > 9: o, p = garaje(k,.8,3.6,rnd); op += o; P.append(p); op += [(w-4.0+i*1.6,w-2.9+i*1.6,1.2,2.5,'r') for i in range(2)]
    elif bajo == 'persiana': o, p = garaje(k,w*.10,w*.62 if w > 5 else w*.9,rnd); op += o; P.append(p); w > 5 and (lambda q: (op.extend(q[0]),P.append(q[1])))(portal(k,w*.82,rnd,st,2.6,1.0))
    elif bajo == 'ciego': op += [(g_-.45,g_+.45,1.3,2.5,'r') for g_ in np.linspace(1.6,w-1.6,max(1,int(w/3.2)))] if w > 3 else []
    rust = st == 'ensanche'; cortes(k,w,h,mat,op,PB-.05 if rust else 1.0 if st != 'moderno' else PB-.05,'piedra' if rust else 'zocalo' if st != 'moderno' else 'aplacado')
    if rust: k.grp = 'dt'; [pbox(k,'zocalo',((a+b)/2,-.002,z),(b-a,.012,.03),faces='y') for z in np.arange(.55,PB-.2,.52) for a, b in huecos_x(w,op,z)]; k.grp = 'vc'
    marco = rnd.choice(('wood_dark','cal_blanco','puerta_verde','cal_blanco')) if st != 'moderno' else rnd.choice(('steel_alu','steel_dark','cal_blanco'))
    for a, b, c, d, t in op:
        if t in 'vbr': ventana(k,a,b,c,d,st,rnd,t,marco)
        elif t in 'tm': jambas(k,a,b,c,d,.2); glass(k,'ventana',(a,.2,c),(b-a,0,0),(0,0,d-c)); carpinteria(k,a,b,c,d,.17,marco,2); rnd.random() < .6 and persiana(k,a,b,d,(d-c)*rnd.uniform(.08,.7),.12)
    [p() for p in P]
    if st == 'moderno':
        for f in range(floors):
            for i in range(n): terraza(k,g*i+.12,g*(i+1)-.12,z0+f*fh,fh,st,rnd,tono)
        [pbox(k,mat if mat != 'cal_blanco' else 'cal_gris',(g*i,-.7,(PB+h)/2),(.16,1.4,h-PB)) for i in range(n+1)] if tono != 'cristal' else None; pbox(k,'concrete',(w/2,-.7,h+.02),(w,1.5,.16))
    else:
        moldura(k,'concrete' if st == 'ensanche' else 'cal_blanco',0,w,IMPOSTA(PB-.02,.14)); st == 'ensanche' and floors > 1 and moldura(k,'concrete',0,w,IMPOSTA(z0+(floors-1)*fh-.1,.08))
        if st == 'viejo' or rnd.random() < .5:                         # cadenas de esquina
            k.grp = 'dt'; [pbox(k,'concrete' if st != 'viejo' else 'zocalo',(x+(s*(.21 if i%2 else .15)),-.012,1.18+i*.36),(.42 if i%2 else .3,.05,.33),faces='xXyzZ') for x, s in ((0,1),(w,-1)) for i in range(int((h-1.6)/.36))]; k.grp = 'vc'
        cables(k,w,h,rnd); rnd.random() < .5 and farolillo(k,w*rnd.choice((.05,.95)),3.05)
def huecos_x(w, op, z):
    X = sorted((o[0],o[1]) for o in op if o[2]-.02 < z < o[3]+.02); a = 0.; R = []
    for p, q in X: (p > a) and R.append((a,p)); a = max(a,q)
    a < w and R.append((a,w)); return R
def farolillo(k, x, z): k.grp = 'dt'; k.sweep('steel_black',smooth([(x,0,z+.5),(x,-.2,z+.62),(x,-.4,z+.5)],3),.014,5); [pbox(k,'steel_black',(x+a*.1,-.4+b*.1,z+.26),(.014,.014,.3)) for a in (-1,1) for b in (-1,1)]; k.lathe('steel_black',[(.17,.4),(.04,.52),(0,.54)],4,(x,-.4,z)); k.lathe('emis_farola',[(0,.12),(.06,.16),(.05,.32),(0,.36)],8,(x,-.4,z)); k.grp = 'vc'
