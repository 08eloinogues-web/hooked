"""Combines the bake stages into shippable assets. usage: pack.py <bake_dir> <char_dir> <assets_out> <gltfpack>"""
import sys, os, json, subprocess, shutil, numpy as np; sys.path.insert(0, os.path.dirname(__file__))
import glb
from PIL import Image
B, C, OUT, GP = sys.argv[1:5]; os.makedirs(OUT, exist_ok=True); meta = json.load(open(B+'/world.json'))
os.environ.setdefault('OPENCV_IO_ENABLE_OPENEXR','1')
def denoise(a):
    import pyoidn; return pyoidn.denoise(np.ascontiguousarray(a, 'f4'), hdr=True, filter_type='RTLightmap')
# lightmap: sqrt-encoded so the dark end keeps its precision
if os.path.exists(B+'/lm_a.npy'):
    L = np.load(B+'/lm_a.npy').astype('f4')
    if os.path.exists(B+'/lm_b.npy'): L = L+np.load(B+'/lm_b.npy').astype('f4')
    try: L = denoise(L)
    except Exception as e: print('denoiser unavailable, using a raw bake:', e)
    s = float(np.percentile(L.max(-1), 99.6)); meta['lightScale'] = s; im = np.sqrt(np.clip(L/s, 0, 1))[::-1]; Image.fromarray((im*255+.5).astype('u1')).save(OUT+'/lightmap.webp', quality=86, method=5); print('lightmap', L.shape, 'scale', s, 'mean', L.mean())
g = np.load(B+'/geo.npz')
if os.path.exists(B+'/lm_a.npy'):    # coarse floor irradiance (1 m cells): tells moving objects how bright their surroundings are
    bx, by, bw, bd = meta.get('bounds', (-26,-17,52,34)); P, T, F = (g[f"lm__{meta.get('ground','floor')}|"+a] for a in ('POSITION','TEXCOORD_1','F')); lum = L@np.array([.3,.59,.11],'f4'); H, Wd = lum.shape; grid = np.full((bd,bw), np.nan)
    P3 = P if np.ptp(P[:,1]) < 1 else np.stack([P[:,0],P[:,2],-P[:,1]],1)
    for t in F.reshape(-1,3):
        a, b, c = P3[t][:,[0,2]]; den = (b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(den) < 1e-9: continue
        lo, hi = np.floor(np.minimum(np.minimum(a,b),c)-[bx,-by-bd]-.5).astype(int), np.ceil(np.maximum(np.maximum(a,b),c)-[bx,-by-bd]-.5).astype(int)
        for j in range(max(lo[1],0), min(hi[1],bd-1)+1):
            for i in range(max(lo[0],0), min(hi[0],bw-1)+1):
                q = (i+.5+bx, j+.5-by-bd); u = ((b[1]-c[1])*(q[0]-c[0])+(c[0]-b[0])*(q[1]-c[1]))/den; v = ((c[1]-a[1])*(q[0]-c[0])+(a[0]-c[0])*(q[1]-c[1]))/den; w = 1-u-v
                if min(u,v,w) < -1e-6: continue
                uv = T[t[0]]*u+T[t[1]]*v+T[t[2]]*w; y = int((1-uv[1])*H); x = int(uv[0]*Wd); grid[j,i] = lum[max(y-3,0):y+4, max(x-3,0):x+4].mean()
    m = np.nanmedian(grid); grid = np.where(np.isnan(grid) | (grid < .12*m), m*.8, grid); meta['ambient'] = [round(float(x/m),3) for x in grid.ravel()]; print('ambient grid', grid.min()/m, grid.max()/m)
names = sorted({k.split('|')[0] for k in g.files}); vc = np.load(B+'/vc.npz') if os.path.exists(B+'/vc.npz') else None
if vc is not None: vs = float(np.percentile(np.concatenate([vc[n].max(-1) for n in vc.files]), 99.8)); meta['vertexScale'] = vs; print('vertex scale', vs)
M = []
for n in names:
    at = {a: g[f'{n}|{a}'] for a in ('POSITION','NORMAL','TEXCOORD_0','TEXCOORD_1') if f'{n}|{a}' in g.files}
    if n.startswith('vc__') and vc is not None and n in vc.files: at['COLOR_0'] = np.concatenate([np.sqrt(np.clip(vc[n]/vs, 0, 1)), np.ones((len(vc[n]),1))], 1)
    M.append((n, n, at, g[f'{n}|F']))
glb.write(B+'/studio_raw.glb', M)
def gp(i, o, *x): subprocess.check_call([GP, '-i', i, '-o', o, '-cc', '-kv', '-km', '-kn', '-vtf', *x]); print(o, os.path.getsize(o)//1024, 'KB')
gp(B+'/studio_raw.glb', OUT+'/studio.glb', '-vp', '16', '-vn', '10', '-vc', '12'); C != '-' and os.path.exists(B+'/props.glb') and gp(B+'/props.glb', OUT+'/props.glb', '-vp', '16', '-vn', '10'); C != '-' and gp(C+'/crew.glb', OUT+'/crew.glb', '-vp', '16', '-vn', '10')
C != '-' and os.makedirs(OUT+'/crew', exist_ok=True); C != '-' and [shutil.copy(f'{C}/{f}', OUT+'/crew/'+f) for f in os.listdir(C) if not f.endswith('.glb')]
import bpy     # EXR -> Radiance HDR
if os.path.exists(B+'/probe.exr'):
    im = bpy.data.images.load(B+'/probe.exr'); w, h = im.size; a = np.empty(w*h*4,'f4'); im.pixels.foreach_get(a); a = np.clip(a.reshape(h,w,4)[::-1,:,:3], 0, 60)
    m = a.max(-1); e = np.where(m > 1e-9, np.floor(np.log2(np.maximum(m,1e-9)))+1, 0); r = np.zeros((h,w,4),'u1'); r[...,:3] = np.clip(a/2.0**(e-8)[...,None],0,255); r[...,3] = np.where(m > 1e-9, e+128, 0); open(OUT+'/probe.hdr','wb').write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n' % (h,w)+r.tobytes())
json.dump(meta, open(OUT+'/world.json','w'), separators=(',',':'))
