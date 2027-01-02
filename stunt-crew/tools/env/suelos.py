"""Hormigón, yeso de pared y asfalto con cosas que enfocar: árido, poros, grietas finas, pasadas de llana y manchas. Todo se repite sin costura.
uso: suelos.py <carpeta de texturas>. Deja <nombre>_d.jpg (claro y oscuro) y <nombre>_nr.jpg (relieve en rg, aspereza en b)."""
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1]
def noise(n, beta, lo=1, seed=0):
    r = np.random.default_rng(seed); f = np.hypot(np.fft.fftfreq(n)[:,None]*n, np.fft.fftfreq(n)[None]*n); f[0,0] = 1
    a = np.where(f < lo, 0, f**(-beta/2)); x = np.real(np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*a)); x -= x.mean(); x /= x.std()*3; return np.clip(x*.5+.5, 0, 1)
class Capa:
    """Un lienzo gris que se cose por los bordes: todo se dibuja también al otro lado."""
    def __init__(s, n, v=0): s.n, s.im = n, Image.new('L',(n,n),v); s.d = ImageDraw.Draw(s.im)
    def por(s, x0, y0, x1, y1, f):
        for dx in (0,s.n,-s.n):
            for dy in (0,s.n,-s.n):
                if x1+dx > 0 and x0+dx < s.n and y1+dy > 0 and y0+dy < s.n: f(dx,dy)
    def poli(s, P, c): X, Y = [p[0] for p in P], [p[1] for p in P]; s.por(min(X),min(Y),max(X),max(Y),lambda a,b: s.d.polygon([(x+a,y+b) for x,y in P],fill=c))
    def linea(s, P, c, w=1): X, Y = [p[0] for p in P], [p[1] for p in P]; s.por(min(X)-w,min(Y)-w,max(X)+w,max(Y)+w,lambda a,b: s.d.line([(x+a,y+b) for x,y in P],fill=c,width=w,joint='curve'))
    def suave(s, r):
        n, k = s.n, int(r*4)+2; a = np.asarray(s.im); g = Image.fromarray(np.pad(a,k,mode='wrap')).filter(ImageFilter.GaussianBlur(r)); return np.asarray(g,float)[k:k+n,k:k+n]/255
def canto(R, x, y, r, lados=7): a0 = R.random()*6.28; e = R.uniform(.6,1); return [(x+math.cos(a0+i*6.283/lados)*r*R.uniform(.75,1.15), y+math.sin(a0+i*6.283/lados)*r*e*R.uniform(.75,1.15)) for i in range(lados)]
def grieta(R, c, x, y, a, l, v, w=1, hijos=.25):
    P = [(x,y)]
    while l > 0:
        q = R.uniform(7,22); a += R.gauss(0,.33); x += math.cos(a)*q; y += math.sin(a)*q; P.append((x,y)); l -= q
        if R.random() < hijos*.12: grieta(R,c,x,y,a+R.choice((-1,1))*R.uniform(.5,1.1),l*.5,int(v*.8),1,0)
    c.linea(P,v,w)
def normal(h, s): dx = (np.roll(h,-1,1)-np.roll(h,1,1))*s; dy = (np.roll(h,-1,0)-np.roll(h,1,0))*s; z = 1/np.sqrt(dx*dx+dy*dy+1); return np.stack([-dx*z*.5+.5, dy*z*.5+.5],-1)
def guarda(a, n, q=88): Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')).save(f'{OUT}/{n}.jpg',quality=q,subsampling=0,optimize=True)
def sale(name, tono, h, fuerza, asp): guarda(tono/tono.mean()*.5,name+'_d'); guarda(np.dstack([normal(h,fuerza),asp]),name+'_nr',87)

def hormigon(n=2048):
    R = random.Random(4); big, mid, fin = noise(n,3.0,1,1), noise(n,2.2,5,2), noise(n,.4,150,3)
    llana = Capa(n,128)                                          # pasadas de llana: arcos anchos que apenas cambian el tono
    for _ in range(420):
        x, y, r, a, w = R.random()*n, R.random()*n, R.uniform(160,520), R.random()*6.28, R.uniform(.5,1.3); llana.linea([(x+math.cos(a+w*i/14)*r,y+math.sin(a+w*i/14)*r) for i in range(15)],R.choice((104,112,118,138,146,152)),R.randint(8,46))
    llana = llana.suave(5)-.5; filo = Capa(n)
    for _ in range(230): x, y, r, a = R.random()*n, R.random()*n, R.uniform(140,480), R.random()*6.28; filo.linea([(x+math.cos(a+.05*i)*r,y+math.sin(a+.05*i)*r) for i in range(R.randint(5,18))],R.randint(60,190),1)
    filo = filo.suave(.7); arido, alto = Capa(n,128), Capa(n)    # piedrecillas a la vista donde la superficie está gastada
    gasto = np.clip((noise(n,2.4,2,8)-.47)*5,0,1)
    for _ in range(21000):
        x, y = R.random()*n, R.random()*n
        if R.random() > .10+gasto[int(y),int(x)]: continue
        P = canto(R,x,y,R.choice((1.4,1.8,2.4,3.2,4.4,6.0))); arido.poli(P,int(128+R.gauss(0,34))); alto.poli(P,R.randint(120,210))
    arido = arido.suave(.55)-.5; alto = alto.suave(.7); poro = Capa(n)
    for _ in range(5200): x, y, r = R.random()*n, R.random()*n, min(5,R.expovariate(1.5)+.7); poro.poli(canto(R,x,y,r,8),R.randint(130,255))
    poro = poro.suave(.6); gr = Capa(n)
    for _ in range(9): grieta(R,gr,R.random()*n,R.random()*n,R.random()*6.28,R.uniform(500,1500),235,2)
    for _ in range(34): grieta(R,gr,R.random()*n,R.random()*n,R.random()*6.28,R.uniform(90,420),150,1,0)
    gr = gr.suave(.65); man = Capa(n)
    for _ in range(26): x, y = R.random()*n, R.random()*n; [man.poli(canto(R,x+R.gauss(0,40),y+R.gauss(0,40),R.uniform(4,60),11),R.randint(50,140)) for _ in range(R.randint(2,9))]
    man = man.suave(6)
    tono = .60+.16*(big-.5)+.15*(mid-.5)+.34*llana+.07*filo+.42*arido+.07*(fin-.5)-.30*poro-.34*gr-.13*man
    sale('concrete',tono,.20*mid+.10*llana+.10*alto*gasto+.05*fin+.05*filo-.34*poro-.42*gr,4.6,np.clip(.46+.28*(big-.5)+.26*(mid-.5)-.4*llana+.16*gasto+.3*poro+.3*gr-.34*man+.12*(fin-.5),.1,.96))
def yeso(n=1024):
    R = random.Random(11); big, mid, fin = noise(n,3,1,31), noise(n,2.1,5,32), noise(n,.5,90,33); pas, rel = Capa(n,128), Capa(n,128)   # paletadas cortas y cruzadas, con su reborde
    for _ in range(620):
        x, y, a, l, w = R.random()*n, R.random()*n, R.gauss(.5,.9), R.uniform(50,190), R.uniform(12,44); u, v = math.cos(a), math.sin(a); P = [(x-v*w,y+u*w),(x+u*l-v*w*.7,y+v*l+u*w*.7),(x+u*l*1.05,y+v*l*1.05),(x+u*l+v*w*.7,y+v*l-u*w*.7),(x+v*w,y-u*w)]; pas.poli(P,int(128+R.gauss(0,11))); rel.poli(P,int(128+R.gauss(0,30)))
    pas, rel = pas.suave(1.6)-.5, rel.suave(1.5)-.5; gr = Capa(n); [grieta(R,gr,R.random()*n,R.random()*n,R.random()*6.28,R.uniform(60,420),R.randint(120,220),1,.6) for _ in range(15)]; gr = gr.suave(.6)
    des = Capa(n)                                                # desconchones pequeños con el borde vivo
    for _ in range(40): x, y = R.random()*n, R.random()*n; [des.poli(canto(R,x+R.gauss(0,5),y+R.gauss(0,5),R.uniform(1.5,8),9),255) for _ in range(R.randint(1,4))]
    des = des.suave(.5); poro = Capa(n); [poro.poli(canto(R,R.random()*n,R.random()*n,R.uniform(.7,1.8),6),R.randint(90,210)) for _ in range(1500)]; poro = poro.suave(.5)
    tono = .62+.13*(big-.5)+.12*(mid-.5)+.5*pas+.06*(fin-.5)-.3*gr-.2*des-.16*poro
    sale('yeso',tono,.16*mid+.30*rel+.05*fin-.36*gr-.30*des-.2*poro,4.2,np.clip(.72+.2*(mid-.5)-.5*pas+.1*(fin-.5)+.2*des,.2,1))
def asfalto(n=1024):
    R = random.Random(7); m = 84; big, mid, fin = noise(n,2.6,1,41), noise(n,1.8,8,42), noise(n,.3,160,43); pie, alt = Capa(n,52), Capa(n,20); q = n/m; L = [(i,j) for i in range(m) for j in range(m)]; R.shuffle(L)   # árido apretado en betún
    for i,j in L:
        if R.random() < .12: continue
        P = canto(R,(i+R.uniform(.1,.9))*q,(j+R.uniform(.1,.9))*q,q*R.uniform(.26,.66),7); pie.poli(P,int(max(40,min(235,118+R.gauss(0,27)+(58 if R.random() < .06 else 0))))); alt.poli(P,R.randint(120,225))
    pie, alt = pie.suave(.7), alt.suave(1.2)
    sale('asphalt',.35+.42*pie+.16*(big-.5)+.16*(mid-.5)+.10*(fin-.5),.42*alt+.10*mid+.06*fin,2.6,np.clip(.74-.18*alt+.22*(mid-.5)+.14*(fin-.5),.1,1))
hormigon(); yeso(); asfalto()
