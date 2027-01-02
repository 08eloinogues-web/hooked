"""Saca de las estanterías del pueblo dónde está la cara de delante de cada caja, lata y bote, para ponerles etiqueta en el juego.
uso: etiquetas.py <salida.json>   (no toca la geometría ni pide hornear de nuevo; la luz la rellena el juego la primera vez)"""
import sys, os, json, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.environ['SET'] = 'ciudad'
import numpy as np, ciudad, kit
SAL = []; viejo = ciudad.estanteria; ESTADO = {'on': None}
def graba(k, clase, c, s):
    p = k.R@np.array(c, float)+k.T; f = k.R@np.array((0., -1., 0.)); SAL.append([clase]+[round(float(v), 4) for v in (p[0], p[2], -p[1], f[0], -f[1], *s)])
def estanteria(k, x, y, L, rz, rnd, kinds, hh=2.1, dep=.4):
    """Repite las tiradas del azar de la de verdad, apuntando cada pieza en vez de construirla."""
    q = random.Random(); q.setstate(rnd.getstate())
    with k.at(x, y, 0, rz):
        for j in range(5):
            z = .1+j*(hh-.15)/4.4; x0 = -L/2+.12
            while x0 < L/2-.14:
                t = q.choice(kinds); s = q.uniform(.14, .24); h = q.uniform(.14, .3)
                if t == 'lata': q.choice(range(6)); graba(k, 1, (x0+s/2, -.03, z+.015+h*.4), (s*.42, h*.8))
                elif t == 'caja': q.choice(range(6)); graba(k, 0, (x0+s/2, -.14, z+.015+h/2), (s, h))
                elif t == 'bote': q.choice(range(4)); graba(k, 2, (x0+s/2, -.02, z+.015+h*.25), (s*.4, h*.5))
                x0 += s+q.uniform(.02, .12)
    viejo(k, x, y, L, rz, rnd, kinds, hh, dep); assert q.getstate() == rnd.getstate(), 'las tiradas no coinciden'
import importlib
for m in list(sys.modules.values()):
    if getattr(m, 'estanteria', None) is viejo: m.estanteria = estanteria
ciudad.build(); json.dump(SAL, open(sys.argv[1], 'w'), separators=(',', ':')); print(len(SAL), 'etiquetas')
