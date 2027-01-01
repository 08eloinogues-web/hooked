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
x,y,w,h = G['sevende']; d.rectangle((x,y,x+w,y+h),fill=(236,232,222,255)); d.rectangle((x,y,x+w,y+96),fill=ACC); d.text((x+w/2,y+48),'SE VENDE',font=fit('SE VENDE',w-20,60),fill=PAPER,anchor='mm'); d.text((x+w/2,y+134),'RAZÓN AQUÍ',font=fit('RAZÓN AQUÍ',w-30,34),fill=INK,anchor='mm'); d.text((x+w/2,y+176),'SIN INTERMEDIARIOS',font=fit('SIN INTERMEDIARIOS',w-50,26),fill=INK,anchor='mm')
text('northgate','TRANSPORTES NORTE',PAPER,190); BLK, GR, DIM = (17,17,18,255), (126,128,130,255), (74,76,78,255)
text('nopasar','PROHIBIDO EL PASO',ACC,64)
for n,t1,L in (('placa_d','DOSIFICADORA DE COLUMNA',('MOD. C-4','4 POS.','6 BAR','220 V')),('placa_p','CÁMARA DE PRISMA',('MOD. P-1','1 PLATO','ÓPTICA 70','380 V'))):
    x,y,w,h = G[n]; d.rounded_rectangle((x,y,x+w,y+h),10,fill=(176,178,180,255)); d.rounded_rectangle((x+7,y+7,x+w-7,y+h-7),7,outline=INK,width=3); d.text((x+w/2,y+48),t1,font=fit(t1,w-50,40),fill=INK,anchor='mm'); d.line((x+24,y+80,x+w-24,y+80),fill=INK,width=2)
    for i,t in enumerate(L): d.text((x+30+(i%2)*190,y+112+(i//2)*50),t,font=F(30),fill=INK,anchor='lm')
    d.text((x+30,y+h-26),'N.º 0'+str(417+len(t1)),font=F(20),fill=INK,anchor='lm')
x,y,w,h = G['aviso']; d.polygon([(x+w/2,y+10),(x+w-8,y+h-28),(x+8,y+h-28)],fill=(206,160,40,255)); d.polygon([(x+w/2,y+34),(x+w-30,y+h-40),(x+30,y+h-40)],outline=INK,width=6); d.text((x+w/2,y+142),'!',font=F(110),fill=INK,anchor='mm')
for n,t in (('t_cor','CORRIENTE'),('t_sel','SELECTA'),('t_res','RESERVA')): x,y,w,h = G[n]; d.rectangle((x,y,x+w,y+h),fill=PAPER); d.text((x+w/2,y+h/2+1),t,font=fit(t,w-24,40),fill=INK,anchor='mm')
for i,t in enumerate(('I','II','III','IV')): text(f'rom{i}',t,PAPER,120)
r = np.random.RandomState(5)
for i,(n,t,c) in enumerate((('rescoldo','RESCOLDO',(181,101,58,255)),('escarcha','ESCARCHA',(169,183,174,255)),('duermevela','DUERMEVELA',(132,108,158,255)),('bruma','BRUMA',(213,210,200,255)),('oxido','ÓXIDO',(166,88,60,255)),('cobalto','COBALTO',(92,122,160,255)),('noctis','NOCTIS',(122,104,158,255)),('ambar','ÁMBAR',(190,132,58,255)),('glaciar','GLACIAR',(169,196,204,255)),('brea','BREA',(120,104,90,255)),('laca','LACA',(170,64,56,255)),('bronce','BRONCE',(168,132,70,255)))):
    x,y,w,h = G['pre_'+n]; d.rectangle((x,y,x+w,y+h),fill=BLK); d.rectangle((x,y,x+10,y+h),fill=c); d.text((x+30,y+52),t,font=fit(t,w-52,56),fill=PAPER,anchor='lm'); d.line((x+30,y+92,x+w-20,y+92),fill=DIM,width=2); d.text((x+30,y+118),'LOTE '+str(r.randint(100,999))+'-'+chr(65+i),font=F(24),fill=GR,anchor='lm'); q = x+30
    while q < x+w-84: b = int(r.randint(2,6)); d.rectangle((q,y+140,q+b,y+h-16),fill=GR); q += b+int(r.randint(3,7))
    d.ellipse((x+w-66,y+128,x+w-22,y+172),outline=c,width=5)
x,y,w,h = G['turba']; d.text((x+w/2,y+70),'SUSTRATO',font=fit('SUSTRATO',w-50,84),fill=PAPER,anchor='mm'); d.line((x+60,y+124,x+w-60,y+124),fill=PAPER,width=3); d.text((x+w/2,y+160),'PROFESIONAL  20 L',font=fit('PROFESIONAL  20 L',w-80,40),fill=PAPER,anchor='mm')
for n,t1,c in (('sob_r','RESCOLDO',(181,101,58,255)),('sob_e','ESCARCHA',(169,183,174,255)),('sob_d','DUERMEVELA',(132,108,158,255))):
    x,y,w,h = G[n]; d.rectangle((x,y+18,x+8,y+h-18),fill=c); d.text((x+26,y+44),t1,font=fit(t1,w-40,46),fill=PAPER,anchor='lm'); d.ellipse((x+w/2-66,y+112,x+w/2+66,y+244),outline=DIM,width=4); d.text((x+26,y+274),'3 SEMILLAS',font=F(24),fill=GR,anchor='lm')
a = np.asarray(A).copy(); a[...,:3][a[...,3] < 8] = 90; Image.fromarray(a).save(sys.argv[1], quality=88, exact=True)
