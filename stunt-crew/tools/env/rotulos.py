"""Los rótulos del pueblo. uso: rotulos.py <salida.webp> <fuente_ancha> <fuente_estrecha>"""
A = 2048
PAPEL, TINTA, ROJO, VERDE, AZUL, ORO, CREMA = (232,226,212), (24,24,26), (196,52,30), (24,70,56), (28,56,96), (214,168,84), (240,222,180)
L = [('puri','MERCERÍA PURI',ORO,VERDE),('ferreteria','FERRETERÍA AMPARO',CREMA,(120,44,26)),('gamba','BAR LA GAMBA',CREMA,ROJO),('lavanderia','LAVANDERÍA BURBUJA',PAPEL,AZUL),('ultra','ULTRAMARINOS SALVA',ORO,(40,34,28)),('tiro','CLUB DE TIRO',PAPEL,(44,48,50)),('taller','TALLER CALDERILLA',(240,176,40),TINTA),('autos','AUTOS BRUNO',PAPEL,(160,36,24)),('norte','TRANSPORTES NORTE',PAPEL,AZUL),('olvido','POLÍGONO EL OLVIDO',PAPEL,(50,54,58)),('museo','MUSEO A OSCURAS',ORO,(30,28,34)),('bingo','GRAN BINGO REMEDIOS',ORO,(96,20,36)),('muelle9','MUELLE 9',PAPEL,(30,66,84)),('kiosco','PRENSA Y TODO LO DEMÁS',CREMA,VERDE),
 ('pan','PANADERÍA',CREMA,(122,72,30)),('farmacia','FARMACIA',PAPEL,(20,110,66)),('estanco','ESTANCO',ORO,(110,28,24)),('fruta','FRUTAS LOLI',PAPEL,(60,110,40)),('zapatos','ZAPATOS MENÉNDEZ',CREMA,(60,40,32)),('pelu','PELUQUERÍA RIZOS',(240,170,190),(44,30,48)),('libros','LIBROS VIEJOS',CREMA,(36,58,62)),('relojes','RELOJERÍA TIC',ORO,(24,32,48)),('musica','DISCOS PLIN',(240,190,60),(70,28,80)),('hotel','HOTEL MIRAMAR',PAPEL,(30,80,100)),('sastre','SASTRERÍA CONDE',ORO,(26,26,34)),('joyas','JOYAS DE VERDAD',CREMA,(52,44,36)),('flores','FLORES MARISA',(250,200,210),(34,84,50)),('optica','ÓPTICA CERCA',PAPEL,(20,70,110)),('cultivo','RAÍZ Y METAL',(206,222,196),(22,34,28)),('ropa','VESTA',(236,232,224),(18,18,20))]
C = [('c_faro','AVENIDA DEL FARO'),('c_aliso','CALLE ALISO'),('c_mayor','CALLE MAYOR'),('c_pez','CALLE DEL PEZ'),('c_ronda','RONDA ALTA'),('c_vega','PASEO DE LA VEGA'),('c_muelle','PASEO DEL MUELLE')]
G = {}
for i, (n, *_) in enumerate(L): G[n] = (10+(i%3)*676, 10+(i//3)*110, 660, 96)
for i, (n, *_) in enumerate(C): G[n] = (10+(i%4)*506, 1120+(i//4)*110, 490, 98)
G.update(bingo_neon=(10,1350,900,250), menu=(930,1350,400,560), esfera=(1350,1350,300,300), cerrado=(1350,1670,560,110), se_vende=(1350,1790,330,240), cartel_tiro=(10,1620,300,410), se_alquila=(1690,1790,340,240), graf1=(330,1620,580,400), fronda=(1664,1350,372,310))
AW = 4096                                                          # la mitad derecha: cajas de luz, señales, hojas y calzada
M = [('super','SUPERMERCADO VEGA',(255,255,255),(196,40,34)),('cafe','CAFÉ CENTRAL',(255,226,170),(58,34,24)),('gym','GIMNASIO YUNQUE',(20,20,22),(236,196,40)),('bazar','BAZAR LA ESQUINA',(255,255,255),(214,92,24)),('gaso','GASOLINERA EL CRUCE',(255,255,255),(20,72,120)),('lavado','LAVADO A MANO',(255,255,255),(24,120,150)),('muebles','MUEBLES RONCAL',(250,240,220),(70,44,28)),('movil','TELEFONÍA HOLA',(255,255,255),(110,40,130)),('clinica','CLÍNICA DENTAL',(20,90,120),(236,244,246)),('pizza','PIZZERÍA VESUBIO',(255,240,200),(150,30,24)),('empeno','EMPEÑOS LA BALANZA',(255,214,110),(24,24,28)),('cine_s','SALA RECREATIVA',(120,230,255),(28,20,60)),('trasteros','TRASTEROS 24 H',(255,255,255),(230,100,20)),('oficina','GESTORÍA PRIETO',(255,255,255),(44,60,74)),('parque','PARQUE DE LA VEGA',(236,232,214),(36,64,44)),('afueras','LAS AFUERAS',(236,232,214),(24,48,92)),('astillero','ASTILLERO LUCENA',(226,214,188),(40,52,54)),('invern','VIVEROS OLMEDA',(236,232,214),(34,62,42)),('frio','FRÍO INDUSTRIAL DELTA',(236,240,242),(38,66,84))]
for i, (n, *_) in enumerate(M): G[n] = (2058+(i%3)*676, 10+(i//3)*110, 660, 96)
G.update(abierto=(2058,680,300,170), horario=(2370,680,220,300), vado=(2602,680,260,260), s_stop=(2874,680,240,240), s_ceda=(3126,680,240,240), s_30=(3378,680,240,240), s_paso=(3630,680,240,240), s_prohibido=(2058,1000,240,240), s_rotonda=(2310,1000,240,240), s_dir=(2562,1000,240,240), s_p=(2814,1000,240,240), flecha=(3066,940,150,420), flecha_d=(3230,940,190,420), tapa=(3434,940,260,260), precios=(3710,940,300,420), hoja_a=(2058,1370,440,440), hoja_b=(2510,1370,440,440), aguja=(2962,1370,440,440), palma=(3414,1370,220,660), anuncio1=(3646,1370,430,215), anuncio2=(3646,1596,430,215), anuncio3=(3646,1822,430,215), grieta=(2058,1822,600,216), alga=(2670,1822,600,216))
RR = {n: ((x+1)/AW, 1-(y+h-1)/A, (x+w-1)/AW, 1-(y+1)/A, h/w) for n,(x,y,w,h) in G.items()}
if __name__ == '__main__':
    import sys, math, numpy as np; from PIL import Image, ImageDraw, ImageFont
    I = Image.new('RGBA',(AW,A),(0,0,0,0)); d = ImageDraw.Draw(I); F = lambda s,k=2: ImageFont.truetype(sys.argv[k],s)
    def fit(t,w,s,k=2):
        while F(s,k).getlength(t) > w: s -= 2
        return F(s,k)
    for n,t,c,b in L: x,y,w,h = G[n]; d.rectangle((x,y,x+w,y+h),fill=(*b,255)); d.rectangle((x+7,y+7,x+w-8,y+h-8),outline=(*c,255),width=3); d.text((x+w/2,y+h/2),t,font=fit(t,w-56,60),fill=(*c,255),anchor='mm')
    for n,t in C: x,y,w,h = G[n]; d.rounded_rectangle((x,y,x+w,y+h),12,fill=(*AZUL,255)); d.rounded_rectangle((x+6,y+6,x+w-6,y+h-6),9,outline=(*PAPEL,255),width=3); d.text((x+w/2,y+h/2),t,font=fit(t,w-50,46),fill=(*PAPEL,255),anchor='mm')
    x,y,w,h = G['bingo_neon']; d.text((x+w/2,y+h/2),'BINGO',font=fit('BINGO',w-40,230),fill=(255,206,96,255),anchor='mm'); [d.ellipse((x+20+i*44-7,y+yy-7,x+20+i*44+7,y+yy+7),fill=(255,120,60,255)) for i in range(20) for yy in (12,h-12)]
    x,y,w,h = G['menu']; d.rectangle((x,y,x+w,y+h),fill=(26,32,30,255)); d.rectangle((x,y,x+w,y+h),outline=(120,80,44,255),width=16); d.text((x+w/2,y+70),'HOY',font=F(64),fill=(*CREMA,255),anchor='mm')
    for i,(a,b) in enumerate((('Café','1'),('Tostada','2'),('Gambas','9'),('Gambas al ajillo','11'),('Más gambas','12'),('Silencio','0'))): d.text((x+36,y+150+i*62),a,font=F(32,3),fill=(*PAPEL,255)); d.text((x+w-36,y+150+i*62),b+' €',font=F(32,3),fill=(*ORO,255),anchor='ra')
    x,y,w,h = G['esfera']; d.ellipse((x,y,x+w,y+h),fill=(*PAPEL,255)); q = x+w/2, y+h/2; [d.line((q[0]+math.cos(i*math.pi/6)*118,q[1]+math.sin(i*math.pi/6)*118,q[0]+math.cos(i*math.pi/6)*140,q[1]+math.sin(i*math.pi/6)*140),fill=(*TINTA,255),width=10 if i%3 == 0 else 5) for i in range(12)]; d.line((*q,q[0]-60,q[1]-50),fill=(*TINTA,255),width=12); d.line((*q,q[0]+20,q[1]-110),fill=(*TINTA,255),width=8)
    x,y,w,h = G['cerrado']; d.rectangle((x,y,x+w,y+h),fill=(*PAPEL,255)); d.text((x+w/2,y+h/2),'CERRADO POR INVENTARIO',font=fit('CERRADO POR INVENTARIO',w-40,44),fill=(*TINTA,255),anchor='mm')
    for n,t in (('se_vende','SE VENDE'),('se_alquila','SE ALQUILA')): x,y,w,h = G[n]; d.rectangle((x,y,x+w,y+h),fill=(236,190,40,255)); d.text((x+w/2,y+90),t,font=fit(t,w-40,70),fill=(*TINTA,255),anchor='mm'); d.text((x+w/2,y+175),'MIRA TU MÓVIL',font=fit('MIRA TU MÓVIL',w-60,36),fill=(*TINTA,255),anchor='mm')
    x,y,w,h = G['cartel_tiro']; d.rectangle((x,y,x+w,y+h),fill=(*PAPEL,255)); [d.ellipse((x+150-r,y+190-r,x+150+r,y+190+r),fill=(*(ROJO if i%2 == 0 else PAPEL),255)) for i,r in enumerate((120,92,64,36,14))]; d.text((x+w/2,y+355),'SOLO A LAS DIANAS',font=fit('SOLO A LAS DIANAS',w-30,30),fill=(*TINTA,255),anchor='mm')
    x,y,w,h = G['fronda']; import random; r = random.Random(5); B = Image.new('RGBA',(w*3,h*3),(0,0,0,0)); e = ImageDraw.Draw(B)
    for i in range(150):
        a = r.uniform(0,2*math.pi); q = math.sqrt(r.random()); cx, cy = w*1.5+math.cos(a)*q*w*1.25, h*1.5+math.sin(a)*q*h*1.25; an = r.uniform(0,2*math.pi); Lf = r.uniform(62,104); wd = Lf*.27; ca, sa = math.cos(an), math.sin(an); T = [t/8 for t in range(9)]; g = r.uniform(.6,1.25); col = (int(70*g),int(104*g),int(34*g),255)
        P = [(t*Lf,math.sin(math.pi*t**.8)*wd) for t in T]+[(t*Lf,-math.sin(math.pi*t**.8)*wd) for t in T[::-1]]; e.polygon([(cx+u*ca-v*sa,cy+u*sa+v*ca) for u,v in P],fill=col); e.line((cx,cy,cx+Lf*ca,cy+Lf*sa),fill=tuple(min(255,int(c*1.45)) for c in col[:3])+(255,),width=4)
    I.paste(B.resize((w,h),Image.LANCZOS),(x,y))
    for n,t,c,b in M: x,y,w,h = G[n]; d.rectangle((x,y,x+w,y+h),fill=(*b,255)); d.text((x+w/2,y+h/2),t,font=fit(t,w-50,62),fill=(*c,255),anchor='mm')
    def T(n): return G[n]
    x,y,w,h = T('abierto'); d.rounded_rectangle((x,y,x+w,y+h),16,fill=(24,24,26,255)); d.rounded_rectangle((x+10,y+10,x+w-10,y+h-10),12,outline=(90,220,140,255),width=5); d.text((x+w/2,y+h/2),'ABIERTO',font=fit('ABIERTO',w-60,60),fill=(110,240,160,255),anchor='mm')
    x,y,w,h = T('horario'); d.rectangle((x,y,x+w,y+h),fill=(*PAPEL,255)); d.text((x+w/2,y+36),'HORARIO',font=F(30),fill=(*TINTA,255),anchor='mm'); [d.text((x+w/2,y+90+i*44),t,font=F(28,3),fill=(*TINTA,255),anchor='mm') for i,t in enumerate(('9:00 a 14:00','17:00 a 20:30','sábados, según','domingos, no','y si no, llama'))]
    x,y,w,h = T('vado'); d.rectangle((x,y,x+w,y+h),fill=(240,240,240,255)); d.ellipse((x+60,y+14,x+200,y+154),fill=(28,60,140,255),outline=(200,30,30,255),width=18); d.line((x+82,y+36,x+178,y+132),fill=(200,30,30,255),width=16); d.text((x+w/2,y+196),'VADO',font=F(44),fill=(200,30,30,255),anchor='mm'); d.text((x+w/2,y+236),'PERMANENTE',font=F(24),fill=(*TINTA,255),anchor='mm')
    def disco(n, borde, fondo): x,y,w,h = T(n); d.ellipse((x+4,y+4,x+w-4,y+h-4),fill=(*borde,255)); d.ellipse((x+30,y+30,x+w-30,y+h-30),fill=(*fondo,255)); return x+w/2,y+h/2,w
    x,y,w,h = T('s_stop'); O = [(x+w/2+math.cos(math.pi/8+i*math.pi/4)*w*.5,y+h/2+math.sin(math.pi/8+i*math.pi/4)*w*.5) for i in range(8)]; d.polygon(O,fill=(250,250,250,255)); O = [(x+w/2+math.cos(math.pi/8+i*math.pi/4)*w*.455,y+h/2+math.sin(math.pi/8+i*math.pi/4)*w*.455) for i in range(8)]; d.polygon(O,fill=(190,24,28,255)); d.text((x+w/2,y+h/2),'STOP',font=F(66,3),fill=(255,255,255,255),anchor='mm')
    x,y,w,h = T('s_ceda'); d.polygon([(x+4,y+20),(x+w-4,y+20),(x+w/2,y+h-8)],fill=(200,28,30,255)); d.polygon([(x+46,y+44),(x+w-46,y+44),(x+w/2,y+h-58)],fill=(250,250,250,255))
    X,Y,_ = disco('s_30',(200,28,30),(250,250,250)); d.text((X,Y),'30',font=F(96,3),fill=(*TINTA,255),anchor='mm'); X,Y,_ = disco('s_prohibido',(200,28,30),(200,28,30)); d.rectangle((X-74,Y-18,X+74,Y+18),fill=(250,250,250,255))
    X,Y,w = disco('s_rotonda',(30,74,160),(30,74,160)); [(d.arc((X-62,Y-62,X+62,Y+62),i*120+10,i*120+88,fill=(255,255,255,255),width=18),d.polygon([(X+math.cos(math.radians(i*120+88+q))*r,Y+math.sin(math.radians(i*120+88+q))*r) for q,r in ((0,82),(0,24),(30,54))],fill=(255,255,255,255))) for i in range(3)]
    x,y,w,h = T('s_paso'); d.rounded_rectangle((x+4,y+4,x+w-4,y+h-4),16,fill=(30,74,160,255)); d.polygon([(x+w/2,y+28),(x+w-28,y+h-34),(x+28,y+h-34)],fill=(255,255,255,255)); d.ellipse((x+w/2-13,y+78,x+w/2+13,y+104),fill=(20,20,20,255)); d.line((x+w/2,y+104,x+w/2,y+150),fill=(20,20,20,255),width=20); [d.line((x+w/2,y+148,x+w/2+q,y+192),fill=(20,20,20,255),width=13) for q in (-24,26)]; [d.line((x+w/2,y+114,x+w/2+q,y+146),fill=(20,20,20,255),width=10) for q in (-26,26)]
    x,y,w,h = T('s_dir'); d.rounded_rectangle((x+4,y+4,x+w-4,y+h-4),16,fill=(30,74,160,255)); d.polygon([(x+w/2,y+30),(x+w-50,y+110),(x+w/2+22,y+110),(x+w/2+22,y+h-34),(x+w/2-22,y+h-34),(x+w/2-22,y+110),(x+50,y+110)],fill=(255,255,255,255)); x,y,w,h = T('s_p'); d.rounded_rectangle((x+4,y+4,x+w-4,y+h-4),16,fill=(30,74,160,255)); d.text((x+w/2,y+h/2),'P',font=F(170,3),fill=(255,255,255,255),anchor='mm')
    bl = (226,224,216,255); x,y,w,h = T('flecha'); d.polygon([(x+w/2,y+4),(x+w-10,y+150),(x+w/2+18,y+130),(x+w/2+18,y+h-4),(x+w/2-18,y+h-4),(x+w/2-18,y+130),(x+10,y+150)],fill=bl); x,y,w,h = T('flecha_d'); d.polygon([(x+20,y+h-4),(x+20,y+150),(x+90,y+100),(x+90,y+50),(x+w-6,y+130),(x+90,y+210),(x+90,y+160),(x+56,y+180),(x+56,y+h-4)],fill=bl)
    rr = random.Random(3); x,y,w,h = T('tapa'); d.ellipse((x+2,y+2,x+w-2,y+h-2),fill=(44,44,46,255)); d.ellipse((x+16,y+16,x+w-16,y+h-16),fill=(66,65,64,255)); [d.rectangle((x+w/2+i*22-7,y+h/2+j*22-7,x+w/2+i*22+7,y+h/2+j*22+7),fill=(40,40,41,255)) for i in range(-4,5) for j in range(-4,5) if i*i+j*j < 20]
    x,y,w,h = T('precios'); d.rectangle((x,y,x+w,y+h),fill=(20,72,120,255)); d.text((x+w/2,y+46),'EL CRUCE',font=fit('EL CRUCE',w-40,54),fill=(255,255,255,255),anchor='mm'); [(d.rectangle((x+18,y+92+i*106,x+w-18,y+182+i*106),fill=(8,10,14,255)),d.text((x+34,y+137+i*106),a,font=F(34,3),fill=(230,230,230,255),anchor='lm'),d.text((x+w-34,y+137+i*106),b,font=F(58,3),fill=(255,150,30,255),anchor='rm')) for i,(a,b) in enumerate((('SIN 95','1,59'),('DIÉSEL','1,48'),('CAFÉ','1,20')))]
    for n,a,b,c,e in (('anuncio1','¿ZAPATOS?','Menéndez tiene los otros dos.',(222,186,60),TINTA),('anuncio2','SILENCIO','Se vende por metros. Pregunte bajito.',(30,60,72),PAPEL),('anuncio3','VOTE A NADIE','Nadie arreglará las farolas.',(182,54,40),PAPEL)): x,y,w,h = T(n); d.rectangle((x,y,x+w,y+h),fill=(*c,255)); d.text((x+24,y+88),a,font=fit(a,w-50,92),fill=(*e,255),anchor='lm'); d.text((x+26,y+164),b,font=fit(b,w-52,34,3),fill=(*e,255),anchor='lm')
    for n in ('grieta','alga'):                                        # grietas selladas y manchas de aceite
        x,y,w,h = T(n); L = Image.new('RGBA',(w,h),(0,0,0,0)); q = ImageDraw.Draw(L)
        if n == 'grieta':
            for _ in range(5):
                a = rr.uniform(.2,.8)*h; P = [(0,a)]; [P.append((P[-1][0]+rr.uniform(8,22),min(h-8,max(8,P[-1][1]+rr.uniform(-15,15))))) for _ in range(40)]; q.line([p for p in P if p[0] < w],fill=(16,16,17,230),width=rr.randint(2,6))
        else: [q.ellipse((cx-r,cy-r*.7,cx+r,cy+r*.7),fill=(14,13,12,rr.randint(24,70))) for cx,cy,r in ((rr.gauss(w/2,w*.16),rr.gauss(h/2,h*.14),rr.uniform(10,52)) for _ in range(46))]
        I.paste(L,(x,y))
    def ramo(n, tipo, seed):
        r = random.Random(seed); x,y,w,h = T(n); K = 4; W = w*K; B = Image.new('RGBA',(W,h*K),(0,0,0,0)); e = ImageDraw.Draw(B); c = W/2; H_ = []
        if tipo == 'aguja':
            for i in range(46):
                a = i*2.399+r.uniform(-.3,.3); L = W*(.18+.3*math.sqrt(r.random())); bend = r.uniform(-.5,.5)
                for j in range(1,31): t = j/30; q = a+bend*t; H_.append((t*L/(W*.49),c+math.cos(q)*L*t,c+math.sin(q)*L*t,q,j))
            H_.sort(key=lambda u: u[0]+r.uniform(-.12,.12))
            for t,px,py,q,j in H_:
                g = .38+.62*t+r.uniform(-.12,.14); [e.line((px,py,px+math.cos(q+s*.8)*W*.05,py+math.sin(q+s*.8)*W*.05),fill=(int(44*g),int(74*g),int(38*g),255),width=5) for s in (-1,-.5,.5,1)]
        else:                                                           # ramillas que se abren desde el centro, con claros entre ellas y muchas hojas pequeñas
            R_ = []
            for i in range(15):
                a = i*2.399+r.uniform(-.25,.25); L = W*(.3+.17*r.random()); bend = r.uniform(-.7,.7); P = [(c+math.cos(a+bend*t)*L*t,c+math.sin(a+bend*t)*L*t,a+bend*t,t) for t in [k/16 for k in range(17)]]; R_.append((P,1.0))
                for k in range(4,15,3): px,py,q,t = P[k]; l2 = L*r.uniform(.22,.4); sg = r.choice((-1,1)); R_.append(([(px+math.cos(q+sg*(.9-.3*u))*l2*u,py+math.sin(q+sg*(.9-.3*u))*l2*u,q+sg*(.9-.3*u),t+.15*u) for u in [v/8 for v in range(9)]],.6))
            for P, gr in R_: e.line([(p[0],p[1]) for p in P],fill=(74,60,40,255),width=int(7*gr)+1,joint='curve')
            for P, gr in R_:
                for k,(px,py,q,t) in enumerate(P):
                    if t < .2: continue
                    for s in (-1,1):
                        if r.random() < .16: continue
                        H_.append((t,px,py,q+s*r.uniform(.45,1.25)))
            H_.sort(key=lambda u: u[0]+r.uniform(-.2,.2))
            for t,px,py,an in H_:
                g = .5+.5*min(1,t)+r.uniform(-.17,.17); Lf = W*r.uniform(.034,.056); wd = Lf*(.33 if tipo == 'a' else .24); ca, sa = math.cos(an), math.sin(an); base = (92,122,44) if tipo == 'a' else (112,126,74); hue = 1+(r.random()-.5)*.34; col = (int(base[0]*g*hue),int(base[1]*g),int(base[2]*g/hue),255); TT = [i/7 for i in range(8)]
                f = lambda sg: [(px+u*ca-v*sa,py+u*sa+v*ca) for u,v in [(t_*Lf,sg*math.sin(math.pi*t_**.75)*wd) for t_ in TT]]; A_, Z_ = f(1), f(-1); e.polygon(A_+Z_[::-1],fill=col); e.polygon(A_+[(px+Lf*ca,py+Lf*sa),(px,py)],fill=tuple(int(z*.82) for z in col[:3])+(255,)); e.line((px,py,px+Lf*ca*.94,py+Lf*sa*.94),fill=tuple(min(255,int(z*1.3)) for z in col[:3])+(255,),width=2)
        I.paste(B.resize((w,h),Image.LANCZOS),(x,y))
    ramo('hoja_a','a',5); ramo('hoja_b','b',9); ramo('aguja','aguja',3)
    x,y,w,h = T('palma'); K = 3; B = Image.new('RGBA',(w*K,h*K),(0,0,0,0)); e = ImageDraw.Draw(B); r = random.Random(2)
    for i in range(74):                                                # una hoja de palmera: raquis y folíolos
        t = i/73; yy = h*K*(.985-t*.95); L = w*K*.49*(math.sin(math.pi*min(1,t*.86+.12))**.6)
        for s in (-1,1): g = r.uniform(.7,1.15); a = (.35+.75*t); x1 = w*K/2+s*L*math.cos(a*.8); y1 = yy-L*math.sin(a*.8)*.9; e.polygon([(w*K/2,yy+7),(w*K/2+s*L*.45,(yy+y1)/2+9),(x1,y1),(w*K/2+s*L*.45,(yy+y1)/2-6),(w*K/2,yy-7)],fill=(int(78*g),int(104*g),int(42*g),255))
    e.line((w*K/2,h*K,w*K/2,h*K*.05),fill=(140,140,80,255),width=9); I.paste(B.resize((w,h),Image.LANCZOS),(x,y))
    a = np.asarray(I).copy()
    for n in ('fronda','hoja_a','hoja_b','aguja','palma'): x,y,w,h = G[n]; z = a[y:y+h,x:x+w]; op = z[...,3] >= 128; z[...,:3][z[...,3] < 90] = z[...,:3][op].mean(0)*.8
    Image.fromarray(a).save(sys.argv[1],quality=88,exact=True)
