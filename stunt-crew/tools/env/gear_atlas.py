"""Printed graphics for the gear and the port. usage: gear_atlas.py <out.webp> <font.ttf>"""
import sys, numpy as np; from PIL import Image, ImageDraw, ImageFont
import os; sys.path.insert(0, os.path.dirname(__file__)); from gear import G
A = Image.new('RGBA',(2048,2048),(0,0,0,0)); d = ImageDraw.Draw(A); PAPER, INK, ACC = (226,221,210,255), (22,22,23,255), (206,62,28,255)
def F(s): return ImageFont.truetype(sys.argv[2], s)
def fit(t, w, s):
    while F(s).getlength(t) > w: s -= 2
    return F(s)
def text(n, t, col, s, pad=12): x,y,w,h = G[n]; d.text((x+w/2,y+h/2), t, font=fit(t,w-pad*2,s), fill=col, anchor='mm')
text('tern','TERNWAY',PAPER,130); text('halv','HALVORSEN',PAPER,130); text('nord','NORDLOOM',INK,130); text('pier','MUELLE 9',PAPER,90)
x,y,w,h = G['volt']; d.polygon([(x+w/2,y+6),(x+w-6,y+h-14),(x+6,y+h-14)],fill=(222,170,40,255)); d.polygon([(x+w*.56,y+44),(x+w*.36,y+94),(x+w*.49,y+94),(x+w*.42,y+134),(x+w*.66,y+80),(x+w*.53,y+80)],fill=INK)
x,y,w,h = G['seven']; d.ellipse((x+4,y+4,x+w-4,y+h-4),fill=INK); d.text((x+w/2,y+h/2),'09',font=F(150),fill=PAPER,anchor='mm')
x,y,w,h = G['slate']; d.rectangle((x,y,x+w,y+h),fill=(26,26,28,255)); 
for i in range(1,3): d.line((x,y+h*i/3,x+w,y+h*i/3),fill=PAPER,width=4)
d.line((x+w/2,y+h/3,x+w/2,y+h),fill=PAPER,width=4); d.text((x+18,y+12),'BAJO MANO',font=F(58),fill=PAPER); d.text((x+18,y+h/3+10),'LOTE',font=F(24),fill=PAPER); d.text((x+w/2+18,y+h/3+10),'TURNO',font=F(24),fill=PAPER); d.text((x+18,y+2*h/3+10),'FIRMA ILEGIBLE',font=F(24),fill=PAPER)
x,y,w,h = G['num']; d.rectangle((x,y,x+w,y+h),fill=INK)
x,y,w,h = G['thisup']                                          # the two arrows on every carton
for q in (x+w*.3,x+w*.7): d.polygon([(q,y+20),(q+52,y+100),(q-52,y+100)],fill=INK); d.rectangle((q-20,y+95,q+20,y+210),fill=INK)
d.rectangle((x+20,y+228,x+w-20,y+240),fill=INK); d.text((x+w/2,y+272),'ESTE LADO ARRIBA',font=fit('ESTE LADO ARRIBA',w-30,38),fill=INK,anchor='mm')
for i,(to,sub,no) in enumerate((('MUELLE 9','PUERTA 3, PUERTO NIEBLA','0917'),('MERCERÍA','CALLE ALISO, 4. LLAMAR FLOJITO','4402'),('CASA DE MARA','NO VOLVER A ENTREGAR AQUÍ','0001'))):
    x,y,w,h = G[f'ship{i}']; d.rectangle((x,y,x+w,y+h),fill=(236,232,222,255)); d.rectangle((x,y,x+w,y+70),fill=INK); d.text((x+22,y+35),'TRANSPORTES NORTE',font=F(36),fill=PAPER,anchor='lm'); d.text((x+22,y+92),'ENTREGAR EN',font=F(24),fill=INK); d.text((x+22,y+120),to,font=fit(to,w-44,104),fill=INK); d.text((x+22,y+246),sub,font=fit(sub,w-44,34),fill=INK)
    r = np.random.RandomState(i+3); q = x+22
    while q < x+w-205: b = int(r.randint(2,9)); d.rectangle((q,y+300,q+b,y+h-20),fill=INK); q += b+int(r.randint(3,9))
    d.text((x+w-22,y+345),no,font=F(50),fill=ACC,anchor='rm')
text('northgate','TRANSPORTES NORTE',PAPER,190); x,y,w,h = G['polarity']; d.text((x+70,y+h/2),'\u2212',font=F(120),fill=PAPER,anchor='mm'); d.text((x+w-70,y+h/2),'+',font=F(120),fill=ACC,anchor='mm')
x,y,w,h = G['alder']; d.rounded_rectangle((x,y,x+w,y+h),18,fill=(24,58,52,255)); d.rounded_rectangle((x+8,y+8,x+w-8,y+h-8),12,outline=PAPER,width=4); text('alder','CALLE ALISO',PAPER,70,40)
text('palace','LA GAMBA',ACC,230); x,y,w,h = G['now']; d.text((x+w/2,y+78),'HOY EN EL SALÓN',font=F(64),fill=INK,anchor='mm'); d.text((x+w/2,y+190),'BINGO SIN BOTE',font=fit('BINGO SIN BOTE',w-40,110),fill=ACC,anchor='mm')
text('laundry','LAVANDERÍA',PAPER,130); text('diner','CHURROS 24 H',(236,190,96,255),110)
BRASS = (206,158,74,255); x,y,w,h = G['puri']; d.rectangle((x,y,x+w,y+h),fill=(30,52,46,255)); d.rectangle((x+8,y+8,x+w-8,y+h-8),outline=BRASS,width=4); d.text((x+w/2,y+66),'MERCERÍA PURI',font=fit('MERCERÍA PURI',w-70,96),fill=BRASS,anchor='mm'); d.text((x+w/2,y+136),'HILOS, BOTONES Y DISCRECIÓN',font=F(34),fill=PAPER,anchor='mm')
text('nolight','SI YA BRILLA, NO LO ENCIENDAS',ACC,60); x,y,w,h = G['cerrado']; d.rectangle((x,y,x+w,y+h),fill=PAPER); text('cerrado','CERRADO POR INVENTARIO',INK,44)
x,y,w,h = G['ord47']; d.rectangle((x,y,x+w,y+h),fill=(224,217,198,255)); d.rectangle((x,y,x+w,y+92),fill=(38,60,92,255)); d.text((x+w/2,y+46),'AYUNTAMIENTO',font=fit('AYUNTAMIENTO',w-36,30),fill=PAPER,anchor='mm'); d.text((x+w/2,y+150),'ORDENANZA',font=fit('ORDENANZA',w-36,38),fill=INK,anchor='mm'); d.text((x+w/2,y+250),'47',font=F(150),fill=ACC,anchor='mm')
for i,s in enumerate(('PROHIBIDO TODO','LO QUE BRILLE DE','NOCHE SIN PERMISO','','EL PERMISO','NO EXISTE')): d.text((x+w/2,y+350+i*24),s,font=F(20),fill=INK,anchor='mm')
for n,t1,t2,c in (('etqv','VIRELIA','CAMPANA CANTORA',(20,92,74,255)),('etqb','BRUMA','NIEBLA EMBOTELLADA',(52,96,118,255)),('etqn','NOCTIS','NOCHE EN CRISTAL',(52,38,110,255))):
    x,y,w,h = G[n]; d.rectangle((x,y,x+w,y+h),fill=PAPER); d.rectangle((x+6,y+6,x+w-6,y+h-6),outline=c,width=5); d.text((x+w/2,y+66),t1,font=fit(t1,w-40,52),fill=c,anchor='mm'); d.text((x+w/2,y+118),t2,font=fit(t2,w-40,20),fill=INK,anchor='mm')
def sym(n): x,y,w,h = G[n]; return x+75,y+75
x,y = sym('sym0'); d.ellipse((x-52,y-52,x+52,y+52),fill=PAPER); d.ellipse((x-18,y-62,x+78,y+34),fill=(0,0,0,0))
import math; x,y = sym('sym1'); d.polygon([(x+math.sin(i*math.pi/5)*(56 if i%2==0 else 23),y-math.cos(i*math.pi/5)*(56 if i%2==0 else 23)) for i in range(10)],fill=PAPER)
x,y = sym('sym2'); d.polygon([(x-60,y),(x-25,y-32),(x+25,y-32),(x+60,y),(x+25,y+32),(x-25,y+32)],fill=PAPER); d.ellipse((x-20,y-20,x+20,y+20),fill=INK)
x,y = sym('sym3'); d.polygon([(x,y-60),(x+38,y+12),(x-38,y+12)],fill=PAPER); d.ellipse((x-41,y-22,x+41,y+58),fill=PAPER)
text('resona','RESONADOR',BRASS,56); text('condensa','CONDENSADOR LUNAR',BRASS,50)
a = np.asarray(A).copy(); a[...,:3][a[...,3] < 8] = 90; Image.fromarray(a).save(sys.argv[1], quality=88, exact=True)
