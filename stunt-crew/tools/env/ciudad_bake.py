"""Hornea Villagrís. uso: ciudad_bake.py <modo> <carpeta> [tamaño] [muestras]
  geo: mallas por celdas, colisiones y puntos con nombre;  cielo | faroles: luz de cada una;  foto: vistas de control;  junta <assets> <gltfpack>"""
import sys, os, json, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.environ['SET'] = 'ciudad'
import numpy as np
mode, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); t0 = time.time()
CELL = 46.0
if mode == 'junta':
    import glb, subprocess; from PIL import Image; OUT, GP = sys.argv[3], sys.argv[4]; os.makedirs(OUT, exist_ok=True); meta = json.load(open(out+'/world.json')); import pyoidn
    LM = {}
    for q in ('cielo','faroles'):
        L = np.load(f'{out}/lm_{q}.npy').astype('f4'); L = pyoidn.denoise(np.ascontiguousarray(L), hdr=True, filter_type='RTLightmap').mean(-1); LM[q] = L; im = np.sqrt(np.clip(L/1.8,0,1))[::-1]; Image.fromarray((im*255+.5).astype('u1')).convert('RGB').save(f'{OUT}/{q}.webp', quality=80, method=5); print(q, L.mean(), np.percentile(L,99.5))
    g = np.load(out+'/geo.npz'); names = sorted({k.split('|')[0] for k in g.files}); V = {q: np.load(f'{out}/vc_{q}.npz') for q in LM}
    # cuánta luz hay a ras de suelo, por metros: para la gente
    bx,by,bw,bd = meta['bounds']; grid = {q: np.full((bd,bw),np.nan) for q in LM}
    for n in ('calzada','baldosa','adoquin','cemento','baldosa_bar','wood_floor'):
        P, T, F = (g[f'lm__{n}|{a}'] for a in ('POSITION','TEXCOORD_1','F')); H = LM['cielo'].shape[0]
        for t in F.reshape(-1,3):
            a, b, c = P[t][:,:2]; den = (b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(den) < 1e-9 or P[t][:,2].max() > 1: continue
            lo = np.floor(np.minimum(np.minimum(a,b),c)-[bx,by]).astype(int); hi = np.ceil(np.maximum(np.maximum(a,b),c)-[bx,by]).astype(int)
            for j in range(max(lo[1],0),min(hi[1],bd-1)+1):
                for i in range(max(lo[0],0),min(hi[0],bw-1)+1):
                    x, y = i+.5+bx, j+.5+by; u = ((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den; v = ((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den; w = 1-u-v
                    if min(u,v,w) < -1e-6: continue
                    uv = T[t[0]]*u+T[t[1]]*v+T[t[2]]*w; yy = int((1-uv[1])*H); xx = int(uv[0]*H)
                    for q in LM: grid[q][j,i] = LM[q][max(yy-2,0):yy+3,max(xx-2,0):xx+3].mean()
    for q in LM: G = np.where(np.isnan(grid[q]),.3,grid[q]); meta['luz_'+q] = [round(float(x),2) for x in G.ravel()]
    # las hojas: una carta por cada cuatro vértices, con su trozo de lámina
    import ciudad as W, kit; r = W.RR['fronda']; q = len(g['vc__fronda|TEXCOORD_0'])//4; g = {k_: g[k_] for k_ in g.files}; g['vc__fronda|TEXCOORD_0'] = np.tile(np.array([(r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3])]),(q,1))
    W.build(); t = kit.Kit(); t.seg = 2.4; W.traseras(t); extra = {}; wall = {q_: float(np.median(LM[q_][LM[q_] > .02])) for q_ in LM}; print('luz de pared', wall)
    for (gr, m), b in t.bufs.items(): P = np.concatenate(b.v); c0 = np.array([np.sqrt(min(1,wall[q_]*x/1.8)) for q_, x in (('cielo',.95),('faroles',.6))]); c = np.tile(np.r_[c0,0,1],(len(P),1)); c[:,0] *= np.clip(.62+P[:,2]*.045,.6,1); extra[f'{gr}__{m}'] = (dict(POSITION=P,NORMAL=np.concatenate(b.n),TEXCOORD_0=np.concatenate(b.uv),COLOR_0=c),glb.tris(b.f))
    M = []
    for n in names:
        at = {a: g[f'{n}|{a}'] for a in ('POSITION','NORMAL','TEXCOORD_0','TEXCOORD_1') if f'{n}|{a}' in g}; F = g[f'{n}|F']; grp = n.split('__')[0]
        if grp in ('vc','dt') and n in V['cielo'].files: at['COLOR_0'] = np.stack([np.sqrt(np.clip(V[q][n].mean(-1)/1.8,0,1)) for q in ('cielo','faroles')]+[np.zeros(len(at['POSITION'])),np.ones(len(at['POSITION']))],1)
        if n in extra: X, XF = extra.pop(n); lo = len(at['POSITION']); at = {a: np.concatenate([at[a],X[a]]) for a in at if a in X}; F = np.concatenate([np.asarray(F).reshape(-1,3),np.asarray(XF).reshape(-1,3)+lo])
        c = at['POSITION'][F].mean(1); far = np.abs(c-[-2,0,0])[:,:2].max(1) > 125; cell = (np.floor((c[:,0]+112)/CELL)*100+np.floor((c[:,1]+92)/CELL)).astype(int); cell[far] = 9999
        for q in np.unique(cell):
            f = F[cell == q]; u, inv = np.unique(f, return_inverse=True); M.append((f'{n}__{q}', n, {a: v[u] for a, v in at.items()}, inv.reshape(-1,3)))
    print('sueltos', [(k_,len(v[1])) for k_, v in extra.items()]); [M.append((f'{k_}__0',k_,*v)) for k_, v in extra.items()]
    glb.write(out+'/raw.glb', M); print('mallas', len(M)); subprocess.check_call([GP,'-i',out+'/raw.glb','-o',OUT+'/pueblo.glb','-cc','-kv','-km','-kn','-vtf','-vpf','-vn','8','-vc','8']); json.dump(meta, open(OUT+'/world.json','w'), separators=(',',':'))
    for f in os.listdir(OUT): print(f, os.path.getsize(OUT+'/'+f)//1024, 'KB')
    sys.exit()
import bpy, ciudad as W, scene as S, kit, glb, mathutils
if mode == 'sonda': sys.argv[3:] = ['1024','48']
size = int(sys.argv[3]) if len(sys.argv) > 3 else 4096; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 32; W.LIVE = []; W.BAKED = []; k = W.build(); S.ALB.update(W.ALB); S.EMI.update(emis_int=((1,.85,.65),6), emis_farola=((1,.75,.45),12)); S.SKIP.update(('agua','fronda'))
if mode == 'geo':
    dens, pk = kit.pack(k.charts, size); D = {}
    for (g, m), b in k.bufs.items():
        n = f'{g}__{m}'; D.update({f'{n}|POSITION': np.concatenate(b.v), f'{n}|NORMAL': np.concatenate(b.n), f'{n}|TEXCOORD_0': np.concatenate(b.uv), f'{n}|F': glb.tris(b.f)})
        if g == 'lm':
            L = np.concatenate(b.l); uv = np.zeros((len(L),2))
            for i in range(len(L)): x,y,w,h,r = pk[int(L[i,0])]; a,c = L[i,1:]; a,c = (c,a) if r else (a,c); uv[i] = ((x+.5+a*(w-1))/size, 1-(y+.5+c*(h-1))/size)
            D[f'{n}|TEXCOORD_1'] = uv
    np.savez(out+'/geo.npz', **D); A = np.array([[1,0,0],[0,0,1],[0,-1,0.0]]); cols = []
    for c in k.cols: q = mathutils.Matrix((A@np.array(c['R'])@A.T).tolist()).to_quaternion(); h = c['h']; p = A@np.array(c['p']); cols.append(dict(p=[round(float(x),3) for x in p], h=[round(h[0],3),round(h[2],3),round(h[1],3)], q=[round(x,5) for x in (q.x,q.y,q.z,q.w)]))
    json.dump(dict(colliders=cols, bounds=W.BOUNDS, puntos=W.MARKS, farolas=[[round(float(a),2),round(float(c),2),round(float(-b),2)] for a,b,c in W.LAMPS]), open(out+'/world.json','w')); print('geo', round(dens,1), 'texeles/m', round(time.time()-t0)); sys.exit()
sc, objs, lights, dens = S.make(k, size); sc.cycles.samples = spp; sc.cycles.use_denoising = False; bg = sc.world.node_tree.nodes['Background']; sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3; sc.cycles.use_adaptive_sampling = False
def lamp(kind, p, e, c, **q): d = bpy.data.lights.new('l', kind); d.energy = e; d.color = c; o = bpy.data.objects.new('l', d); o.location = p; sc.collection.objects.link(o); [setattr(d,a,v) for a,v in q.items()]; return o
for p, _, w in W.INT: lamp('AREA', p, 135, (1,1,1), shape='RECTANGLE', size=1.6, size_y=.5)
night = mode == 'faroles'
if night: [lamp('POINT' if p[2] < 9 else 'SPOT', p, W.LAMP_W if p[2] < 9 else 14000, (1,1,1), shadow_soft_size=.12, **({} if p[2] < 9 else dict(spot_size=1.9,spot_blend=.8))) for p in W.LAMPS]; bg.inputs[1].default_value = 0
else: bg.inputs[0].default_value = (1,1,1,1); bg.inputs[1].default_value = 1.0
if mode == 'foto':
    sc.cycles.use_denoising = True; sun = lamp('SUN',(0,0,50),3.2,(1,.93,.8)); sun.rotation_euler = (.75,.2,.9); bg.inputs[0].default_value = (.5,.66,.95,1)
    for n,(p,l,f) in dict(casa=((-62,12,1.7),(-78,-3,3),70), plaza=((-30,16,1.7),(5,38,4),75), muelle=((-60,-58,1.7),(10,-74,4),75), alta=((38,8,1.7),(66,18,4),75), aire=((-120,-120,95),(0,0,0),55), tienda=((-62.0,2.6,1.65),(-57.5,-5,1.1),85), bar=((-75.6,17.6,1.65),(-79,24,1.1),85), tiro=((46,2.4,1.7),(43,-16,1.3),80), taller=((-24.5,9,1.8),(-28,-9,1.5),75)).items():
        if len(sys.argv) > 5 and n not in sys.argv[5:]: continue
        S.camera(sc,p,l,f); sc.render.filepath = f'{out}/{n}.png'; bpy.ops.render.render(write_still=True)
    sys.exit()
if mode == 'sonda':
    for n,w0 in (('dia',1),('noche',0)):
        nt = sc.world.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); ramp = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'],sx.inputs[0]); nt.links.new(sx.outputs[2],ramp.inputs[0]); nt.links.new(ramp.outputs[0],bg.inputs[0]); e = ramp.color_ramp.elements; e[0].color, e[1].color = (((.72,.74,.74,1),(.2,.36,.72,1)) if w0 else ((.05,.045,.05,1),(.008,.013,.03,1))); e[1].position = .5; bg.inputs[1].default_value = 1
        if w0: L = lamp('SUN',(0,0,50),3.0,(1,.93,.8)); L.rotation_euler = (.75,.2,.9)
        else: L.data.energy = 0; [lamp('POINT',p,W.LAMP_W,(1,.72,.42),shadow_soft_size=.2) for p in W.LAMPS if math.hypot(p[0]+5,p[1]-20) < 60 and p[2] < 9]
        c = S.camera(sc,(-8,14,2.4),(-8,30,2.4),90,(512,256)); c.data.type = 'PANO'; c.data.panorama_type = 'EQUIRECTANGULAR'; c.rotation_euler = (math.pi/2,0,-math.pi/2); sc.cycles.use_denoising = True; f = sc.render.image_settings; f.file_format = 'HDR'; f.color_mode = 'RGB'; sc.render.filepath = f'{out}/{n}.hdr'; bpy.ops.render.render(write_still=True)
    sys.exit()
def select(obs): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]
img = bpy.data.images.new('lm', size, size, float_buffer=True, alpha=False); obs = [o for (g,m), o in objs.items() if g == 'lm']
for o in obs: nt = o.data.materials[0].node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n; o.data.uv_layers.active = o.data.uv_layers['UV1']; o.data.uv_layers['UV1'].active_render = True
select(obs); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT','INDIRECT'}, margin=3, margin_type='EXTEND', use_clear=True); a = np.empty(size*size*4,'f'); img.pixels.foreach_get(a); np.save(f'{out}/lm_{mode}.npy', a.reshape(size,size,4)[...,:3].astype('f2')); print('lm', round(time.time()-t0), flush=True)
obs = [o for (g,m), o in objs.items() if g in ('vc','dt') and m not in S.EMI and m not in S.SKIP and m not in ('lejos','monte','ventana')]; res = {}
for o in obs: at = o.data.color_attributes.new('L','FLOAT_COLOR','POINT'); o.data.color_attributes.active_color = at
select(obs); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT','INDIRECT'}, target='VERTEX_COLORS')
for o in obs: at = o.data.color_attributes['L']; a = np.empty(len(at.data)*4,'f'); at.data.foreach_get('color', a); res[o.name] = a.reshape(-1,4)[:,:3].copy()
np.savez(f'{out}/vc_{mode}.npz', **res); print(mode, 'hecho', round(time.time()-t0), 's')
