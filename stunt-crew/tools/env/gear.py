"""Todo lo que se toca: máquinas, género, envases, herramientas y muebles.
usage: gear.py <out.glb>. Each kit is modelled about the origin noted beside it. Blender axes; -y is the front."""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(__file__))
import numpy as np, glb, car
from kit import Kit, rotx, roty, rotz, smooth, norm
from warehouse import tyre
G = dict(tern=(512,0,512,160), halv=(512,160,512,160), nord=(512,320,512,160), volt=(512,480,160,160), seven=(0,512,300,300), pier=(0,812,300,120), northgate=(940,1460,900,220), sevende=(812,640,212,212),
  nopasar=(1010,1870,1030,84), turba=(1040,140,440,210), sob_r=(1040,360,240,300), sob_e=(1290,360,240,300), sob_d=(1540,360,240,300), placa_d=(0,1040,400,240), placa_p=(420,1040,400,240), aviso=(840,1040,240,240), t_cor=(1100,1040,240,56), t_sel=(1100,1110,240,56), t_res=(1100,1180,240,56),
  rom0=(1400,1700,150,150), rom1=(1560,1700,150,150), rom2=(1720,1700,150,150), rom3=(1880,1700,150,150),
  **{'pre_'+p: (i%3*300, 1300+i//3*200, 288, 192) for i, p in enumerate(('rescoldo','escarcha','duermevela','bruma','oxido','cobalto','noctis','ambar','glaciar'))},
  **{'pre_'+p: (1100+i*300, 1250, 288, 192) for i, p in enumerate(('brea','laca','bronce'))})
A = 2048                                                         # atlas size in pixels
GR = {n: ((x+1)/A, 1-(y+h-1)/A, (x+w-1)/A, 1-(y+1)/A, h/w) for n,(x,y,w,h) in G.items()}
def label(k, name, c, w, u=(1,0,0), v=(0,0,1), off=.003):
    r = GR[name]; u, v = norm(u), norm(v); h = w*r[4]; o = np.array(c, float)-u*w/2-v*h/2+np.cross(u,v)*off; k.sheet('decal2', o, u*w, v*h, 1, 1, uv=r[:4], grp='vc')

def gear():
    out = {}; rnd = random.Random(4)
    def new(n): k = out[n] = Kit(); k.seg = 9; return k
    import coches; k = new('rueda'); k.push((0,0,0),rz=math.pi); coches.rueda(k,'diez',.33,.21); k.pop()   # la misma rueda que llevan los coches, vista hacia fuera
    import work; work.add(out, new, label); import organ; organ.add(out, new, label); import mundo; mundo.add(out, new, label); import plantas; plantas.add(out, new, label); import muebles; muebles.add(new, label); import oficios; oficios.add(out, new, label); import resina; resina.add(out, new, label); return out

if __name__ == '__main__':
    P = [(f'{n}__{m}', m, dict(POSITION=np.concatenate(b.v), NORMAL=np.concatenate(b.n), TEXCOORD_0=np.concatenate(b.uv)), b.f) for n, k in gear().items() for (g, m), b in k.bufs.items()]
    glb.write(sys.argv[1], P); print({n: k.tri_count() for n, k in gear().items()})
