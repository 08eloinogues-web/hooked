"""Los rótulos del pueblo. uso: rotulos.py <salida.webp> <fuente_ancha> <fuente_estrecha>"""
A = 2048
PAPEL, TINTA, ROJO, VERDE, AZUL, ORO, CREMA = (232,226,212), (24,24,26), (196,52,30), (24,70,56), (28,56,96), (214,168,84), (240,222,180)
L = [('puri','MERCERÍA PURI',ORO,VERDE),('ferreteria','FERRETERÍA AMPARO',CREMA,(120,44,26)),('gamba','BAR LA GAMBA',CREMA,ROJO),('lavanderia','LAVANDERÍA BURBUJA',PAPEL,AZUL),('ultra','ULTRAMARINOS SALVA',ORO,(40,34,28)),('tiro','CLUB DE TIRO',PAPEL,(44,48,50)),('taller','TALLER CALDERILLA',(240,176,40),TINTA),('autos','AUTOS BRUNO',PAPEL,(160,36,24)),('norte','TRANSPORTES NORTE',PAPEL,AZUL),('olvido','POLÍGONO EL OLVIDO',PAPEL,(50,54,58)),('museo','MUSEO A OSCURAS',ORO,(30,28,34)),('bingo','GRAN BINGO REMEDIOS',ORO,(96,20,36)),('muelle9','MUELLE 9',PAPEL,(30,66,84)),('kiosco','PRENSA Y TODO LO DEMÁS',CREMA,VERDE),
 ('pan','PANADERÍA',CREMA,(122,72,30)),('farmacia','FARMACIA',PAPEL,(20,110,66)),('estanco','ESTANCO',ORO,(110,28,24)),('fruta','FRUTAS LOLI',PAPEL,(60,110,40)),('zapatos','ZAPATOS MENÉNDEZ',CREMA,(60,40,32)),('pelu','PELUQUERÍA RIZOS',(240,170,190),(44,30,48)),('libros','LIBROS VIEJOS',CREMA,(36,58,62)),('relojes','RELOJERÍA TIC',ORO,(24,32,48)),('musica','DISCOS PLIN',(240,190,60),(70,28,80)),('hotel','HOTEL MIRAMAR',PAPEL,(30,80,100)),('sastre','SASTRERÍA CONDE',ORO,(26,26,34)),('joyas','JOYAS DE VERDAD',CREMA,(52,44,36)),('flores','FLORES MARISA',(250,200,210),(34,84,50)),('optica','ÓPTICA CERCA',PAPEL,(20,70,110))]
C = [('c_faro','AVENIDA DEL FARO'),('c_aliso','CALLE ALISO'),('c_mayor','CALLE MAYOR'),('c_pez','CALLE DEL PEZ'),('c_ronda','RONDA ALTA'),('c_vega','PASEO DE LA VEGA'),('c_muelle','PASEO DEL MUELLE')]
G = {}
for i, (n, *_) in enumerate(L): G[n] = (10+(i%3)*676, 10+(i//3)*110, 660, 96)
for i, (n, *_) in enumerate(C): G[n] = (10+(i%4)*506, 1120+(i//4)*110, 490, 98)
G.update(bingo_neon=(10,1350,900,250), menu=(930,1350,400,560), esfera=(1350,1350,300,300), cerrado=(1350,1670,560,110), se_vende=(1350,1790,330,240), cartel_tiro=(10,1620,300,410), se_alquila=(1690,1790,340,240), graf1=(330,1620,580,400), fronda=(1664,1350,372,310))
RR = {n: ((x+1)/A, 1-(y+h-1)/A, (x+w-1)/A, 1-(y+1)/A, h/w) for n,(x,y,w,h) in G.items()}
if __name__ == '__main__':
    import sys, math, numpy as np; from PIL import Image, ImageDraw, ImageFont
    I = Image.new('RGBA',(A,A),(0,0,0,0)); d = ImageDraw.Draw(I); F = lambda s,k=2: ImageFont.truetype(sys.argv[k],s)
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
    a = np.asarray(I).copy(); a[1350:1660,1664:2036,:3][a[1350:1660,1664:2036,3] < 90] = (58,86,28); a[...,:3][a[...,3] < 8] = 90 if False else a[...,:3][a[...,3] < 8]; Image.fromarray(a).save(sys.argv[1],quality=88,exact=True)
