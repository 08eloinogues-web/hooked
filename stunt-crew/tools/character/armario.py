"""El vestuario de quien juega, pieza a pieza: cada prenda, calzado y peinado en su archivo, sobre el mismo esqueleto.
uso: armario.py <assets_dir> <tmp> <public/assets/crew> [id ...]      (usa las funciones de build.py; datos CC0 de MakeHuman)"""
import sys, os, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); SRC_, TMP, PUB = sys.argv[1:4]; SOLO = sys.argv[4:]
src = open(HERE+'/build.py').read(); os.environ.pop('SHAPE', None); sys.argv = ['build', SRC_, TMP+'/base']
exec(src[:src.index('# --- glb')]); alto = low
glb_src = src[src.index('# --- glb'):src.index('# --- textures')]; tex_src = src[src.index('# --- textures'):src.index('if CAST:')]; cab_src = src[src.index('def cabeza'):src.index('sk = cabeza(sk)')].replace("return Image.fromarray((np.clip(a", "globals()['LL']=locals(); return Image.fromarray((np.clip(a")
exec(tex_src); exec(src[src.index('def rgba('):src.index('(Image.new(')]); R_ = np.random.default_rng(5)
def ruido(n, k=1024): return np.asarray(Image.fromarray((R_.random((n,n))*255).astype('u1')).resize((k,k),Image.BICUBIC),float)/255
def lam(n, k=1024): return np.asarray(Image.open(TX+n).convert('RGB').resize((k,k),Image.LANCZOS),float)/255
def borra(g, cx, cy, r):
    """Quita un dibujo de la tela: lo que hay debajo es la tela de alrededor."""
    k = g.shape[0]; Y, X = np.mgrid[0:k,0:k]/k; m = np.clip((r-np.hypot(X-cx,Y-cy))*60,0,1)[...,None]; im = Image.fromarray((g[...,0]*255).astype('u1')); f = np.asarray(im.filter(ImageFilter.GaussianBlur(k*.05)),float)[...,None]/255; anillo = (np.hypot(X-cx,Y-cy) > r)&(np.hypot(X-cx,Y-cy) < r*1.35); return g*(1-m)+np.median(g[anillo])*m
def tela(a, tejido=.22, k=1024):
    """Claroscuro de la prenda alrededor de .5, con el grano del tejido."""
    g = a@np.array([.3,.55,.15]); g = g[...,None]; v = g[g > .02]; g = np.clip(g/max(np.median(v),.03),.35,1.7); return np.clip(.5*g*(1-tejido/2+tejido*ruido(512,k)[...,None]*.7+tejido*ruido(26,k)[...,None]*.5),0,1)
gris = lambda a: np.repeat(a,3,-1) if a.shape[-1] == 1 else a
UNO = np.ones((1024,1024,1))
# ---- las láminas: color neutro y, en el canal alfa, cuánto se tiñe cada punto
def t_sudadera(ribete):
    a = lam('outfit_male_casualsuit02.jpg'); o = np.clip((a[...,:1]-a[...,2:]-.12)*6,0,1); o[60:290,440:700] = 0; g = a@np.array([.3,.55,.15]); g = g[...,None]; g = borra(np.where(o > .2,np.median(g),g),.558,.165,.085); l = tela(gris(g)); return (np.where(o > .3,.62,l), 1-o*.95) if ribete else (l, UNO)
def t_camiseta():
    a = lam('outfit_male_casualsuit04.jpg'); o = np.clip((a[...,:1]-a[...,2:]-.05)*6,0,1); g = (a@np.array([.3,.55,.15]))[...,None]; g = np.where(o > .2,np.median(g[:300]),g); return tela(gris(borra(g,.558,.165,.085)),.2), UNO
def t_basica(): a = lam('outfit_male_casualsuit06.jpg'); return .5*(.84+.2*ruido(512)[...,None]+.16*ruido(20)[...,None]), UNO
def t_camisa(rayas):
    a = lam('outfit_male_casualsuit03.jpg'); g = (a@np.array([.3,.55,.15]))[...,None]; k = np.clip(g/.32,0,1); return (.30+.34*k if rayas else .5*(.9+.14*ruido(512)[...,None]+.08*ruido(30)[...,None])), UNO
def t_campera(cuero):
    a = lam('outfit_male_casualsuit05.jpg'); verde = np.clip((a[...,1:2]-a[...,:1]*.97+.01)*30,0,1)*(a.sum(-1,keepdims=True) > .05); l = tela(a*verde+(1-verde)*.2,.1 if cuero else .25); return np.where(verde > .5,l,.13+.10*ruido(512)[...,None]), verde
def t_traje(n, claro):
    a = lam(n); g = (a@np.array([.3,.55,.15]))[...,None]; f = np.clip((claro-g)*16,0,1); l = tela(np.where(f > .5,a,np.median(a[...,1])),.12); return gris(np.where(f > .5,l,g*.82)), f
def t_cruzado():
    a = lam('outfit_toigo_male_double-breasted_suit.jpg'); verde = np.clip((a[...,1:2]-a[...,2:]-.005)*40,0,1); g = (a@np.array([.3,.55,.15]))[...,None]; l = tela(a,.1); return gris(np.where(verde > .5,np.clip(g,.1,.8)*.9,l)), 1-verde
def t_gala():
    a = lam('outfit_toigo_suit_with_dinner_jacket.jpg'); g = (a@np.array([.3,.55,.15]))[...,None]; f = np.clip((g-.72)*14,0,1); f[330:,:] *= 0; f[:470,:600] *= 1; dye = np.clip((g-.72)*14,0,1); Y, X = np.mgrid[0:1024,0:1024]/1024; zona = (((X < .17)&(Y < .42))|((X > .31)&(X < .69)&(Y < .38))|((X > .38)&(X < .68)&(Y > .66)))[...,None]; return gris(np.where(g > .72,.5*(.9+.2*ruido(512)[...,None]),np.clip(g,0,1)*.28)*np.where(zona,1,1.0)+(~zona)*(g > .72)*.35), dye*zona
def t_mono():
    a = lam('outfit_male_worksuit01.jpg'); az = np.clip((a[...,2:]-a[...,:1]-.12)*10,0,1); l = tela(a*az+(1-az)*.6,.2); g = (a@np.array([.3,.55,.15]))[...,None]; return np.where(az > .5,l,np.where(g > .8,.5*(.9+.2*ruido(512)[...,None]),g*.5)), az
def t_vaquero(): a = lam('outfit_male_casualsuit02.jpg'); return tela(np.where(np.arange(1024)[:,None,None] > 400,a,.3),.14), UNO
def t_chandal():
    Y, X = np.mgrid[0:1024,0:1024]/1024; return .5*(.84+.2*ruido(512)[...,None]+.2*ruido(18)[...,None]), UNO
def t_raya(): a = lam('outfit_toigo_male_double-breasted_suit.jpg'); return tela(a,.1), UNO
def t_zapato(n): a = lam(n,512); return a*.9, np.zeros((512,512,1))
def t_zapato_t(n): a = lam(n,512); g = (a@np.array([.3,.55,.15]))[...,None]; return np.clip(.5*g/max(np.median(g[g > .05]),.05),0,1), UNO[:512,:512]
CAS, ELE, CRU, GAL = 'male_casualsuit0', 'male_elegantsuit01', 'toigo_male_double-breasted_suit', 'toigo_suit_with_dinner_jacket'
ROPA = [  # id, clase, de dónde sale, lámina, normales
 ('sudadera','torso',CAS+'2',lambda: t_sudadera(False)), ('deportiva','torso',CAS+'2',lambda: t_sudadera(True)), ('camiseta','torso',CAS+'4',t_camiseta), ('basica','torso',CAS+'6',t_basica), ('camisa','torso',CAS+'3',lambda: t_camisa(False)), ('rayas','torso',CAS+'3',lambda: t_camisa(True)),
 ('campera','torso',CAS+'5',lambda: t_campera(False)), ('cuero','torso',CAS+'5',lambda: t_campera(True)), ('americana','torso',ELE,lambda: t_traje('outfit_male_elegantsuit01.jpg',.36)), ('cruzada','torso',CRU,t_cruzado), ('gala','torso',GAL,t_gala), ('mono','entero','male_worksuit01',t_mono),
 ('vaquero','piernas',CAS+'2',t_vaquero), ('vestir','piernas',ELE,lambda: (tela(lam('outfit_male_elegantsuit01.jpg'),.12),UNO)), ('raya','piernas',CRU,t_raya), ('chandal','piernas',ELE,t_chandal),
 ('bota','pies','shoes01',lambda: t_zapato_t('outfit_shoes01.jpg')), ('montana','pies','shoes02',lambda: t_zapato('outfit_shoes02.jpg')), ('salon','pies','shoes03',lambda: t_zapato('outfit_shoes03.jpg')), ('cordones','pies','shoes04',lambda: t_zapato('outfit_shoes04.jpg')), ('runner','pies','shoes05',lambda: t_zapato('outfit_shoes05.jpg'))]
PELOS = ['short01','short02','short03','short04','afro01','rehmanpolanski_hair_bun_brown','ponytail01','long01','culturalibre_hair_01','culturalibre_hair_02','culturalibre_hair_05','braid01']
def pieza(p, T, TU=None): u = np.unique(T); inv = np.full(len(p['v']),-1); inv[u] = np.arange(len(u)); return {k: (p[k][u] if k in ('v','P','N','W','uv') else None) for k in ('v','P','N','W','uv')} | {'T': inv[T]}
def cuelga(p, clase):
    """Las piezas sueltas del conjunto (torso o piernas) por cercanía de la malla."""
    T = p['v'][p['T']]; par_ = {}; 
    def f(x):
        while par_.setdefault(x,x) != x: par_[x] = par_[par_[x]]; x = par_[x]
        return x
    for a,b,c in T.tolist(): par_[f(b)] = f(a); par_[f(c)] = f(a)
    r = np.array([f(a) for a in T[:,0].tolist()]); Y = p['P'][p['T']][:,:,1]; k = np.zeros(len(T),bool)
    for c in np.unique(r): s = r == c; k[s] = (Y[s].min() < -3) if clase == 'piernas' else (Y[s].min() > -3)
    return k
CAPA, OC = [], np.zeros((len(V),len(ROPA)),bool); PIEZAS = {}
for i,(n,clase,de,_) in enumerate(ROPA):
    kind = 'shoes' if clase == 'pies' else 'outfits'; p, dv = proxy(pick(kind,de)['file'], 0 if clase == 'pies' else .03); dv = dv.astype(int); y = V[dv,1]
    if clase in ('torso','piernas'):
        k = cuelga(p,clase); p = pieza(p,p['T'][k]); dv = dv[y > 1.75] if clase == 'torso' else dv[y < 2.05]
    if clase == 'piernas': t = np.clip((p['P'][:,1]-.5)/.9,0,1); p['P'] = p['P']-p['N']*(t*.10)[:,None]      # la cintura, por dentro de lo que caiga encima
    if clase == 'piernas': dv = np.union1d(dv, np.where((V[:,1] < 2.)&(V[:,1] > -7.2)&(abs(V[:,0]) < 2.9)&(np.arange(len(V)) < 13380))[0])
    OC[dv,i] = True; p['P'] = (p['P']-[0,alto,0])*S; PIEZAS[n] = p
for h in PELOS: p, _ = proxy(pick('hair',h)['file']); p['P'] = (p['P']-[0,alto,0])*S; PIEZAS['pelo_'+h.replace('rehmanpolanski_hair_bun_brown','mono_alto').replace('culturalibre_hair_','c').replace('ponytail01','coleta').replace('long01','largo').replace('afro01','afro').replace('braid01','trenza')] = p
for q in cat['hats']: p, _ = proxy(q['file']); p['P'] = (p['P']-[0,alto,0])*S; PIEZAS['gorro_'+q['id']] = p; print('sombrero', q['id'], q['material'])
# ---- el cuerpo entero, con una marca por prenda que lo tapa
ok = (FV < 13380).all(1); T, TU = quads_to_tris([4]*ok.sum(), FV[ok].ravel(), FU[ok].ravel()); q = bake_mesh(body, Wd, T, TU, base['uvs'].reshape(-1,2)); q['P'] = (q['P']-[0,alto,0])*S; q['M'] = {g: d[q['v']]*.1 for g,d in CARA.items()}; b = OC[q['v']]; col = np.zeros((len(b),4)); 
for i in range(len(ROPA)): col[:,i//8] += b[:,i]*(1<<(i%8))
q['C'] = (col/255).astype('<f4'); cuerpo = {'skin': q, **{k: parts[k] for k in ('brows','lashes','eyes','teeth')}}
def guarda(P_, d):
    os.makedirs(d, exist_ok=True); g = glb_src.replace("mats.append(dict(name=n))","at.update(COLOR_0=add(p['C'],'VEC4',5126,34962)) if p.get('C') is not None else None; mats.append(dict(name=n))"); exec(g, dict(globals(), parts=P_, OUT=d))
def empaqueta(d, dst, mas=()): subprocess.run(['npx','gltfpack','-i',d+'/crew.glb','-o',d+'/p/crew.glb','-cc','-ke','-kv','-km','-kn','-vtf','-vp','16','-vn','10',*mas],check=True,stdout=subprocess.DEVNULL); subprocess.run([sys.executable,'-I',HERE+'/empaqueta.py',d+'/p',dst],check=True)
def rgba_(l, m, dst, k): a = np.concatenate([np.broadcast_to(gris(l),(k,k,3)),np.broadcast_to(m,(k,k,1))],-1); Image.fromarray((np.clip(a,0,1)*255).astype('u1')).save(dst,quality=86,exact=True)
os.makedirs(PUB+'/ropa', exist_ok=True); import shutil
if not SOLO or 'cuerpo' in SOLO:
    guarda(cuerpo, TMP+'/cuerpo'); subprocess.run(['npx','gltfpack','-i',TMP+'/cuerpo/crew.glb','-o',PUB+'/../crew.glb','-cc','-ke','-kv','-km','-kn','-vtf','-vp','16','-vn','10'],check=True)
    sk = Image.open(SRC+'/web/textures/'+SKIN).convert('RGB').resize((1024,1024),Image.LANCZOS); M = np.zeros((1024,1024,3))
    for c,(r,b_) in enumerate((('1,1,1,1','0,0,0,0'),('0,0,0,0','1,1,1,1'))):
        parts = {'skin': q}; os.environ['RAPA'], os.environ['BARBA'] = r, b_; exec(cab_src); cabeza(Image.new('RGB',(1024,1024))); L = LL; M[...,c] = L['g'][...,0]
        if c: x, y, z = L['x'], L['y'], L['z']; M[...,2] = np.clip(M[...,1]*1.25,0,1)*np.clip((.0235-x)*220,0,1)*(z > .78)*(y < .42)
    Image.fromarray((np.clip(M,0,1)*255).astype('u1')).save(PUB+'/vello.webp',quality=88)
for i,(n,clase,de,f) in enumerate(ROPA):
    if SOLO and n not in SOLO: continue
    d = f'{TMP}/r_{n}'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d+'/p'); guarda({'prenda': PIEZAS[n]}, d); l, m = f(); rgba_(l,m,d+'/p/c.webp',l.shape[0]); mt = pick('shoes' if clase == 'pies' else 'outfits',de)['material']
    if mt.get('normal') and n != 'chandal': Image.open(TX+mt['normal']).convert('RGB').resize((1024 if clase != 'pies' else 512,)*2,Image.LANCZOS).save(d+'/p/n.jpg',quality=86)
    empaqueta(d, f'{PUB}/ropa/{n}.glb'); print('listo', i, n, clase, len(PIEZAS[n]['T']))
for k in [k for k in PIEZAS if k.startswith(('pelo_','gorro_'))]:
    if SOLO and k not in SOLO: continue
    d = f'{TMP}/r_{k}'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d+'/p'); guarda({'prenda': PIEZAS[k]}, d); OUT = d+'/p'
    if k.startswith('pelo_'):
        o = {'mono_alto':'rehmanpolanski_hair_bun_brown','coleta':'ponytail01','largo':'long01','afro':'afro01','trenza':'braid01'}.get(k[5:], k[5:].replace('c0','culturalibre_hair_0') if k[5] == 'c' else k[5:]); rgba(pick('hair',o)['material']['diffuse'],'c.webp',512); im = np.asarray(Image.open(d+'/p/c.webp').convert('RGBA'),float)/255; g = im[...,:3].mean(-1); m = im[...,3] > .3; im[...,:3] = np.clip(.5*(g/max(np.median(g[m]),.03)),.12,1)[...,None]; Image.fromarray((im*255).astype('u1')).save(d+'/p/c.webp',quality=88,exact=True)
    else: mt = pick('hats',k[6:])['material']; a = lam(mt['diffuse'],512); rgba_(tela(a,.15,512),UNO[:512,:512],d+'/p/c.webp',512)
    empaqueta(d, f'{PUB}/ropa/{k}.glb'); print('listo', k, len(PIEZAS[k]['T']))
