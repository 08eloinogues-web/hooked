"""Printed graphics for the gear and the port. usage: gear_atlas.py <out.webp> <font.ttf>"""
import sys, numpy as np; from PIL import Image, ImageDraw, ImageFont
import os; sys.path.insert(0, os.path.dirname(__file__)); from gear import G
A = Image.new('RGBA',(1024,1024),(0,0,0,0)); d = ImageDraw.Draw(A); PAPER, INK, ACC = (226,221,210,255), (22,22,23,255), (206,62,28,255)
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
a = np.asarray(A).copy(); a[...,:3][a[...,3] < 8] = 90; Image.fromarray(a).save(sys.argv[1], quality=88, exact=True)
