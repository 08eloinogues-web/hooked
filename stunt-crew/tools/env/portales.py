"""Dónde está cada portal de vecinos de Villagrís y hacia dónde mira: las casas de la gente.   uso: portales.py <world.json>"""
import sys, json, math, numpy as np, random
import fachadas, ciudad as W
L = []; orig = fachadas.portal
def portal(k, x, *a, **q):
    p = k.R@np.array((x,-.05,0.))+k.T; d = k.R@np.array((0,-1.,0)); L.append([round(float(p[0]),2), round(float(-p[1]),2), round(math.atan2(d[0],-d[1]),3)]); return orig(k,x,*a,**q)
fachadas.portal = portal
for m in list(sys.modules.values()):
    if getattr(m,'portal',None) is orig: m.portal = portal
W.LIVE = []; W.BAKED = []; W.build(); F = sys.argv[1]; d = json.load(open(F)); igual = all(W.MARKS[k] == v for k, v in d['puntos'].items()); print(len(L), 'portales; mismo pueblo:', igual)
d['plano']['portales'] = L; json.dump(d, open(F,'w'), separators=(',',':'))
