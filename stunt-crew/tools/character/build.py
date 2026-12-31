"""Assembles the player from CC0 MakeHuman data (ara3d-data npm package): body shape, garments, hair,
eyes -> one mesh per material on a reduced 53-bone game rig. usage: build.py <assets_dir> <out_dir>"""
import sys, os, json, gzip, struct, numpy as np
from PIL import Image, ImageFilter
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
DT = dict(Uint32Array='<u4', Uint8Array='u1', Float32Array='<f4', Uint16Array='<u2')
def pack(p):
    b = gzip.decompress(open(f'{SRC}/{p}','rb').read()); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8+n]); o = 8+n
    return h['meta'], {a['name']: np.frombuffer(b, DT[a['type']], a['length'], o+a['offset']) for a in h['arrays']}
cat = json.load(open(f'{SRC}/catalog.json')); meta, base = pack('base.pack'); tm, ta = pack('targets.pack')
V = base['positions'].reshape(-1,3).astype(float).copy()                       # decimetres, Y up, facing +Z
def target(n, w=1.0):
    if n not in tm['targets']: print('no target', n); return
    o, c, s = tm['targets'][n]
    if not c: return                                      # an empty target is the neutral shape
    i = np.cumsum(ta['idx'][o:o+c].astype(int))        # indices are stored as gaps
    d = np.stack([np.cumsum((ta[a+'lo'][o:o+c].astype('u2') | ta[a+'hi'][o:o+c].astype('u2')<<8), dtype='u2').astype('i2') for a in 'xyz'], 1)*s; assert np.abs(d).max() < 12, n; np.add.at(V, i, d*w)
# body: "target:weight,..." - default is an athletic adult male, slightly above average height
SHAPE = os.environ.get('SHAPE','macrodetails/caucasian-male-young:.72,macrodetails/african-male-young:.14,macrodetails/asian-male-young:.14,macrodetails/universal-male-young-averagemuscle-averageweight:.55,macrodetails/universal-male-young-maxmuscle-averageweight:.45,macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions:.6')
for q in SHAPE.split(','): n, w = q.rsplit(':',1); target(n, float(w))
CAST = 'SHAPE' in os.environ                         # supporting cast keep their own clothes, tinted, at half the texture size
body = V.copy()
# --- what the face can do: each entry is a set of expression targets, measured as a shift of the whole body mesh -----
RAZA = {k: sum(float(q.rsplit(':',1)[1]) for q in SHAPE.split(',') if q.startswith('macrodetails/'+k)) for k in ('caucasian','african','asian')}; _s = sum(RAZA.values()) or 1; RAZA = {k: v/_s for k,v in RAZA.items()}
GESTOS = dict(abre={'mouth-open':.8,'mouth-depression':.12}, ancha={'mouth-retraction':.75,'mouth-part-later':.35}, redonda={'mouth-pursing':.55,'mouth-protusion':.5,'mouth-part-later':.2}, cierra={'mouth-compression':.8}, sonrie={'mouth-corner-puller':.75,'eye-left-slit':.22,'eye-right-slit':.22}, parpadea={'eye-left-closure':1,'eye-right-closure':1}, cejas={'eyebrows-left-up':.7,'eyebrows-right-up':.7,'eye-left-opened-up':.15,'eye-right-opened-up':.15}, ceno={'eyebrows-left-down':.8,'eyebrows-right-down':.8,'eye-left-slit':.3,'eye-right-slit':.3})
def gesto(q):
    global V; keep, V = V, np.zeros_like(V)
    for n,w in q.items():
        for k,z in RAZA.items():
            if z > .01: target(f'expression/units/{k}/{n}', w*z)
    d, V = V, keep; return d
CARA = {n: gesto(q) for n,q in GESTOS.items()}

# --- rig reduction --------------------------------------------------------
bones = {b['name']: b for b in meta['bones']}; names = [b['name'] for b in meta['bones']]
KEEP = {'root':'hips','spine05':'spine1','spine03':'spine2','spine01':'chest','neck01':'neck','head':'head'}
for s in 'LR':
    KEEP.update({f'clavicle.{s}':f'clavicle{s}', f'upperarm01.{s}':f'upperarm{s}', f'lowerarm01.{s}':f'forearm{s}', f'lowerarm02.{s}':f'twist{s}', f'wrist.{s}':f'hand{s}', f'upperleg01.{s}':f'thigh{s}', f'lowerleg01.{s}':f'shin{s}', f'foot.{s}':f'foot{s}', f'toe1-1.{s}':f'toe{s}'})
    for f in range(1,6):
        for j in range(1,4): KEEP[f'finger{f}-{j}.{s}'] = f'f{f}{j}{s}'
def owner(n):
    if n.startswith('toe') : return f'toe1-1.{n[-1]}'
    while n not in KEEP: n = bones[n]['parent']
    return n
jp = lambda j: body[meta['joints'][j]].mean(0)
order = []; 
def visit(n):
    if n in KEEP: order.append(n)
    for c in names:
        if bones[c]['parent'] == n: visit(c)
visit('root'); idx = {n:i for i,n in enumerate(order)}; own = np.array([idx[owner(n)] for n in names])
heads = np.array([jp(bones[n]['head']) for n in order]); tails = np.array([jp(bones[n]['tail']) for n in order])
for s in 'LR': i = idx[f'toe1-1.{s}']; heads[i] = np.mean([jp(bones[f'toe{t}-1.{s}']['head']) for t in range(1,6)],0)
par = [idx[owner(bones[n]['parent'])] if bones[n]['parent'] else -1 for n in order]
Wd = np.zeros((len(V), len(order))); off = base['wOff']
vi = np.repeat(np.arange(len(V)), np.diff(off)); np.add.at(Wd, (vi, own[base['wBone']]), base['wVal']); Wd /= np.maximum(Wd.sum(1,keepdims=True),1e-9)

# --- parts ----------------------------------------------------------------
def quads_to_tris(sizes, fv, fu):
    T, U, o = [], [], 0
    for s in sizes:
        for i in range(1, s-1): T.append((fv[o],fv[o+i],fv[o+i+1])); U.append((fu[o],fu[o+i],fu[o+i+1]))
        o += int(s)

    return np.array(T), np.array(U)
def bake_mesh(P, W, T, TU, uvs, push=0):
    """Weld-aware smooth normals, then split by uv."""
    fn = np.cross(P[T[:,1]]-P[T[:,0]], P[T[:,2]]-P[T[:,0]]); N = np.zeros_like(P); [np.add.at(N, T[:,i], fn) for i in range(3)]; N /= np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
    P = P+N*push; key = T.reshape(-1).astype('u8')*1000000+TU.reshape(-1); u, inv = np.unique(key, return_inverse=True); v = (u//1000000).astype(int); t = (u%1000000).astype(int)
    uv = uvs[t].copy(); uv[:,1] = 1-uv[:,1]; return dict(v=v, P=P[v], N=N[v], W=W[v], uv=uv, T=inv.reshape(-1,3))
def proxy(path, push=0):
    m, a = pack(path); R = a['refs'].reshape(-1,3); w = a['weights'].reshape(-1,3); o = a['offsets'].reshape(-1,3).astype(float)
    sc = [abs(body[t[0]][i]-body[t[1]][i])/t[2] if t else 1 for i,t in enumerate(m['scale'])] if m.get('scale') else [1,1,1]
    P = (body[R]*w[...,None]).sum(1)+o*np.array(sc); W = (Wd[R]*w[...,None]).sum(1); W = np.maximum(W,0); W /= np.maximum(W.sum(1,keepdims=True),1e-9)
    fs = a['faceSizes']; fv, fu = a['faceVerts'], a['faceUVs']
    if len(fv) == 4*len(fs) and fs.min() < 4: pad = np.arange(len(fv)).reshape(-1,4); keep = np.concatenate([pad[i,:s] for i,s in enumerate(fs)]); fv, fu = fv[keep], fu[keep]
    T, TU = quads_to_tris(fs, fv, fu); m = bake_mesh(P, W, T, TU, a['uvs'].reshape(-1,2), push); m['de'] = (R, w); return m, a.get('deleteVerts', np.array([],int))
def pick(kind, i): return next(x for x in cat[kind] if x['id'] == i)
OUTFIT = os.environ.get('OUTFIT','male_casualsuit02'); SHOES = os.environ.get('SHOES','shoes04'); HAIR = os.environ.get('HAIR','short02')
hidden = np.zeros(len(V), bool); parts = {}
for n, kind, i, push in (('outfit','outfits',OUTFIT,.03),('shoes','shoes',SHOES,0),*(() if HAIR == 'none' else (('hair','hair',HAIR,0),)),('brows','eyebrows',os.environ.get('BROW','eyebrow001'),0),('lashes','eyelashes','eyelashes01',0)):
    parts[n], dv = proxy(pick(kind,i)['file'], push); hidden[dv.astype(int)] = True
parts['eyes'], _ = proxy(cat['eyeMesh']); parts['teeth'], _ = proxy(cat['teeth'][0]['file'])
FV = base['faceVerts'].reshape(-1,4); FU = base['faceUVs'].reshape(-1,4)
used = set(np.unique(FV)); reg = base['regions']; print('regions', np.unique(reg, return_counts=True))
ok = (FV < 13380).all(1) & ~hidden[FV].all(1)          # 0..13379 is the skin; the rest are helper volumes
T, TU = quads_to_tris([4]*ok.sum(), FV[ok].ravel(), FU[ok].ravel()); parts['skin'] = bake_mesh(body, Wd, T, TU, base['uvs'].reshape(-1,2))
for n in ('skin','brows','lashes','teeth'):       # the face carries its gestures; garments and hair do not need them
    p = parts[n]; p['M'] = {}
    for g,d in CARA.items(): q = d if 'de' not in p else (d[p['de'][0]]*p['de'][1][...,None]).sum(1); p['M'][g] = q[p['v']]*.1
q = parts['eyes']; q['M'] = {g: np.zeros_like(q['P']) for g in CARA}      # eyeballs turn instead: across, and up and down
for lado in (q['P'][:,0] > 0, q['P'][:,0] <= 0):
    c = (q['P'][lado].min(0)+q['P'][lado].max(0))/2; r = q['P'][lado]-c; a = .35
    for g,e in (('ancha',(r[:,2]*np.sin(a)+r[:,0]*(np.cos(a)-1), 0*r[:,0], -r[:,0]*np.sin(a)+r[:,2]*(np.cos(a)-1))), ('redonda',(0*r[:,0], r[:,2]*np.sin(a)+r[:,1]*(np.cos(a)-1), -r[:,1]*np.sin(a)+r[:,2]*(np.cos(a)-1)))): q['M'][g][lado] = np.stack(e,1)*.1
low = min(p['P'][:,1].min() for p in parts.values()); S = .1
for p in parts.values(): p['P'] = (p['P']-[0,low,0])*S
heads = (heads-[0,low,0])*S; tails = (tails-[0,low,0])*S; print('height', max(p['P'][:,1].max() for p in parts.values()), {n: len(p['T']) for n,p in parts.items()})

# --- glb (joints have identity rest rotation: animation code works in character space) -----
blob = b''; views, acc = [], []
def add(a, typ, comp, target=None, mm=False):
    global blob; d = a.tobytes(); v = dict(buffer=0, byteOffset=len(blob), byteLength=len(d)); 
    if target: v['target'] = target
    views.append(v); blob += d+b'\0'*(-len(d)%4); x = dict(bufferView=len(views)-1, componentType=comp, count=a.size if typ=='SCALAR' else len(a), type=typ)
    if mm: x.update(min=a.min(0).tolist(), max=a.max(0).tolist())
    acc.append(x); return len(acc)-1
nodes = [dict(name=KEEP[n], translation=(heads[i]-(heads[par[i]] if par[i] >= 0 else 0)).tolist()) for i,n in enumerate(order)]
for i,p in enumerate(par):
    if p >= 0: nodes[p].setdefault('children',[]).append(i)
ibm = np.tile(np.eye(4,dtype='f4'),(len(order),1,1)); ibm[:,3,:3] = -heads; ib = add(ibm.astype('<f4'),'MAT4',5126)
meshes, mats, sk = [], [], []
for n,p in parts.items():
    W = p['W']; o = np.argsort(-W,1)[:,:4]; w = np.take_along_axis(W,o,1); w /= w.sum(1,keepdims=True)
    at = dict(POSITION=add(p['P'].astype('<f4'),'VEC3',5126,34962,True), NORMAL=add(p['N'].astype('<f4'),'VEC3',5126,34962), TEXCOORD_0=add(p['uv'].astype('<f4'),'VEC2',5126,34962), JOINTS_0=add(o.astype('u1'),'VEC4',5121,34962), WEIGHTS_0=add(w.astype('<f4'),'VEC4',5126,34962))
    mats.append(dict(name=n)); pr = dict(attributes=at, indices=add(p['T'].astype('<u4').ravel(),'SCALAR',5125,34963), material=len(mats)-1); me = dict(name=n, primitives=[pr])
    if 'M' in p: pr['targets'] = [dict(POSITION=add(d.astype('<f4'),'VEC3',5126,34962,True)) for d in p['M'].values()]; me['weights'] = [0]*len(p['M']); me['extras'] = dict(targetNames=list(p['M']))
    meshes.append(me); nodes.append(dict(name='m_'+n, mesh=len(meshes)-1, skin=0)); sk.append(len(nodes)-1)
j = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0]+sk)], nodes=nodes, meshes=meshes, materials=mats, skins=[dict(joints=list(range(len(order))), inverseBindMatrices=ib, skeleton=0)], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(blob))])
J = json.dumps(j,separators=(',',':')).encode(); J += b' '*(-len(J)%4)
open(OUT+'/crew.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(J)+len(blob))+struct.pack('<II',len(J),0x4E4F534A)+J+struct.pack('<II',len(blob),0x004E4942)+blob)

# --- textures -------------------------------------------------------------
TX = SRC+'/textures/'
def out(a, n, q=88, size=1024): im = a if isinstance(a, Image.Image) else Image.fromarray((np.clip(a,0,1)*255).astype('u1')); im.resize((size,size),Image.LANCZOS).save(f'{OUT}/{n}', quality=q)
BROW = os.environ.get('BROW','eyebrow001'); EYES = os.environ.get('EYES','eyes_brown.png'); SKIN = os.environ.get('SKIN','skin_young_caucasian_male.jpg')
E = lambda n, d: [float(x) for x in os.environ.get(n,d).split(',')]
ZONA = dict(male_casualsuit02=(.405,.775,0), male_casualsuit04=(.395,.70,0), male_casualsuit06=(.46,2,0), female_casualsuit01=(.42,.715,.5), female_casualsuit02=(.405,.715,.5), female_sportsuit01=(.42,.715,.5), female_sportsuit01_racer=(.42,.715,.5))
if CAST:
    # clothes keep their cut and their folds; colour comes from the wardrobe. TOP repaints a jersey plain (no piping, no crest), SAT washes prints out, PANTS darkens denim
    o = pick('outfits',OUTFIT)['material']; tint = np.array(E('TINT','1,1,1')); im = Image.open(TX+o['diffuse']).convert('RGB').resize((1024,1024),Image.LANCZOS); a = np.asarray(im,float)/255; g = a@np.array([.3,.55,.15]); g = g[...,None]; sat = E('SAT','1')[0]; a = g+(a-g)*sat
    if 'TOP' in os.environ:
        zy, zx, zs = ZONA[OUTFIT]; Y, X = np.mgrid[0:1024,0:1024]/1024; m = ((Y < zy)|((X > zx)&(Y > zs)&(Y < .88)))[...,None]; r = np.random.default_rng(3); w = np.asarray(Image.fromarray((r.random((512,512))*255).astype('u1')).resize((1024,1024),Image.BICUBIC),float)/255; f = np.asarray(Image.fromarray((r.random((22,22))*255).astype('u1')).resize((1024,1024),Image.BICUBIC),float)/255
        a = (g+(a-g)*.55)*np.array(E('PANTS','.62,.64,.68')); a = np.where(m, np.array(E('TOP','.2,.2,.21'))*(.80+.26*w+.16*f)[...,None], a)
    out(a*tint,'outfit_c.jpg',88,512); out(Image.open(TX+o['normal']).convert('RGB') if o.get('normal') else np.ones((8,8,3))*np.array([.5,.5,1]),'outfit_n.jpg',88,512)
o = pick('outfits','male_casualsuit02' if CAST else OUTFIT)['material']; a = np.asarray(Image.open(TX+o['diffuse']).convert('RGB'),float)/255; g = a.mean(-1,keepdims=True); mx, mn = a.max(-1,keepdims=True), a.min(-1,keepdims=True); sat = (mx-mn)/np.maximum(mx,.02); 
# a plain washed sweatshirt: blue jersey -> charcoal, orange piping -> tally red, stock logo -> nothing
jy, jx = np.mgrid[0:a.shape[0],0:a.shape[1]]/a.shape[0]; top = np.clip((.405-jy)*200,0,1)[...,None]; top = np.maximum(top, np.clip((jx-.775)*200,0,1)[...,None])
orange = np.clip((a[...,:1]-a[...,2:]-.12)*6,0,1); logo = ((abs(jx-.558) < .085) & (abs(jy-.165) < .085))[...,None]; big = Image.fromarray((g[...,0]*255).astype('u1')); flat = np.asarray(big.filter(ImageFilter.GaussianBlur(40)),float)[...,None]/255
g2 = np.where(logo, flat, g); shade = g2/np.maximum(np.median(g[jy < .1]),.05); orange = np.where(logo, 0, orange); shirt = np.clip(shade,.4,1.6)*np.array([.30,.305,.315]); shirt = shirt*(1-orange)+orange*np.array([.20,.205,.215]); jeans = g**1.2*np.array([.58,.61,.66]); c = shirt*top+jeans*(1-top)
None if CAST else out(c,'outfit_c.jpg',90)
nn = np.asarray(Image.open(TX+o['normal']).convert('RGB'),float)/255; None if CAST else out(nn,'outfit_n.jpg',90)
s = pick('shoes',SHOES)['material']; out(Image.open(TX+s['diffuse']).convert('RGB'),'shoes_c.jpg',size=512); 
if s.get('normal'): out(Image.open(TX+s['normal']).convert('RGB'),'shoes_n.jpg',size=512)
sk = Image.open(SRC+'/web/textures/'+SKIN).convert('RGB').resize((1024,1024),Image.LANCZOS)
_t = np.asarray(sk).astype(float); _m = np.zeros((1024,1024),'u1'); _m[290:860,110:650] = 255; _m = np.asarray(Image.fromarray(_m).filter(ImageFilter.GaussianBlur(14)),float)[...,None]/255; sk = Image.fromarray((_t*(1-_m)+np.median(_t[150:280,300:480],(0,1))*_m).astype('u1'))      # what clothes cover is plain skin tone
def cabeza(img):
    """Cropped hair and stubble, painted where they grow: the mask comes from the shape of the head, not from the texture."""
    rapa, barba = E('RAPA','0,.06,.05,.045'), E('BARBA','0,.10,.085,.075')
    barba = barba+[.10,.085,.075] if len(barba) == 1 else barba
    if not rapa[0] and not barba[0]: return img
    N = 1024; p = parts['skin']; P = p['P']; Q = p['uv']; T = p['T']; hj = heads[idx['head']]; H = P[P[:,1] > hj[1]-.02]; top = H[:,1].max(); F = H[abs(H[:,0]) < .02]; zf, zb = F[:,2].max(), F[:,2].min(); ch = top-.228; R = np.zeros((N,N,3)); hit = np.zeros((N,N),bool)
    for t in T[(P[T][:,:,1] > hj[1]-.16).all(1)]:
        u = Q[t]*[N,N]; x0,y0 = np.floor(u.min(0)).astype(int)-1; x1,y1 = np.ceil(u.max(0)).astype(int)+2; x0,y0 = max(x0,0),max(y0,0); x1,y1 = min(x1,N),min(y1,N)
        if x1-x0 > 300 or y1-y0 > 300 or x1 <= x0 or y1 <= y0: continue
        X,Y = np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5); d = (u[1]-u[0])[0]*(u[2]-u[0])[1]-(u[2]-u[0])[0]*(u[1]-u[0])[1]
        if abs(d) < 1e-9: continue
        b1 = ((X-u[0,0])*(u[2]-u[0])[1]-(Y-u[0,1])*(u[2]-u[0])[0])/d; b2 = ((Y-u[0,1])*(u[1]-u[0])[0]-(X-u[0,0])*(u[1]-u[0])[1])/d; k = (b1 >= -.03)&(b2 >= -.03)&(b1+b2 <= 1.03); W = (1-b1-b2)[...,None]*P[t[0]]+b1[...,None]*P[t[1]]+b2[...,None]*P[t[2]]; R[y0:y1,x0:x1][k] = W[k]; hit[y0:y1,x0:x1] |= k
    y = (R[...,1]-ch)/(top-ch); z = (R[...,2]-zb)/(zf-zb); x = abs(R[...,0]); r = np.random.default_rng(7)
    def nz(q): return np.asarray(Image.fromarray((r.random((q,q))*255).astype('u1')).resize((N,N),Image.BICUBIC),float)/255
    fine = r.random((N,N)); soft = nz(96); big = nz(24); s = lambda v,a,b: np.clip((v-a)/(b-a),0,1)**2*(3-2*np.clip((v-a)/(b-a),0,1)); a = np.asarray(img,float)/255
    if rapa[0]:
        line = np.interp(z,[0,.22,.40,.47,.56,.66,.80,.90,1.],[.20,.26,.42,.46,.50,.66,.79,.815,.82])+.05*(x > .055)*(z > .72)+(soft-.5)*.03
        m = s(y-line,-.012,.045)*(.55+.45*s(y,.45,.80))*rapa[0]*hit; g = np.clip(m*(.72+.45*fine),0,1)[...,None]; a = a*(1-g)+np.array(rapa[1:4])*(.7+.6*fine[...,None])*g
    if barba[0]:
        jaw = s(z,.42,.52)*(1-s(y,np.interp(z,[.42,.55,.75,.9,1.],[.46,.40,.27,.30,.30])-.01,np.interp(z,[.42,.55,.75,.9,1.],[.50,.46,.34,.345,.34]))); labio = np.exp(-((y-.205)/.030)**2-((x)/.030)**4)*(z > .8); cuello = s(y,-.26,-.10)
        m = jaw*cuello*(1-labio)*barba[0]*hit*(.75+.4*(big-.5)+.3*(soft-.5)); g = np.clip(m*(.55+.75*fine),0,1)[...,None]; a = a*(1-g)+np.array(barba[1:4])*(.8+.4*fine[...,None])*g
    return Image.fromarray((np.clip(a,0,1)*255).astype('u1'))
sk = cabeza(sk); out(np.asarray(sk,float)/255*np.array(E('PIEL','1,1,1')) if 'PIEL' in os.environ else sk,'skin_c.jpg',90,1024)
def rgba(name, dst, size, dil=8):
    im = Image.open(TX+name).convert('RGBA').resize((size,size),Image.LANCZOS); a = np.asarray(im).copy(); al = a[...,3:]/255.; blur = np.asarray(Image.fromarray((a[...,:3]*al).astype('u1')).filter(ImageFilter.GaussianBlur(dil)),float); ab = np.asarray(Image.fromarray(a[...,3]).filter(ImageFilter.GaussianBlur(dil)),float)[...,None]/255
    a[...,:3] = np.clip(np.where(al > .5, a[...,:3], blur/np.maximum(ab,.02)),0,255); Image.fromarray(a).save(f'{OUT}/{dst}', quality=88, exact=True)
(Image.new('RGBA',(4,4),(20,18,16,255)).save(OUT+'/hair.webp') if HAIR == 'none' else rgba(pick('hair',HAIR)['material']['diffuse'],'hair.webp',512 if CAST else 1024));
if 'PELO' in os.environ and HAIR != 'none':       # one hair colour, keeping the strands
    im = np.asarray(Image.open(OUT+'/hair.webp').convert('RGBA'),float)/255; g = im[...,:3].mean(-1); k = im[...,3] > .3; q = np.clip(g/max(np.median(g[k]),.03),0,1.7)**.7; im[...,:3] = np.clip(np.array(E('PELO','.1,.08,.07'))*(.5+.5*q[...,None]),0,1); Image.fromarray((im*255).astype('u1')).save(OUT+'/hair.webp',quality=90,exact=True)
rgba(pick('eyebrows',BROW)['material']['diffuse'],'brows.webp',256,4); rgba(pick('eyelashes','eyelashes01')['material']['diffuse'],'lashes.webp',256,4); rgba(EYES,'eyes.webp',256 if CAST else 512,2); out(Image.open(TX+cat['teeth'][0]['material']['diffuse']).convert('RGB'),'teeth.jpg',85,256)
