"""Builds every texture: tileable surface sets, the decal atlas and the painted floor mask."""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageFile
ImageFile.MAXBLOCK = 2**26
from atlas import PX
SRC, FONT, OUT = sys.argv[1], sys.argv[2], sys.argv[3]; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(5)
AC = D = SRC+'/dl/aframe-enviropacks/package/asset/'
F = lambda n, s: ImageFont.truetype(f'{FONT}/archivo-{n}.ttf', s)
def load(p, n=1024, rot=False, mode='RGB'):
    im = Image.open(p).convert(mode).resize((n,n), Image.LANCZOS); im = im.rotate(90) if rot else im; return np.asarray(im, float)/255
def noise(n, beta, lo=1, seed=0):
    """Tileable 1/f^beta noise, normalised to 0..1."""
    r = np.random.default_rng(seed); f = np.hypot(np.fft.fftfreq(n)[:,None]*n, np.fft.fftfreq(n)[None]*n); f[0,0] = 1
    a = np.where(f < lo, 0, f**(-beta/2)); x = np.real(np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*a)); x -= x.mean(); x /= x.std()*3; return np.clip(x*.5+.5, 0, 1)
def normal(h, s):
    dx = (np.roll(h,-1,1)-np.roll(h,1,1))*s; dy = (np.roll(h,-1,0)-np.roll(h,1,0))*s; z = 1/np.sqrt(dx*dx+dy*dy+1); return np.stack([-dx*z*.5+.5, dy*z*.5+.5],-1)
def rotn(n): return np.stack([1-n[...,1], n[...,0]],-1)     # tangent-space normals after a 90 deg image rotation
def save(a, name, q=88): Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')).save(f'{OUT}/{name}.jpg', quality=q, subsampling=0, optimize=True)
def nr(n, r, name): save(np.dstack([n[...,0], n[...,1], r]), name+'_nr', 86)
def detail(a, name, gain=1.0): g = a.mean(-1) if a.ndim == 3 else a; g = g/g.mean()*.5; save((g-.5)*gain+.5, name+'_d', 86)

def surfaces():
    # polished studio slab
    n = 2048; big, mid, fine = noise(n,2.6,1,1), noise(n,1.7,6,2), noise(n,.5,60,3)
    sc = Image.new('L',(n,n),0); d = ImageDraw.Draw(sc); R = random.Random(4)
    for i in range(260):
        x, y, a, l = R.random()*n, R.random()*n, R.random()*6.28, R.uniform(30,420); d.line([(x,y),(x+math.cos(a)*l*.5,y+math.sin(a)*l*.5+R.uniform(-8,8)),(x+math.cos(a)*l,y+math.sin(a)*l)], fill=R.randint(40,150), width=1)
    scr = np.asarray(sc.filter(ImageFilter.GaussianBlur(.6)), float)/255
    pit = np.clip((noise(n,.2,120,9)-.80)*9,0,1)
    detail(.62+.22*(big-.5)+.34*(mid-.5)+.12*(fine-.5)+.05*scr-.22*pit,'concrete')
    nr(normal(.5*mid+.12*fine-.10*scr-.35*pit,5.0), np.clip(.40+.34*(big-.5)+.42*(mid-.5)+.2*scr+.25*pit,.12,.95),'concrete')
    n = 1024; a, b, c = noise(n,.35,90,11), noise(n,1.6,3,12), noise(n,.9,20,13); detail(.5+.55*(a-.5)+.3*(b-.5),'asphalt'); nr(normal(a*.8+c*.7,5), np.clip(.72+.3*(a-.5)-.25*(b-.5),0,1),'asphalt')
    # cardboard: fluting + fibres
    y = np.arange(n)[:,None]; fl = .5+.5*np.cos(y*2*math.pi*128/n); fb = noise(n,.6,40,21); bl = noise(n,2.2,2,22); detail(np.broadcast_to(.6+.035*(fl-.5),(n,n))+.10*(fb-.5)+.14*(bl-.5),'card'); nr(normal(.22*np.broadcast_to(fl,(n,n))+.2*fb+.6*bl,2.2), np.clip(.82+.15*(fb-.5),0,1),'card')
    def ph(name, out, color=False, rot=False, gain=1.0, nk=1.0, n=1024):
        c = load(f'{SRC}/tex_src/{name}_0.png',n,rot); nn = load(f'{SRC}/tex_src/{name}_1.png',n,rot)[...,:2]; nn = rotn(nn) if rot else nn; nn = (nn-.5)*nk+.5; r = load(f'{SRC}/tex_src/{name}_2.png',n,rot)[...,1]
        save(c,out+'_c',88) if color else detail(c,out,gain); nr(nn,r,out)
    ph('wall.brick-white','brick',True); ph('wall.brick-red','brickset',True); ph('fabric.linen','linen',gain=1.4,nk=1.6,n=512); ph('wall.plaster-white','plaster',gain=.9)
    def ac(c, nn, r, out, rot=False, gain=1.0, nk=1.0): N = load(AC+nn,1024,rot)[...,:2]; N = rotn(N) if rot else N; detail(load(AC+c,1024,rot),out,gain); nr((N-.5)*nk+.5,load(AC+r,1024,rot,'L'),out)
    ac('Metal035_2K-JPG/Metal035_2K_Color.jpg','Metal035_2K-JPG/Metal035_2K_Normal.jpg','Metal035_2K-JPG/Metal035_2K_Roughness.jpg','paint',gain=1.2,nk=1.6)
    ac('Metal009_2K-JPG/Metal009_2K_Color.jpg','Metal009_2K-JPG/Metal009_2K_Normal.jpg','Metal009_2K-JPG/Metal009_2K_Roughness.jpg','brushed',True)
    ac('Wood027_2K-JPG/Wood027_2K_Color.jpg','Wood027_2K-JPG/Wood027_2K_Normal.jpg','Wood027_2K-JPG/Wood027_2K_Roughness.jpg','grain',True,.8,1.3)

INK, PAPER, ACC, YEL = (18,18,19), (232,228,219), (226,68,28), (226,176,60)
def decals():
    A = Image.new('RGBA',(2048,2048),(0,0,0,0)); d = ImageDraw.Draw(A)
    def rect(n, fill): x,y,w,h = PX[n]; d.rectangle((x,y,x+w-1,y+h-1),fill=fill); return x,y,w,h
    def text(x, y, s, f, fill, a='lm', sp=0, mw=0):
        while mw and f.getlength(s) > mw: f = f.font_variant(size=f.size-2)
        if sp:
            for ch in s: d.text((x,y),ch,font=f,fill=fill,anchor=a); x += f.getlength(ch)+sp
        else: d.text((x,y),s,font=f,fill=fill,anchor=a)
    for n, t, s in (('stage1','MAIN STAGE',146),('vehicles','VEHICLES',150),('stunts','STUNT ZONE',146),('props','PROPS',160)): x,y,w,h = PX[n]; text(x+w/2,y+h/2,t,F('exp',s),(*PAPER,225),'mm',mw=w-40)
    x,y,w,h = PX['control']; text(x+w/2,y+h/2,'CONTROL ROOM',F('exp',104),(*PAPER,235),'mm',mw=w-40)
    x,y,w,h = PX['hotel']; text(x+w/2,y+h/2,'HOTEL MERIDIAN',F('cond',150),(*YEL,255),'mm',mw=w-40)
    x,y,w,h = rect('exit',(24,96,64,255)); text(x+30,y+h/2+4,'EXIT',F('exp',120),PAPER); d.polygon([(x+420,y+50),(x+490,y+95),(x+420,y+140)],fill=PAPER)
    x,y,w,h = PX['warn_volt']; d.polygon([(x+w/2,y+8),(x+w-6,y+h-14),(x+6,y+h-14)],fill=(*YEL,255),outline=INK); d.polygon([(x+w/2,y+26),(x+w-24,y+h-26),(x+24,y+h-26)],fill=YEL,outline=INK,width=6); d.polygon([(x+104,y+62),(x+76,y+116),(x+98,y+116),(x+86,y+154),(x+118,y+100),(x+96,y+100)],fill=INK)
    x,y,w,h = PX['height']; text(x+w/2,y+h/2,'4.2 M',F('exp',76),INK,'mm'); x,y,w,h = PX['bay2']; text(x+w/2,y+h/2,'BAY 02',F('exp',72),PAPER,'mm')
    x,y,w,h = PX['chevrons']; T = Image.new('RGBA',(w,h),(*PAPER,255)); t = ImageDraw.Draw(T)
    for i in range(-2,14): t.polygon([(i*110,0),(i*110+55,0),(i*110+55+h*.6,h),(i*110+h*.6,h)],fill=ACC)
    A.paste(T,(x,y))
    for n, t in (('director','DIRECTOR'),('crew','STUNT CREW')): x,y,w,h = PX[n]; text(x+w/2,y+h/2,t,F('exp',72),(*PAPER,245),'mm',mw=w-40)
    def box(n, l1, l2):
        x,y,w,h = PX[n]; d.rounded_rectangle((x+8,y+8,x+w-9,y+h-9),14,outline=(58,40,24,235),width=6); text(x+w/2,y+92,l1,F('exp',44),(58,40,24,235),'mm',mw=w-40); text(x+w/2,y+160,l2,F('reg',30),(58,40,24,235),'mm',mw=w-40)
    box('box_fragile','FRAGILE','HANDLE WITH CARE'); box('box_props','PROPS','STAGE 01 / SC 24'); x,y,w,h = PX['box_up']
    for cx in (100,220): d.polygon([(x+cx,y+40),(x+cx+48,y+104),(x+cx+20,y+104),(x+cx+20,y+186),(x+cx-20,y+186),(x+cx-20,y+104),(x+cx-48,y+104)],fill=(58,40,24,235))
    d.rectangle((x+40,y+202,x+w-40,y+212),fill=(58,40,24,235))
    # monitors: framed shot, scopes, timeline
    x,y,w,h = rect('screen_a',(9,11,14,255)); g = np.linspace(0,1,h)[:,None]; bg = np.dstack([np.broadcast_to(28+60*g+q,(h,w)) for q in (26,6,0)]).astype('u1'); A.paste(Image.fromarray(bg),(x,y))
    d.rectangle((x,y,x+w,y+40),fill=(6,7,9)); d.rectangle((x,y+h-40,x+w,y+h),fill=(6,7,9)); d.rectangle((x+60,y+90,x+250,y+300),fill=(52,30,22)); d.rectangle((x+110,y+190,x+165,y+300),fill=(14,26,26)); d.rectangle((x+185,y+120,x+230,y+170),fill=(236,190,120)); d.polygon([(x+250,y+90),(x+620,y+140),(x+620,y+300),(x+250,y+300)],fill=(34,24,22)); d.polygon([(x,y+300),(x+w,y+300),(x+w,y+340),(x,y+340)],fill=(20,20,22)); d.ellipse((x+385,y+148,x+409,y+176),fill=(12,12,13)); d.polygon([(x+378,y+180),(x+418,y+180),(x+412,y+240),(x+424,y+310),(x+408,y+310),(x+398,y+252),(x+386,y+310),(x+370,y+310),(x+384,y+240)],fill=(12,12,13))
    for q in (1/3,2/3): d.line((x+w*q,y+40,x+w*q,y+h-40),fill=(120,120,120)); d.line((x,y+40+(h-80)*q,x+w,y+40+(h-80)*q),fill=(120,120,120))
    d.ellipse((x+18,y+12,x+34,y+28),fill=ACC); text(x+44,y+21,'REC',F('exp',18),PAPER); text(x+w-16,y+21,'01:24:07:12',F('reg',18),PAPER,'rm'); text(x+16,y+h-20,'A CAM   35 MM   T2.0   24 FPS',F('reg',17),(170,170,170))
    x,y,w,h = rect('screen_b',(10,12,14,255)); rs = np.random.default_rng(2)
    for c, col in enumerate(((190,70,50),(80,150,90),(70,110,180))):
        for i in range(0,300,3): v = int(60+50*math.sin(i*.03+c)+rs.integers(0,26)); d.line((x+20+i,y+350,x+20+i,y+350-v),fill=col)
    d.ellipse((x+350,y+40,x+610,y+300),outline=(70,74,78),width=2); [d.point((x+480+rs.normal()*38+20,y+170+rs.normal()*26-14),fill=(150,170,150)) for _ in range(1600)]
    for i in range(5): d.line((x+20,y+60+i*36,x+320,y+60+i*36),fill=(34,38,42)); 
    text(x+20,y+30,'WAVEFORM',F('exp',15),(140,140,140)); text(x+350,y+22,'VECTOR',F('exp',15),(140,140,140))
    x,y,w,h = rect('screen_c',(13,14,16,255)); cols = ((92,98,106),(66,72,80),ACC,(120,112,96))
    for r in range(6):
        q = x+20
        while q < x+w-60: L = int(rs.integers(26,150)); d.rectangle((q,y+150+r*34,min(q+L,x+w-20),y+178+r*34),fill=cols[int(rs.choice([0,1,1,0,3,2],p=[.25,.25,.2,.12,.12,.06]))]); q += L+4
    for i in range(3): d.rectangle((x+20+i*204,y+20,x+212+i*204,y+130),fill=(30+i*8,28,28)); 
    d.line((x+330,y+140,x+330,y+h-14),fill=PAPER,width=2)
    def page(n, title, lines, fill=(232,229,222,255)):
        x,y,w,h = rect(n,fill); text(x+24,y+44,title,F('exp',30),INK); d.line((x+24,y+72,x+w-24,y+72),fill=INK,width=3); [d.rectangle((x+24,y+96+i*26,x+24+int((w-48)*random.Random(i+len(n)).uniform(.35,1)),y+103+i*26),fill=(120,118,114)) for i in range(lines)]
    page('call_sheet','CALL SHEET',14)
    x,y,w,h = rect('poster_a',(*ACC,255)); text(x+28,y+70,'THE BIG',F('exp',74),PAPER,mw=w-56); text(x+28,y+140,'ESCAPE',F('exp',74),PAPER,mw=w-56); d.polygon([(x,y+h),(x+w,y+300),(x+w,y+h)],fill=INK); d.ellipse((x+250,y+200,x+330,y+280),fill=PAPER); text(x+28,y+h-36,'IN PRODUCTION',F('cond',34),PAPER)
    x,y,w,h = rect('poster_b',(26,28,30,255)); [d.line((x+12+i*33,y+h-120,x+w*.3+i*15,y+180),fill=(60+i*8,58+i*6,54+i*4),width=9) for i in range(12)]; text(x+w/2,y+80,'NIGHT',F('exp',92),PAPER,'mm',mw=w-40); text(x+w/2,y+h-60,'FALL',F('exp',92),ACC,'mm')
    x,y,w,h = rect('storyboard',(232,229,222,255)); 
    for i in range(6): a,b = x+20+(i%2)*166,y+24+(i//2)*156; d.rectangle((a,b,a+150,b+100),outline=INK,width=3); d.line((a,b+70,a+150,b+60+i*4),fill=(110,110,108),width=3); d.ellipse((a+30+i*12,b+30,a+44+i*12,b+44),fill=(80,80,78)); d.line((a,b+118,a+120,b+118),fill=(150,148,142),width=4)
    # bleed colour under transparent pixels, then scuff the painted ones
    a = np.asarray(A).copy(); nz = noise(2048,1.2,8,31); al = a[...,3]/255.; lettering = np.zeros((2048,2048),bool); 
    for n in ('stage1','vehicles','stunts','props','control','director','crew','height','bay2','box_fragile','box_props','box_up','hotel'): x,y,w,h = PX[n]; lettering[y:y+h,x:x+w] = True; m = a[y:y+h,x:x+w,3] < 8; a[y:y+h,x:x+w,:3][m] = np.median(a[y:y+h,x:x+w,:3][~m],0)
    al = np.where(lettering, al*np.clip((nz-.24)*7,0,1), al); a[...,3] = (al*255).astype('u1'); Image.fromarray(a).save(f'{OUT}/decals.webp', quality=88, method=6, exact=True)

def floor():
    """R = accent paint, G = white paint, B = grime / rubber. 52 x 34 m."""
    s = 78; W, H = 52*s, 34*s; ss = 1; L = [Image.new('L',(W,H),0) for _ in range(3)]; dr = [ImageDraw.Draw(l) for l in L]; P = lambda x,y: ((x+26)*s,(17-y)*s)
    def line(c, pts, w, v=255): dr[c].line([P(*p) for p in pts], fill=v, width=max(1,int(w*s)), joint='curve')
    def rect(c, x0,y0,x1,y1, w=.1): line(c,[(x0,y0),(x1,y0),(x1,y1),(x0,y1),(x0,y0)],w); 
    def hatch(c, x0,y0,x1,y1, sp=.42, w=.17):
        M = Image.new('L',(W,H),0); m = ImageDraw.Draw(M); q = x0-(y1-y0)
        while q < x1: m.line([P(q,y0),P(q+(y1-y0),y1)],fill=255,width=int(w*s)); q += sp
        a,b = P(x0,y1); e,f = P(x1,y0); L[c].paste(255,(int(a),int(b)),M.crop((int(a),int(b),int(e),int(f))))
    def word(c, x, y, t, h, rot=0, f='exp'):
        ft = F(f,int(h*s*1.38)); w = int(ft.getlength(t))+20; M = Image.new('L',(w,int(h*s*1.7)),0); ImageDraw.Draw(M).text((w/2,M.height/2),t,font=ft,fill=255,anchor='mm'); M = M.rotate(rot,expand=True); a,b = P(x,y); L[c].paste(255,(int(a-M.width/2),int(b-M.height/2)),M)
    for y in (-3.6,-5.2): line(1,[(-25,y),(10.4,y)],.1)
    line(1,[(-7.6,-3.6),(-7.6,16)],.1); line(1,[(-9.2,-3.6),(-9.2,9.4)],.1); line(1,[(10.4,-3.6),(10.4,2.2),(16.4,2.2)],.1); line(1,[(12.0,-5.2),(12.0,.6),(16.4,.6)],.1); line(1,[(10.4,-5.2),(12,-5.2)],.1)
    for x in np.arange(-24,10,1.6): line(1,[(x,-4.4),(x+.55,-4.4)],.07)
    rect(0,-3.1,2.55,11.1,12.9,.1); hatch(0,-3.1,2.55,11.1,3.15); word(1,4,1.98,'STAGE 01',.46)
    rect(0,-23,-16.8,-17,-13.6,.1); hatch(0,-23,-16.8,-17,-15.9,.6,.24); word(1,-20,-14.7,'KEEP CLEAR',.42)
    rect(1,-23.2,-12.2,-16.8,-5.8,.1); word(1,-20,-6.4,'02',.7); rect(1,-15.6,-15.4,-10.6,-7.8,.1); word(1,-11.3,-8.4,'03',.6)
    line(0,[(2,-14.2),(22,-14.2)],.1); line(0,[(2,-10.6),(16.6,-10.6)],.1); hatch(0,10.4,-14.2,12.2,-10.6,.6,.24); word(1,3.3,-12.4,'GO',.8,90); rect(0,16.2,-10.0,19.8,-6.4,.1); word(1,14.9,-8.2,'LANDING',.42,90)
    for x,y in ((1.4,9.2),(5.2,8.4),(8.2,9.6),(4.2,6.2)): line(1,[(x-.16,y),(x+.16,y)],.05); line(1,[(x,y),(x,y-.22)],.05)
    # rubber: run-up lane, doughnuts, forklift scuffs, oil
    G = Image.new('L',(W,H),0); g = ImageDraw.Draw(G); R = random.Random(8)
    def skid(pts, w, v): g.line([P(*p) for p in pts], fill=v, width=int(w*s), joint='curve')
    for o in (-.72,.72):
        for k in range(3): skid([(-19+i*1.1+0,-12.4+o+.12*math.sin(i*.5+k)+R.uniform(-.02,.02) - (max(0,8-i)*.0)) for i in range(22)],.19,60+k*26)
        skid([(-20+o,-17+i*.4) for i in range(10)]+[(-20+o+ (i*.25)**1.6,-13.0+ i*.05) for i in range(8)],.2,95)
    for c, r0, v in (((-4.5,-9.4),2.6,120),((-3.6,-9.9),2.1,90)):
        for o in (0,1.36): skid([(c[0]+math.cos(a)*(r0+o),c[1]+math.sin(a)*(r0+o)) for a in np.linspace(R.random()*2,R.random()*2+5.2,60)],.2,v)
    for i in range(44): x,y,a = R.uniform(-24,24),R.uniform(-15,2),R.random()*6.28; l = R.uniform(.3,1.6); skid([(x,y),(x+math.cos(a)*l*.5+.1,y+math.sin(a)*l*.5),(x+math.cos(a)*l,y+math.sin(a)*l)],R.choice((.05,.08,.12)),R.randint(30,90))
    gb = np.asarray(G.filter(ImageFilter.GaussianBlur(2.2)),float)/255; O = Image.new('L',(W,H),0); o = ImageDraw.Draw(O)
    for x,y,r in ((-20,-9.6,.5),(-19.4,-8.1,.32),(-13.2,-10.4,.42),(-12.7,-12.6,.3),(8,-6.6,.24),(-23.6,-9,.35),(-15,3.2,.3)):
        for i in range(9): q = r*R.uniform(.2,.75); a,b = P(x+R.uniform(-r,r)*.6,y+R.uniform(-r,r)*.5); o.ellipse((a-q*s,b-q*s*.8,a+q*s,b+q*s*.8),fill=R.randint(120,190))
    ob = np.asarray(O.filter(ImageFilter.GaussianBlur(9)),float)/255
    def wn(b,lo,sd): n = noise(4096,b,lo,sd); return n[:H,:W]
    n1, n2, n3 = wn(2.2,2,41), wn(1.1,20,42), wn(.5,140,43)
    grime = np.clip(gb*np.clip(.35+1.3*n3+.7*(n2-.5),0,1.1)+ob*.9+np.clip((n1-.6)*1.5,0,.4),0,1)
    wear = np.clip((n2*.6+n3*.55+n1*.35-.42)*5,0,1)*(1-.45*np.clip(gb*1.6,0,1))
    r, w = (np.asarray(l.filter(ImageFilter.GaussianBlur(.7)),float)/255*wear for l in L[:2])
    im = Image.fromarray((np.dstack([r,w,grime])*255).astype('u1')).resize((4096,2678),Image.LANCZOS); im.save(f'{OUT}/floor_mask.jpg',quality=86,subsampling=0,optimize=True)
{'surfaces':surfaces,'decals':decals,'floor':floor}[sys.argv[4]]()
