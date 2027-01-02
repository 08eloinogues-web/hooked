"""Locales sueltos de Villagrís: exposición de coches, garajes, naves pequeñas, viveros, astillero y villa.
Cada uno es un casco de verdad: cuatro paredes con sus huecos, cubierta, suelo, techo y luz dentro."""
import math, numpy as np
from fachadas import *
from rotulos import RR
PI = math.pi; LOCS = {}; PLANO = []; T_ = .2
def apunta(k, name, w, d, h, door):
    rz = math.atan2(k.R[1,0],k.R[0,0]); q = [k.R@np.array(c)+k.T for c in ((0,0,0),(w,d,0))]
    LOCS[name] = dict(x=round(float(k.T[0]),3),z=round(-float(k.T[1]),3),yaw=round(rz,5),w=round(w,3),d=round(d,3),h=round(h,3),puerta=[round(door[0],3),round(door[1],3)]); return q
def trozos(a0, a1, h, op):
    """Lo que queda de pared al quitarle los huecos: (x0, x1, z0, z1)."""
    X = sorted({a0,a1,*[min(max(v,a0),a1) for o in op for v in o[:2]]}); R = []
    for a, b in zip(X,X[1:]):
        if b-a < .01: continue
        m = (a+b)/2; o = next((o for o in op if o[0] <= m <= o[1]),None)
        if not o: R.append((a,b,0,h)); continue
        if o[2] > .02: R.append((a,b,0,o[2]))
        if o[3] < h-.02: R.append((a,b,o[3],h))
    return R
def pared(k, L, H, h, ext, dent, op, marco='steel_dark', zoc=.5, zmat='zocalo'):
    """Un lado entero, por fuera y por dentro. Huecos: (x0,x1,z0,z1,'g' cristal | 'p' paso | 'n' portón subido)."""
    k.grp = 'lm'; cortes(k,L,H,ext,op,zoc,zmat); k.grp = 'lm'
    for a, b, z0, z1 in trozos(T_,L-T_,h,op): k.sheet(dent,(b,T_,z0),(a-b,0,0),(0,0,z1-z0),max(1,int((b-a)/3)),1)
    k.grp = 'vc'
    for a, b, c, d, t in op:
        for q in (((a+b)/2,T_/2,d,b-a,.02),): pbox(k,marco,(q[0],q[1],q[2]-.01),(q[3],T_+.06,.05))
        [pbox(k,marco,(x,T_/2,(c+d)/2),(.07,T_+.06,d-c)) for x in (a+.03,b-.03)]
        if t == 'g':
            pbox(k,marco,((a+b)/2,T_/2,c+.01),(b-a,T_+.1,.05)); luz_tienda(k,a,b,c,d,.06); carpinteria(k,a,b,c,d,.06,marco,max(1,round((b-a)/1.9)),None,.07); k.col(((a+b)/2,.1,H/2),(b-a,T_+.02,H))
        else:
            k.col(((a+b)/2,.1,(d+H)/2),(b-a,T_+.02,H-d))
            if t == 'n':                                               # persiana recogida y guías
                pbox(k,marco,((a+b)/2,-.10,d+.22),(b-a+.3,.34,.46)); [pbox(k,'steel_slat',((a+b)/2,.02,d-.04-i*.09),(b-a-.14,.05,.08)) for i in range(3)]; [pbox(k,'paint_accent',(x,-.02,.45),(.12,.12,.9)) for x in (a-.1,b+.1)]
            else: pbox(k,'concrete',((a+b)/2,-.25,.05),(b-a+.3,.5,.1))
    for a, b, z0, z1 in trozos(0,L,H,[(o[0],o[1],0,H) for o in op]): k.col(((a+b)/2,.1,H/2),(b-a,T_+.02,H))
def piel(k, L, H, op, ext, marco):
    """Lo que hace creíble una pared de nave: nervios, pilastras, juntas, canalón, bajante y cableado."""
    k.grp = 'dt'; libre = lambda x, m=.06: [(z0,z1) for a,b,z0,z1 in trozos(0,L,H,[(o[0]-m,o[1]+m,o[2]-m,o[3]+m) for o in op]) if a <= x <= b and z1-z0 > .2]
    if ext in ('cladding','wood_plank'):
        p = .3 if ext == 'cladding' else .24
        for i in range(1,int(L/p)): x = L*i/int(L/p); [pbox(k,ext,(x,-.016,(max(z0,.5)+z1)/2),(.11 if ext == 'cladding' else .035,.034,z1-max(z0,.5)),faces='xXy') for z0,z1 in libre(x) if z1 > .6]
    elif ext in ('set_brick','cal_gris'):
        n = max(2,round(L/4)+1)
        for i in range(n): x = .16+(L-.32)*i/(n-1); [pbox(k,ext,(x,-.05,(z0+z1)/2),(.3,.11,z1-z0),faces='xXy') for z0,z1 in libre(x,.2) if z0 < .1]
        pbox(k,'concrete',(L/2,-.06,H-.9),(L+.1,.13,.16))
    else: [pbox(k,'zocalo',((a+b)/2,-.002,z),(b-a,.01,.02),faces='y') for z in (1.3,2.1,2.9,3.7,4.5) if z < H-.1 for a,b in huecos_x(L,op,z)]
    k.cyl('steel_galv',(L-.12,-.13,.05),(L-.12,-.13,H),.045,7); k.sweep('steel_galv',[(0,-.1,H-.04),(L,-.1,H-.04)],.06,7); k.sweep('car_trim',smooth([(.3,-.03,H-.4),(L*.3,-.04,H-.52),(L*.6,-.04,H-.48),(L-.3,-.03,H-.4)],3),.012,4); pbox(k,'steel_galv',(.5,-.08,1.5),(.34,.16,.5)); k.grp = 'vc'
def casco(k, name, w, d, H, h, ext, room, frente_, izq=(), der=(), detras=(), techo='plano', marco='steel_dark', sign=None, sw=4.5, sz=None, luces=None, zmat='zocalo', int_=None):
    """Edificio de una planta al que se entra. `room`: pared, suelo, techo."""
    m, suelo, cielo = room; PLANO.append([k.R@np.array(c)+k.T for c in ((0,0,0),(w,d,0))])
    for L, op, at in ((w,frente_,(0,0,0,0)),(d,der,(w,0,0,PI/2)),(w,detras,(w,d,0,PI)),(d,izq,(0,d,0,-PI/2))):
        with k.at(*at): pared(k,L,H,h,ext,m,list(op),marco,zmat=zmat); techo != 'cristal' and piel(k,L,H,list(op),ext,marco)
    k.grp = 'lm'; k.sheet(suelo,(T_,0,.012),(w-2*T_,0,0),(0,d-T_,0),3,3); k.col((w/2,d/2,-.4),(w,d,.84),tag='floor')
    if techo == 'cristal':                                             # invernadero: cerchas y vidrio a dos aguas
        k.grp = 'vc'; r = 1.3; n = max(2,round(w/2.2))
        for s in (0,1):
            y = 0 if s == 0 else d; o, u, v = ((0,0,H),(w,0,0),(0,d/2,r)) if s == 0 else ((w,d,H),(-w,0,0),(0,-d/2,r)); k.sheet('glass_clear',o,u,v,2,1)
            [k.beam(marco,(w*i/n,y,H),(w*i/n,d/2,H+r),.07,.09) for i in range(n+1)]; k.beam(marco,(0,y,H),(w,y,H),.1,.12); k.beam(marco,(0,(y+d/2)/2,H+r/2),(w,(y+d/2)/2,H+r/2),.05,.05)
        k.beam(marco,(0,d/2,H+r),(w,d/2,H+r),.1,.1); [k.beam(marco,(w*i/n,0,H-.05),(w*i/n,d,H-.05),.05,.07) for i in range(1,n,1)]; [k.emit('glass_clear',[(x,0,H),(x,d/2,H+r),(x,d,H)],[(s,0,0)]*3,[(0,0),(1,1),(2,0)],[(0,1,2) if s < 0 else (0,2,1)]) for x,s in ((0,-1),(w,1))]; k.col((w/2,d/2,H+.6),(w,d,1))
    else:
        k.sheet(cielo,(T_,d-T_,h),(w-2*T_,0,0),(0,-d+2*T_,0),2,2); k.sheet('roof',(0,0,H),(w,0,0),(0,d,0),2,2); k.grp = 'vc'; [pbox(k,ext if techo == 'plano' else marco,c,s) for c,s in (((w/2,.1,H+.15),(w+.1,.24,.34)),((w/2,d-.1,H+.15),(w+.1,.24,.34)),((.1,d/2,H+.15),(.24,d,.34)),((w-.1,d/2,H+.15),(.24,d,.34)))]; k.col((w/2,d/2,h+(H-h)/2+.1),(w,d,H-h+.2))
        k.box('steel_galv',(w*.3,d*.6,H+.5),(1.3,1.0,.8),b=.03); k.cyl('steel_galv',(w*.68,d*.7,H),(w*.68,d*.7,H+1.0),.16,10)
    k.grp = 'vc'; zl = (H if techo == 'cristal' else h)-.07; L_ = luces or [(w*(i+.5)/max(1,round(w/4.6)),d*(j+.5)/max(1,round(d/4.4))) for i in range(max(1,round(w/4.6))) for j in range(max(1,round(d/4.4)))]
    for x, y in L_: pbox(k,'steel_galv',(x,y,zl+.03),(1.6,.24,.06)); pbox(k,'emis_int',(x,y,zl-.01),(1.5,.16,.03)); p = k.R@np.array((x,y,zl-.1))+k.T; q = k.R@np.array((x,y,0))+k.T; (INT_ := k.int_).append((tuple(p),tuple(q),w))
    if sign: z = sz or H-.55; pbox(k,'letrero',(w/2,-.1,z),(sw+.24,.14,sw*RR[sign][4]+.2)); rot(k,sign,(w/2,-.18,z),sw,m='rotulo_luz')
    dr = next(o for o in frente_ if o[4] in 'pn'); c = (dr[0]+dr[1])/2
    if name not in ('villa','concesionario'): z = dr[3]+.62; k.sweep('steel_black',smooth([(c,0,z),(c,-.35,z+.16),(c,-.62,z)],4),.02,6); k.lathe('steel_black',[(.2,-.06),(.07,.06),(0,.08)],14,(c,-.62,z)); k.lathe('emis_warm',[(0,-.09),(.07,-.06),(0,0)],10,(c,-.62,z)); p = k.R@np.array((c,-.66,z-.2))+k.T; k.lamps_.append(tuple(float(q) for q in p))
    apunta(k,name,w,d,h,dr); return (dr[0]+dr[1])/2
def sueltos(k, mark, LAMPS, INT, farola):
    k.int_ = INT; k.lamps_ = LAMPS; g = lambda a,b,c=.12,d=2.9: (a,b,c,d,'g')
    def pon(name, x, y, rz, *a, z=0., **q):
        with k.at(x,y,z,rz): c = casco(k,name,*a,**q); mark(k,'puerta_'+name,c,-1.4,.0,0); mark(k,'dentro_'+name,c,1.5,.02,0)
    # exposición de Autos Bruno: cristal a la explanada y a la calle
    pon('concesionario',41.0,-20.7,0,20.0,9.0,5.3,4.5,'aplacado',('cal_blanco','floor_pulido','cal_gris'),[g(.5,7.6,.12,3.8),g(7.9,14.9,.12,3.8),(15.6,17.8,0,2.7,'p')],izq=[g(.9,8.1,.12,3.8)],der=[g(5.6,8.2,1.2,2.6)],sign='autos',sw=7.0,sz=4.72,marco='steel_alu',zmat='steel_dark'); farola(k,38.9,-24,-PI/2)
    # polígono: dos garajes, un almacén y el frigorífico
    pon('garaje',-33.0,-24.0,0,12.2,7.4,4.3,3.7,'set_brick',('cal_gris','cemento','cladding'),[(.6,5.6,0,3.1,'n'),(6.5,11.6,0,3.1,'n')],detras=[g(2,4.4,2.2,3.0),g(7.8,10.2,2.2,3.0)])
    pon('cochera',-20.8,-32.0,PI,12.2,7.4,4.3,3.7,'cal_gris',('cal_blanco','floor_pulido','cal_gris'),[(.6,5.6,0,3.1,'n'),(6.5,11.6,0,3.1,'n')],detras=[g(2,4.4,2.2,3.0),g(7.8,10.2,2.2,3.0)])
    pon('almacen',-8.5,-19.5,PI/2,10.5,9.0,5.4,4.6,'set_brick',('cal_gris','cemento','cladding'),[(1.0,4.4,0,3.1,'n'),g(6.0,9.4,1.3,2.9)],sign='trasteros',sw=4.2)
    pon('delta',13.5,-8.5,-PI/2,10.0,9.0,5.0,4.0,'cladding',('panel_int','cemento','cal_gris'),[g(.9,3.4,2.5,3.5),(4.2,5.9,0,2.6,'p'),g(6.7,9.2,2.5,3.5)],sign='frio',sw=4.4)
    # muelle: el astillero viejo y la nave del este
    pon('lucena',-47.0,-73.0,0,9.0,7.6,4.5,3.8,'wood_plank',('wood_plank','wood_floor','wood_plank'),[(1.0,3.6,0,2.8,'n'),g(4.8,7.8,1.1,2.5)],izq=[g(2.4,5.0,1.2,2.5)],sign='astillero',sw=4.6,marco='wood_dark')
    pon('laboratorio',56.5,-73.0,0,11.0,8.0,5.0,4.2,'cladding',('panel_int','floor_pulido','cal_gris'),[(1.0,3.0,0,2.6,'p'),g(4.2,7.0,1.2,2.8),g(7.4,10.2,1.2,2.8)])
    # Las Afueras: el vivero de Olmeda y los invernaderos en venta
    pon('olmeda',-189.0,3.2,PI,12.0,9.0,2.9,2.9,'set_brick',('cal_blanco','albero','cal_blanco'),[g(.4,4.7,.7,2.8),(5.1,6.9,0,2.5,'p'),g(7.3,11.6,.7,2.8)],izq=[g(.5,8.5,.7,2.8)],der=[g(.5,8.5,.7,2.8)],detras=[g(.5,5.8,.7,2.8),g(6.2,11.5,.7,2.8)],techo='cristal',z=.07,marco='cal_blanco',sign=None)
    with k.at(-189.0,3.2,0,PI): [k.cyl('cal_blanco',(9.0+s*1.5,-1.0,0),(9.0+s*1.5,-1.0,2.0),.05,8) for s in (-1,1)]; pbox(k,'letrero',(9.0,-1.0,1.75),(3.2,.08,.6)); rot(k,'invern',(9.0,-1.045,1.75),3.0,m='rotulo_luz'); k.col((9.0,-1.0,1.0),(3.1,.14,2.0))
    pon('invernadero',-201.0,16.8,0,13.0,10.0,3.1,3.1,'aplacado',('cal_blanco','cemento','cal_blanco'),[g(.4,5.1,.7,3.0),(5.6,7.6,0,2.6,'p'),g(8.1,12.6,.7,3.0)],izq=[g(.5,9.5,.7,3.0)],der=[g(.5,9.5,.7,3.0)],detras=[g(.5,6.2,.7,3.0),g(6.8,12.5,.7,3.0)],techo='cristal',z=.07,marco='steel_dark')
    villa(k,mark,pon,farola)
def villa(k, mark, pon, farola):
    """La casa grande: una planta de cristal y piedra, otra encima, piscina y muro alto."""
    with k.at(-158.8,-55.0,0,PI/2):
        W, D = 16.0, 25.0; k.grp = 'lm'; k.sheet('cesped',(0,.3,.1),(W,0,0),(0,D-.3,0),uv=(0,0,W,D)); k.grp = 'vc'
        for a, b in ((0,1.0),(5.0,7.6),(9.8,W)): pbox(k,'aplacado',((a+b)/2,.14,1.1),(b-a,.26,2.2)); pbox(k,'steel_dark',((a+b)/2,.14,2.22),(b-a+.06,.34,.06)); k.col(((a+b)/2,.14,1.2),(b-a,.3,2.4))
        [(pbox(k,'aplacado',(x,D/2,1.0),(.2,D-.1,2.0)),k.col((x,D/2,1),(.28,D,2.2))) for x in (.1,W-.1)]; pbox(k,'aplacado',(W/2,D-.1,1.0),(W,.2,2.0)); k.col((W/2,D-.1,1),(W,.28,2.2)); k.box('steel_black',(7.45,-.02,1.25),(.24,.1,.4),b=.02); k.box('emis_warm',(7.45,-.08,1.35),(.1,.02,.03))
        k.sheet('baldosa',(1.1,0,.125),(3.8,0,0),(0,8.2,0),grp='vc'); [k.box('concrete',(8.7,.9+i*.98,.13),(1.9,.8,.06),b=.02) for i in range(8)]; k.sheet('concrete',(10.4,2.4,.13),(5.2,0,0),(0,4.8,0),grp='vc'); k.sheet('agua',(10.9,2.9,.15),(4.2,0,0),(0,3.8,0),grp='vc'); [pbox(k,'cal_blanco',c,s) for c,s in (((13,2.82,.17),(4.5,.18,.1)),((13,6.78,.17),(4.5,.18,.1)),((10.82,4.8,.17),(.18,4.1,.1)),((15.18,4.8,.17),(.18,4.1,.1)))]; k.col((13,4.8,.4),(4.4,4.0,.9))
        r = __import__('random').Random(12); [mata(k,(.8,10+i*1.5,.5),.5,12,r,'follaje') for i in range(8)]; farola(k,6.2,1.2,0); mark(k,'villa_coche',3.0,4.4,.13,PI)
        R_, T = k.R.copy(), k.T.copy(); p = T+R_@np.array((1.5,8.2,0)); rz = PI/2
    pon('villa',float(p[0]),float(p[1]),rz,13.0,11.0,4.0,3.4,'aplacado',('cal_blanco','wood_floor','cal_blanco'),[(.5,5.7,.1,3.0,'g'),(6.4,8.0,0,2.6,'p'),(8.7,12.5,.1,3.0,'g')],detras=[(.8,5.8,.1,2.9,'g'),(7.2,12.2,.1,2.9,'g')],izq=[(2.0,5.0,1.0,2.6,'g')],marco='steel_dark',z=.12)
    with k.at(float(p[0]),float(p[1]),.12,rz):
        k.box('cal_blanco',(6.5,-.9,3.72),(13.6,2.4,.2),b=.02); [k.box('steel_dark',(x,-1.9,1.86),(.1,.1,3.6),b=.01) for x in (.3,12.7)]; [pbox(k,'emis_int',(x,-.9,3.61),(.7,.1,.02)) for x in (2.5,7.2,10.8)]
        w, d = 8.4, 8.0
        with k.at(3.6,1.4,4.1,0):
            op = [(.6,4.6,.5,2.7,'t'),(5.2,7.8,.5,2.7,'t')]; k.grp = 'lm'; cortes(k,w,3.3,'cal_blanco',op,.02); [k.sheet('cal_blanco',o,u,(0,0,3.3),2,1) for o,u in (((w,0,0),(0,d,0)),((w,d,0),(-w,0,0)),((0,d,0),(0,-d,0)))]; k.sheet('roof',(0,0,3.3),(w,0,0),(0,d,0)); k.grp = 'vc'; [(jambas(k,a,b,c,e,.2),glass(k,'ventana',(a,.2,c),(b-a,0,0),(0,0,e-c)),carpinteria(k,a,b,c,e,.17,'steel_dark',3)) for a,b,c,e,_ in op]; pbox(k,'steel_dark',(w/2,d/2,3.4),(w+.5,d+.5,.16)); [k.box('car_pantalla',(1.4+i*1.2,d*.55,3.9),(1.05,1.7,.05),R=rotx(.5),b=.004) for i in range(5)]
