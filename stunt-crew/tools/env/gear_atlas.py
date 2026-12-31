"""Printed graphics for the gear and the port. usage: gear_atlas.py <out.webp> <font.ttf>"""
import sys, numpy as np; from PIL import Image, ImageDraw, ImageFont
import os; sys.path.insert(0, os.path.dirname(__file__)); from gear import G
A = Image.new('RGBA',(2048,2048),(0,0,0,0)); d = ImageDraw.Draw(A); PAPER, INK, ACC = (226,221,210,255), (22,22,23,255), (206,62,28,255)
def F(s): return ImageFont.truetype(sys.argv[2], s)
def fit(t, w, s):
    while F(s).getlength(t) > w: s -= 2
    return F(s)
def text(n, t, col, s, pad=12): x,y,w,h = G[n]; d.text((x+w/2,y+h/2), t, font=fit(t,w-pad*2,s), fill=col, anchor='mm')
text('tern','TERNWAY',PAPER,130); text('halv','HALVORSEN',PAPER,130); text('nord','NORDLOOM',INK,130); text('pier','PIER 9',PAPER,90)
x,y,w,h = G['volt']; d.polygon([(x+w/2,y+6),(x+w-6,y+h-14),(x+6,y+h-14)],fill=(222,170,40,255)); d.polygon([(x+w*.56,y+44),(x+w*.36,y+94),(x+w*.49,y+94),(x+w*.42,y+134),(x+w*.66,y+80),(x+w*.53,y+80)],fill=INK)
x,y,w,h = G['seven']; d.ellipse((x+4,y+4,x+w-4,y+h-4),fill=INK); d.text((x+w/2,y+h/2),'09',font=F(150),fill=PAPER,anchor='mm')
x,y,w,h = G['slate']; d.rectangle((x,y,x+w,y+h),fill=(26,26,28,255)); 
for i in range(1,3): d.line((x,y+h*i/3,x+w,y+h*i/3),fill=PAPER,width=4)
d.line((x+w/2,y+h/3,x+w/2,y+h),fill=PAPER,width=4); d.text((x+18,y+12),'STUNT CREW',font=F(58),fill=PAPER); d.text((x+18,y+h/3+10),'SCENE',font=F(24),fill=PAPER); d.text((x+w/2+18,y+h/3+10),'TAKE',font=F(24),fill=PAPER); d.text((x+18,y+2*h/3+10),'DIR. M. VANCE',font=F(24),fill=PAPER)
x,y,w,h = G['num']; d.rectangle((x,y,x+w,y+h),fill=INK)
x,y,w,h = G['thisup']                                          # the two arrows on every carton
for q in (x+w*.3,x+w*.7): d.polygon([(q,y+20),(q+52,y+100),(q-52,y+100)],fill=INK); d.rectangle((q-20,y+95,q+20,y+210),fill=INK)
d.rectangle((x+20,y+228,x+w-20,y+240),fill=INK); d.text((x+w/2,y+272),'THIS WAY UP',font=F(38),fill=INK,anchor='mm')
for i,(to,sub,no) in enumerate((('PIER 9','GATE 3, TERNWAY YARD','0917'),('STAGE 4','ALDER STREET LOT','4402'),('MARA\'S FLAT','DO NOT DELIVER HERE AGAIN','0001'))):
    x,y,w,h = G[f'ship{i}']; d.rectangle((x,y,x+w,y+h),fill=(236,232,222,255)); d.rectangle((x,y,x+w,y+70),fill=INK); d.text((x+22,y+35),'NORTHGATE FREIGHT',font=F(36),fill=PAPER,anchor='lm'); d.text((x+22,y+92),'DELIVER TO',font=F(24),fill=INK); d.text((x+22,y+120),to,font=fit(to,w-44,104),fill=INK); d.text((x+22,y+246),sub,font=fit(sub,w-44,34),fill=INK)
    r = np.random.RandomState(i+3); q = x+22
    while q < x+w-190: b = int(r.randint(2,9)); d.rectangle((q,y+300,q+b,y+h-20),fill=INK); q += b+int(r.randint(3,9))
    d.text((x+w-22,y+345),no,font=F(58),fill=ACC,anchor='rm')
text('northgate','NORTHGATE',PAPER,190); x,y,w,h = G['polarity']; d.text((x+70,y+h/2),'\u2212',font=F(120),fill=PAPER,anchor='mm'); d.text((x+w-70,y+h/2),'+',font=F(120),fill=ACC,anchor='mm')
x,y,w,h = G['alder']; d.rounded_rectangle((x,y,x+w,y+h),18,fill=(24,58,52,255)); d.rounded_rectangle((x+8,y+8,x+w-8,y+h-8),12,outline=PAPER,width=4); text('alder','ALDER STREET',PAPER,70,40)
text('palace','PALACE',ACC,230); x,y,w,h = G['now']; d.text((x+w/2,y+78),'NOW SHOWING',font=F(64),fill=INK,anchor='mm'); d.text((x+w/2,y+190),'DEREK FALLS AGAIN',font=fit('DEREK FALLS AGAIN',w-40,110),fill=ACC,anchor='mm')
text('laundry','LAUNDRY',PAPER,130); text('diner','ALL NIGHT DINER',(236,190,96,255),110)
a = np.asarray(A).copy(); a[...,:3][a[...,3] < 8] = 90; Image.fromarray(a).save(sys.argv[1], quality=88, exact=True)
