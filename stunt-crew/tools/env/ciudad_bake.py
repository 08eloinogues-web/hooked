"""Hornea Villagrís. uso: ciudad_bake.py <modo> <carpeta> [tamaño] [muestras]
  geo: mallas por celdas, colisiones y puntos con nombre;  cielo | faroles: luz de cada una;  foto: vistas de control;  junta <assets> <gltfpack>"""
import sys, os, json, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.environ['SET'] = 'ciudad'
import numpy as np
mode, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); t0 = time.time()
CELL = 46.0
if mode == 'junta':
    import glb, subprocess; from PIL import Image; OUT, GP = sys.argv[3], sys.argv[4]; os.makedirs(OUT, exist_ok=True); meta = json.load(open(out+'/world.json')); import pyoidn
    LM = {}
    def tapado(H):
        """Texels del suelo que quedaron bajo grietas y manchas: al hornear no son transparentes y les quitan la luz."""
        from PIL import ImageDraw; g = np.load(out+'/geo.npz'); P, F = g['vc__pintura|POSITION'], g['vc__pintura|F'].reshape(-1,3); Q = [P[f][:,:2] for f in F if P[f][:,2].max() < .06]; M_ = Image.new('L',(H,H),0); D = ImageDraw.Draw(M_)
        for n in ('calzada','baldosa','adoquin','cemento'):
            V_, T_, G_ = (g[f'lm__{n}|{a}'] for a in ('POSITION','TEXCOORD_1','F')); G_ = G_.reshape(-1,3); A = V_[G_]; lo, hi = A[:,:,:2].min(1), A[:,:,:2].max(1); llano = A[:,:,2].max(1) < .3
            for q in Q:
                for t in np.nonzero(llano&(lo[:,0]<q[:,0].max())&(hi[:,0]>q[:,0].min())&(lo[:,1]<q[:,1].max())&(hi[:,1]>q[:,1].min()))[0]:
                    a, b, c = A[t][:,:2]; B = np.array([b-a,c-a]).T
                    if abs(np.linalg.det(B)) < 1e-9: continue
                    poly = [np.array(p) for p in q]                          # recorta la mancha con el triángulo del suelo
                    for i in range(3):
                        u, v, w = (a,b,c)[i], (a,b,c)[(i+1)%3], (a,b,c)[(i+2)%3]; nn = np.array([-(v-u)[1],(v-u)[0]]); nn = nn*np.sign(nn@(w-u)); N_ = []
                        for j in range(len(poly)):
                            p0, p1 = poly[j], poly[(j+1)%len(poly)]; d0, d1 = nn@(p0-u), nn@(p1-u)
                            if d0 >= 0: N_.append(p0)
                            if d0*d1 < 0: N_.append(p0+(p1-p0)*d0/(d0-d1))
                        poly = N_
                        if len(poly) < 3: break
                    if len(poly) < 3: continue
                    U = T_[G_[t]]; k_ = np.linalg.solve(B,(np.array(poly)-a).T).T; uv = U[0]+k_[:,:1]*(U[1]-U[0])+k_[:,1:]*(U[2]-U[0]); D.polygon([(float(x*H),float((1-y)*H)) for x,y in uv],fill=255,outline=255)
        m = np.array(M_) > 0
        for _ in range(3): m[1:-1,1:-1] |= m[:-2,1:-1]|m[2:,1:-1]|m[1:-1,:-2]|m[1:-1,2:]
        return m
    def rellena(L, m):
        """Extiende la luz de alrededor hacia dentro de los huecos, por niveles."""
        w = (~m).astype('f4'); pir = [(L*w[...,None],w)]
        while pir[-1][1].shape[0] > 32: a, b = pir[-1]; h = a.shape[0]//2; pir.append((a.reshape(h,2,h,2,-1).mean((1,3)),b.reshape(h,2,h,2).mean((1,3))))
        r = pir[-1][0]/np.maximum(pir[-1][1],1e-6)[...,None]
        for a, b in pir[-2::-1]: r = np.repeat(np.repeat(r,2,0),2,1); r = (np.roll(r,1,0)+np.roll(r,-1,0)+np.roll(r,1,1)+np.roll(r,-1,1)+2*r)/6; q = np.minimum(b,1)[...,None]; r = np.where(q > .5, a/np.maximum(b,1e-6)[...,None], r)
        return np.where(m[...,None],r,L).astype('f4')
    HUECO = None
    for q in ('cielo','faroles'):
        L = np.load(f'{out}/lm_{q}.npy').astype('f4'); HUECO = tapado(L.shape[0]) if HUECO is None else HUECO; print('tapado', HUECO.mean()); L = rellena(L,HUECO); L = pyoidn.denoise(np.ascontiguousarray(L), hdr=True, filter_type='RTLightmap').mean(-1); LM[q] = L; im = np.sqrt(np.clip(L/1.8,0,1))[::-1]; Image.fromarray((im*255+.5).astype('u1')).convert('RGB').save(f'{OUT}/{q}.webp', quality=80, method=5); print(q, L.mean(), np.percentile(L,99.5))
    g = np.load(out+'/geo.npz'); names = sorted({k.split('|')[0] for k in g.files}); V = {q: np.load(f'{out}/vc_{q}.npz') for q in LM}
    # cuánta luz hay a ras de suelo, por metros: para la gente
    bx,by,bw,bd = meta['bounds']; grid = {q: np.full((bd,bw),np.nan) for q in LM}
    for n in ('calzada','baldosa','adoquin','cemento','cesped','baldosa_bar','wood_floor'):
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
    import ciudad as W, kit; g = {k_: g[k_] for k_ in g.files}
    W.build(); t = kit.Kit(); t.seg = 2.4; W.traseras(t); extra = {}; wall = {q_: float(np.median(LM[q_][LM[q_] > .02])) for q_ in LM}; print('luz de pared', wall)
    for (gr, m), b in t.bufs.items(): P = np.concatenate(b.v); c0 = np.array([np.sqrt(min(1,wall[q_]*x/1.8)) for q_, x in (('cielo',.95),('faroles',.6))]); c = np.tile(np.r_[c0,0,1],(len(P),1)); c[:,0] *= np.clip(.62+P[:,2]*.045,.6,1); extra[f'{gr}__{m}'] = (dict(POSITION=P,NORMAL=np.concatenate(b.n),TEXCOORD_0=np.concatenate(b.uv),COLOR_0=c),glb.tris(b.f))
    LISO = {n.split('__')[1] for n in list(names)+list(extra) if n[:2] in ('vc','dt')}; import re; LISO = sorted(m for m in LISO if not re.match(r'^(emis_|glass|ventana|escaparate|follaje|fronda|agua|decal|pintura|rotulo|line_|lejos|monte|corteza|teja|roof|set_brick|calzada|baldosa|adoquin|cesped|albero|seto|cladding|wood_floor|cemento)',m)); meta['paleta'] = LISO; PAL = {}; print('paleta', len(LISO))
    cas = [];
    for R_, T_, w_, h_, d_, f_, m_ in W.FILAS: q = np.array([R_@np.array(c)+T_ for c in ((0,0,0),(w_,d_,0))]); lo, hi = q.min(0), q.max(0); cas.append([round(float(v),1) for v in (lo[0],-hi[1],hi[0]-lo[0],hi[1]-lo[1])]+[0])
    
    for q in W.locales.PLANO: lo, hi = np.min(q,0), np.max(q,0); cas.append([round(float(v),1) for v in (lo[0],-hi[1],hi[0]-lo[0],hi[1]-lo[1])]+[1])
    cas += [[-33.4,3.4,13.4,13,1],[-17.6,22.9,40.8,20.5,1],[-138.5,20,17,6.6,1],[-137,4.5,17,11,2],[79.2,28.5,3,9,1]]+[[-175.5,-y-14,9.5,12,0] for y in (27,43,-23,-39)]; meta['plano'] = dict(casas=cas, arboles=[[round(x,1),round(-y,1)] for x,y in W.TREES])
    M = []
    def trocea(n, at, F):
        F = np.asarray(F).reshape(-1,3); c = at['POSITION'][F].mean(1); far = (c[:,0] < -214)|(c[:,0] > 124)|(c[:,1] > 84)|(c[:,1] < -92); cell = (np.floor((c[:,0]+214)/CELL)*100+np.floor((c[:,1]+92)/CELL)).astype(int); cell[far] = 9000+(np.floor((np.arctan2(c[far][:,1],c[far][:,0]+45)+math.pi)*8/math.pi)).astype(int)
        for q in np.unique(cell):
            f = F[cell == q]; u, inv = np.unique(f, return_inverse=True); M.append((f'{n}__{q}', n, {a: v[u] for a, v in at.items()}, inv.reshape(-1,3)))
    for n in names:
        at = {a: g[f'{n}|{a}'] for a in ('POSITION','NORMAL','TEXCOORD_0','TEXCOORD_1') if f'{n}|{a}' in g}; F = g[f'{n}|F']; grp = n.split('__')[0]
        if grp in ('vc','dt') and n in V['cielo'].files: at['COLOR_0'] = np.stack([np.sqrt(np.clip(V[q][n].mean(-1)/1.8,0,1)) for q in ('cielo','faroles')]+[np.zeros(len(at['POSITION'])),np.ones(len(at['POSITION']))],1)
        if 'COLOR_0' in at:                                               # vértices metidos en otro volumen: se les da la luz de su alrededor
            P_, N_ = at['POSITION'], at['NORMAL']; ix = np.clip((P_[:,0]-bx).astype(int),0,bw-1); iy = np.clip((P_[:,1]-by).astype(int),0,bd-1)
            for c_, q in enumerate(('cielo','faroles')):
                G_ = np.array(meta['luz_'+q]).reshape(bd,bw)[iy,ix]; suelo = (P_[:,2] < .3) & (N_[:,2] > .7); m_ = np.where(suelo, G_*.85, (.34 if q == 'cielo' else .10)*np.median(LM[q][LM[q] > .02])*(1+.4*N_[:,2])); at['COLOR_0'][:,c_] = np.maximum(at['COLOR_0'][:,c_], np.sqrt(np.clip(m_/1.8,0,1)))
        if n in extra: X, XF = extra.pop(n); lo = len(at['POSITION']); at = {a: np.concatenate([at[a],X[a]]) for a in at if a in X}; F = np.concatenate([np.asarray(F).reshape(-1,3),np.asarray(XF).reshape(-1,3)+lo])
        if grp in ('vc','dt') and n.split('__')[1] in LISO:              # los lisos se juntan: el color va por número
            at['COLOR_0'] = np.array(at['COLOR_0'],float); at['COLOR_0'][:,2] = LISO.index(n.split('__')[1])/255; PAL.setdefault(grp,[]).append((at,np.asarray(F).reshape(-1,3))); continue
        trocea(n,at,F)
    for grp, L_ in PAL.items():
        o = np.cumsum([0]+[len(a_['POSITION']) for a_,_ in L_]); trocea(f'{grp}__pal',{a: np.concatenate([a_[a] for a_,_ in L_]) for a in ('POSITION','NORMAL','TEXCOORD_0','COLOR_0')},np.concatenate([f_+o[i] for i,(_,f_) in enumerate(L_)]))
    for k_ in list(extra): X, XF = extra.pop(k_); trocea(k_,X,XF)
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
    json.dump(dict(colliders=cols, bounds=W.BOUNDS, puntos=W.MARKS, locales=W.locales.LOCS, farolas=[[round(float(a),2),round(float(c),2),round(float(-b),2)] for a,b,c in W.LAMPS]), open(out+'/world.json','w')); print('geo', round(dens,1), 'texeles/m', round(time.time()-t0)); sys.exit()
sc, objs, lights, dens = S.make(k, size); sc.cycles.samples = spp; sc.cycles.use_denoising = False; bg = sc.world.node_tree.nodes['Background']; sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3; sc.cycles.use_adaptive_sampling = False
def lamp(kind, p, e, c, **q): d = bpy.data.lights.new('l', kind); d.energy = e; d.color = c; o = bpy.data.objects.new('l', d); o.location = p; sc.collection.objects.link(o); [setattr(d,a,v) for a,v in q.items()]; return o
for p, _, w in W.INT: lamp('AREA', p, 135, (1,1,1), shape='RECTANGLE', size=1.6, size_y=.5)
night = mode == 'faroles'
if night: [lamp('POINT' if p[2] < 9 else 'SPOT', p, W.LAMP_W if p[2] < 9 else 14000, (1,1,1), shadow_soft_size=.12, **({} if p[2] < 9 else dict(spot_size=1.9,spot_blend=.8))) for p in W.LAMPS]; bg.inputs[1].default_value = 0
else: bg.inputs[0].default_value = (1,1,1,1); bg.inputs[1].default_value = 1.0
if mode == 'foto':
    sc.cycles.use_denoising = True; sun = lamp('SUN',(0,0,50),3.2,(1,.93,.8)); sun.rotation_euler = (.75,.2,.9); bg.inputs[0].default_value = (.5,.66,.95,1)
    for n,(p,l,f) in dict(casa=((-62,12,1.7),(-78,-3,3),70), plaza=((-30,16,1.7),(5,38,4),75), muelle=((-60,-58,1.7),(10,-74,4),75), alta=((38,8,1.7),(66,18,4),75), aire=((-120,-120,95),(0,0,0),55), tienda=((-62.0,2.6,1.65),(-57.5,-5,1.1),85), bar=((-75.6,17.6,1.65),(-79,24,1.1),85), glorieta=((-122,-1,7),(-156,14,1),70), gaso=((-150,-24,1.7+6),(-126,-10,2),70), parque=((-140,22,3),(-126,42,1),75), afueras=((-150,52,2.2),(-164,34,2),75), oeste=((-250,-60,70),(-130,10,0),55), calle=((-60,7.4,1.75),(-88,14,4),75), calle2=((52,60.5,1.75),(80,66,5),75), bloques=((-104,-55,1.75),(-130,-44,6),75), zapa=((-93,40,1.75),(-101,60,5),75), tiro=((46,2.4,1.7),(43,-16,1.3),80), taller=((-24.5,9,1.8),(-28,-9,1.5),75), expo=((55,-33,1.7),(50,-15,2.0),80), poli=((-3,-3,3.2),(-14,-16,1.5),85), poli2=((2,-4,3.0),(16,-15,1.5),80), gar=((-38,-31,3.2),(-24,-24,1),85), gar2=((-34,-25,3),(-27,-37,1),85), este=((60,-81,1.7),(61,-65,2),85), astil=((-43,-81,1.7),(-42,-65,2),85), olmeda=((-188,12,1.7),(-196,-2,1.5),85), inv=((-192,8,1.7),(-195,22,1.5),85), villa=((-151,-44,1.9),(-168,-48,2),85), ropa=((78,8,1.7),(79.5,22,1.8),85), cult=((54,11,1.7),(56.5,-8,1.5),80), emp=((-74,-52,1.7),(-73.5,-34,1.5),85)).items():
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
