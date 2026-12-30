"""Bakes lighting and exports the runtime assets.
usage: bake.py <mode> <out> [size] [spp]   mode: geo | lm_a | lm_b | vc | probe
  geo    geometry-only GLBs + colliders + lights (fast, for iterating on the game)
  lm_a   lightmap from the baked lights (direct + bounce); lm_b: bounce of the live lights only
  vc     per-vertex light for props and structure;  probe: reflection equirect
Each stage writes raw .npy into <out>; pack.py combines them."""
import sys, os, json, math, time; sys.path.insert(0, os.path.dirname(__file__))
import bpy, numpy as np
import scene as S, glb; W = S.W
mode, out = sys.argv[1], sys.argv[2]; size = int(sys.argv[3]) if len(sys.argv) > 3 else 4096; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 32
os.makedirs(out, exist_ok=True); t0 = time.time(); k = W.build()
if mode == 'geo':
    import kit; dens, pk = kit.pack(k.charts, size); ms = []
    for (g, m), b in k.bufs.items():
        at = dict(POSITION=np.concatenate(b.v), NORMAL=np.concatenate(b.n), TEXCOORD_0=np.concatenate(b.uv))
        if g == 'lm':
            L = np.concatenate(b.l); uv = np.zeros((len(L),2))
            for i in range(len(L)):
                x,y,w,h,r = pk[int(L[i,0])]; a,c = L[i,1:]; a,c = (c,a) if r else (a,c); uv[i] = ((x+.5+a*(w-1))/size, 1-(y+.5+c*(h-1))/size)
            at['TEXCOORD_1'] = uv
        ms.append((f'{g}__{m}', m, at, b.f))
    np.savez(out+'/geo.npz', **{f'{n}|{a}': v for n, m, at, f in ms for a, v in at.items()}, **{f'{n}|F': glb.tris(f) for n, m, at, f in ms})
    P = []
    import gear; dyn = {**W.dynamic_props(), **gear.gear()} if hasattr(W, 'dynamic_props') else {}
    for n, kk in dyn.items():
        for (g, m), b in kk.bufs.items(): P.append((f'{n}__{m}', m, dict(POSITION=np.concatenate(b.v), NORMAL=np.concatenate(b.n), TEXCOORD_0=np.concatenate(b.uv)), b.f))
    if P: glb.write(out+'/props.glb', P)
    A = np.array([[1,0,0],[0,0,1],[0,-1,0.0]])    # Blender -> three axes
    import mathutils
    cols = []
    for c in k.cols:
        R = A @ np.array(c['R']) @ A.T; q = mathutils.Matrix(R.tolist()).to_quaternion(); h = c['h']; p = A @ np.array(c['p'])
        cols.append(dict(p=[round(float(x),4) for x in p], h=[round(h[0],4), round(h[2],4), round(h[1],4)], q=[round(x,5) for x in (q.x,q.y,q.z,q.w)], **({'tag': c['tag']} if c['tag'] else {})))
    L = []
    for l in W.LIVE:
        d = {'type': l['type'].lower(), 'color': l['color']}
        if l['type'] == 'SUN': d.update(dir=(A@np.array(l['dir'])).tolist(), intensity=l['energy'])
        else: d.update(pos=(A@np.array(l['pos'])).tolist(), aim=(A@np.array(l['aim'])).tolist(), intensity=l['energy']/(4*math.pi), angle=l['size'], penumbra=l['blend'])
        L.append(d)
    json.dump(dict(colliders=cols, lights=L, ground=getattr(W, 'GROUND', 'floor'), bounds=getattr(W, 'BOUNDS', (-26,-17,52,34))), open(out+'/world.json','w'), separators=(',',':')); print('geo done', time.time()-t0); sys.exit()
sc, objs, lights, dens = S.make(k, size); sc.cycles.samples = spp; sc.cycles.use_denoising = False
if mode == 'probe':
    c = S.camera(sc, *getattr(W, 'PROBE', ((2.0,-4.0,2.0),(2,10,2))), 60, (1024,512)); c.data.type = 'PANO'; c.data.panorama_type = 'EQUIRECTANGULAR'; sc.cycles.use_denoising = True
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.filepath = out+'/probe.exr'; sc.view_settings.view_transform = 'Standard'; bpy.ops.render.render(write_still=True); print('probe', time.time()-t0); sys.exit()
def only(live):
    for o, l in lights: o.hide_render = bool(l.get('live')) != live
def select(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
if mode.startswith('lm'):
    img = bpy.data.images.new('lm', size, size, float_buffer=True, alpha=False); obs = [o for (g, m), o in objs.items() if g == 'lm']
    for o in obs:
        nt = o.data.materials[0].node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n; o.data.uv_layers.active = o.data.uv_layers['UV1']; o.data.uv_layers['UV1'].active_render = True
    select(obs); live = mode == 'lm_b'; only(live)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'INDIRECT'} if live else {'DIRECT','INDIRECT'}, margin=3, margin_type='EXTEND', use_clear=True)
    a = np.empty(size*size*4, 'f'); img.pixels.foreach_get(a); np.save(f'{out}/{mode}.npy', a.reshape(size,size,4)[...,:3].astype('f2'))
else:
    obs = [o for (g, m), o in objs.items() if g == 'vc' and m not in S.EMI and m not in S.SKIP and m != 'far']; res = {}
    for o in obs: at = o.data.color_attributes.new('L', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = at
    select(obs)
    for i, live in enumerate((False, True)):
        only(live); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'INDIRECT'} if live else {'DIRECT','INDIRECT'}, target='VERTEX_COLORS')
        for o in obs:
            at = o.data.color_attributes['L']; a = np.empty(len(at.data)*4, 'f'); at.data.foreach_get('color', a); a = a.reshape(-1,4)[:,:3].copy(); res[o.name] = res.get(o.name, 0)+a
    np.savez(out+'/vc.npz', **res)
print(mode, 'done', round(time.time()-t0,1), 's')
