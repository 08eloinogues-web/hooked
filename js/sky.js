// Cielo procedural, paletas por hora y agua con reflejo plano, ondas y espuma.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, sm, noise, fbm, rng, addC } from './util.js';
import { detailTex } from './nature.js';

export const noiseTex = () => noiseTex.t ||= (() => { const n = 256, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = fbm(x / 32, y / 32, 5, 8) * 255; d[i + 1] = fbm(x / 16 + 50, y / 16, 4, 16) * 255; d[i + 2] = noise(x / 2, y / 2, 128) * 255; d[i + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.userData.shared = true; return t; })();
// Normales de oleaje: suma de ondas enteras, así el mosaico encaja sin costuras.
export const waveTex = () => waveTex.t ||= (() => { const n = 256, r = rng(5), W = []; for (let i = 0; i < 54; i++) { const k = 2 + Math.floor(r() * r() * 26), a = r() * 6.283; W.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), r() * 6.283, 1 / (1.5 + k)]); } const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let gx = 0, gy = 0; for (const [a, b, p, m] of W) { const c = Math.cos((a * x + b * y) / n * 6.2832 + p) * m; gx += c * a; gy += c * b; } const i = (y * n + x) * 4; d[i] = clamp(.5 + gx * .055) * 255; d[i + 1] = clamp(.5 + gy * .055) * 255; d[i + 2] = d[i + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; t.userData.shared = true; return t; })();

// hora: [cenit, medio, horizonte, luz, intensidad, ambiente, intensidad ambiente, estrellas, nubes]
const KEY = [
  [0, '#050b1d', '#0b1a38', '#1a2f4e', '#8fb4e8', .85, '#3b5a8a', .75, 1, '#1d2b45'],
  [4.6, '#070f26', '#14264a', '#2f4365', '#8fb4e8', .8, '#40608f', .75, .8, '#2a3853'],
  [6.2, '#28407a', '#a56a8c', '#ffb27a', '#ffab70', 2.1, '#8c86b4', .95, .08, '#f0a08c'],
  [8, '#2f6fb8', '#8fbcdc', '#f6d9b4', '#ffe0b0', 2.9, '#a9c6e2', 1.05, 0, '#fff0e0'],
  [13, '#1f66b8', '#6aaee0', '#cfe6f2', '#fff4e0', 3.4, '#b4d6f0', 1.15, 0, '#ffffff'],
  [16.8, '#2a62ac', '#8db4d4', '#fbdcae', '#ffdca0', 3, '#a9c4e0', 1.05, 0, '#fff2dc'],
  [18.7, '#22397a', '#97659a', '#ff9a58', '#ffa566', 2.4, '#8794c6', 1.05, .06, '#ff8e78'],
  [20, '#141f4c', '#5a3f78', '#d8705c', '#e8a090', .95, '#6676ac', .9, .45, '#7c4a70'],
  [21.4, '#070e24', '#101f42', '#24385c', '#8fb4e8', .8, '#40608f', .75, .95, '#24314c'],
  [24, '#050b1d', '#0b1a38', '#1a2f4e', '#8fb4e8', .85, '#3b5a8a', .75, 1, '#1d2b45'],
].map(k => [k[0], ...k.slice(1).map(v => typeof v === 'string' ? new THREE.Color(v) : v)]);
export function palette(h, zone, wet, fog) {
  let i = 0; while (i < KEY.length - 2 && h > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], k = sm(0, 1, (h - a[0]) / (b[0] - a[0])), m = j => typeof a[j] === 'number' ? lerp(a[j], b[j], k) : a[j].clone().lerp(b[j], k);
  const P = { top: m(1), mid: m(2), hor: m(3), sun: m(4), sunI: m(5), amb: m(6), ambI: m(7), stars: m(8), cloud: m(9), cover: .46 };
  if (zone === 'costa') { P.top.lerp(new THREE.Color('#1480cc'), .2 * (1 - P.stars)); P.ambI *= 1.1; }
  if (zone === 'abismo') { const d = .78; P.top.lerp(new THREE.Color('#030818'), d); P.mid.lerp(new THREE.Color('#0a2048'), d); P.hor.lerp(new THREE.Color('#15486c'), d); P.sun.lerp(new THREE.Color('#8fd0ff'), .8); P.sunI = lerp(P.sunI, 1.1, .8); P.amb.lerp(new THREE.Color('#3f74b0'), .8); P.ambI = .95; P.stars = Math.max(P.stars, .75); P.cloud.lerp(new THREE.Color('#16305a'), .85); P.aurora = 1; }
  const mixP = (o, d) => { for (const k in o) P[k].lerp(new THREE.Color(o[k]), d); };
  if (zone === 'manglar') { mixP({ mid: '#a8b878', hor: '#efd98c' }, .34 * (1 - P.stars)); mixP({ amb: '#a8c088' }, .4); }
  if (zone === 'fiordo') { mixP({ top: '#2c63a6', mid: '#a8c8e4', hor: '#e2ecf6' }, .3 * (1 - P.stars)); mixP({ amb: '#a4c4ea' }, .4); P.aurora = P.stars * .62; }
  if (zone === 'volcan') { mixP({ top: '#160b16' }, .74); mixP({ mid: '#46191f' }, .72); mixP({ hor: '#c24c1c' }, .62); mixP({ cloud: '#4a2828' }, .72); mixP({ sun: '#ff9a5a' }, .55); mixP({ amb: '#a06a62' }, .6); P.sunI *= .72; P.stars *= .45; }
  const g = new THREE.Color().copy(P.hor).lerp(P.mid, .5), l = g.r * .3 + g.g * .5 + g.b * .2, grey = new THREE.Color(l * .92, l, l * 1.1), w = Math.max(wet * .72, fog * .6); for (const c of ['top', 'mid', 'hor', 'cloud']) P[c].lerp(grey, w); P.sunI *= 1 - w * .72; P.stars *= 1 - w; P.cover = lerp(P.cover, .2, Math.max(wet, fog * .5)); P.fog = lerp(.0017, .014, fog) + wet * .0035 + ({ manglar: .0032, volcan: .0002 }[zone] || 0); P.wet = wet;
  const night = h < 5.4 || h > 20.4 || zone === 'abismo', ang = (h - 6) / 12 * Math.PI, s = Math.sin(ang), dir = night ? new THREE.Vector3(.34, .42, -.8) : new THREE.Vector3(Math.cos(ang) * .52, Math.max(s, .0) * .95 + .055, lerp(-.8, .55, sm(.35, .85, s))); P.dir = dir.normalize(); P.night = night ? 1 : 0;
  if (h > 19.4 && h <= 20.4) P.sunI *= lerp(1, .5, sm(19.4, 20.4, h)); P.fogC = P.hor.clone().lerp(P.mid, .6).lerp(P.top, .14); return P;
}

export class Sky {
  constructor() {
    this.u = { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uStars: { value: 0 }, uCover: { value: .5 }, uNight: { value: 0 }, uAur: { value: 0 }, uT: { value: 0 }, uFl: { value: 0 }, uN: { value: noiseTex() } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 vD;uniform vec3 uTop,uMid,uHor,uFog,uSunC,uCloud,uSun;uniform float uStars,uCover,uNight,uAur,uT,uFl;uniform sampler2D uN;
      float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uHor,uMid,smoothstep(0.,.24,y));c=mix(c,uTop,smoothstep(.16,.75,y));
        float s=max(dot(d,uSun),0.);float low=1.-smoothstep(.1,.5,uSun.y);
        c+=uSunC*(pow(s,6.)*.22*low+pow(s,40.)*.4)*(1.-uNight*.75);
        if(uStars>.01){vec3 q=floor(d*170.);float r=h1(q);vec3 f=fract(d*170.)-.5;c+=vec3(.8,.9,1.)*step(.9955,r)*smoothstep(.42,.05,length(f))*uStars*(.6+.5*sin(uT*2.+r*900.))*smoothstep(.02,.2,y)*1.4;
          float mw=texture2D(uN,vec2(d.x*.5+d.y*.4,d.z*.5)).r;c+=vec3(.12,.16,.3)*uStars*pow(mw,3.)*smoothstep(.45,0.,abs(d.x*.7+d.y*.5-.3))*1.3;}
        if(uAur>.01&&y>.02){for(int i=0;i<3;i++){float fi=float(i);vec2 p=d.xz/(d.y+.28)*(.5+fi*.13);float w=texture2D(uN,vec2(p.x*.12+uT*.004+fi*.3,.2+fi*.21)).r;float b=p.y+.95+fi*.28+(w-.5)*2.4;float cur=exp(-b*b*(b>0.?3.:26.));float ray=.55+.75*texture2D(uN,vec2(p.x*.9+uT*.01,fi*.4)).g;c+=mix(vec3(.05,.95,.62),vec3(.35,.25,1.),clamp(y*1.7+fi*.12,0.,1.))*cur*ray*uAur*.42*smoothstep(.03,.22,y);}}
        vec2 cp=d.xz/(d.y+.12);float n=texture2D(uN,cp*.055+uT*.0009).r*.58+texture2D(uN,cp*.17-uT*.0012).g*.27+texture2D(uN,cp*.43+uT*.002).g*.1+texture2D(uN,cp*.9).r*.05;float cl=smoothstep(uCover,uCover+.3,n)*smoothstep(.0,.13,d.y);
        float lit=clamp((texture2D(uN,cp*.055+uT*.0009+uSun.xz*.012).r-n)*2.4+.62,0.,1.);vec3 cc=mix(mix(uTop,uMid,.6)*.85,uCloud,lit)+uSunC*pow(s,7.)*.45*(1.-uNight*.7);c=mix(c,cc,cl*.86);
        float disc=smoothstep(uNight>.5?.99925:.99885,uNight>.5?.9995:.9993,s);vec3 moon=vec3(1.5,1.6,1.8)*(.65+.5*texture2D(uN,(d.xy-uSun.xy)*7.).r);c=mix(c,uNight>.5?moon:uSunC*7.,disc*(1.-cl*.85));if(uNight>.5)c+=vec3(.35,.5,.85)*pow(s,240.)*.7;
        c=mix(uFog,c,smoothstep(-.01,.09,d.y));c+=uFl*vec3(.5,.6,.9);gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; // lo último de lo opaco: solo se pinta el cielo que se ve
  }
  set(P) { const u = this.u; u.uTop.value.copy(P.top); u.uMid.value.copy(P.mid); u.uHor.value.copy(P.hor); u.uFog.value.copy(P.fogC); u.uSunC.value.copy(P.sun); u.uCloud.value.copy(P.cloud); u.uSun.value.copy(P.dir); u.uStars.value = P.stars; u.uCover.value = P.cover; u.uNight.value = P.night; u.uAur.value = P.aurora || 0; }
}

export const WATER = {
  mundo: { clr: .4, bed: '#cbb98c', deep: '#04425f', shal: '#2fc4bd', wave: .85, flow: [.04, .06], scale: .85, choppy: 1, swell: .62 },
  manglar: { clr: 1.9, bed: '#4a3c1e', deep: '#142614', shal: '#66762e', wave: .32, flow: [.01, .0], scale: 1.1, choppy: .6 },
  fiordo: { clr: 0.62, bed: '#5c6468', deep: '#062840', shal: '#3c90a6', wave: .58, flow: [.0, .04], scale: .9, choppy: .9, swell: .16 },
  volcan: { clr: 1.3, bed: '#1c1a1c', deep: '#0a1113', shal: '#34584c', wave: .5, flow: [.02, .02], scale: .95, choppy: .8 },
  lago: { clr: 0.62, bed: '#6a5c40', deep: '#062b3a', shal: '#2a7a70', wave: .42, flow: [.0, .0], scale: 1, choppy: .75, swell: .07 },
  rio: { clr: 0.42, bed: '#7a6e58', deep: '#0a3a44', shal: '#4f9c88', wave: .95, flow: [.1, .55], scale: 1.25, choppy: 1.1 },
  costa: { clr: .58, bed: '#c4b080', deep: '#056a94', shal: '#35dcd0', wave: .95, flow: [.05, .1], scale: .8, choppy: 1, swell: .3 },
  abismo: { clr: 1.2, bed: '#1c2c3c', deep: '#02101f', shal: '#0c5a74', wave: 1.05, flow: [-.04, .08], scale: .72, choppy: 1.1, glow: 1, swell: .34 },
};
// Mar de fondo: cuatro trenes de olas con cresta afilada. El sombreador y las barcas usan la misma fórmula.
const SW = [[.83, .55, 34, .44], [.35, .94, 21, .27], [.98, -.2, 13, .17], [-.3, .95, 7.6, .08]].map(([x, z, l, a]) => { const k = 6.2832 / l; return [x * k, z * k, Math.sqrt(9.8 * k), a]; });
export const swell = (x, z, t) => { let h = 0; for (const [a, b, w, m] of SW) h += m * (Math.exp(Math.sin(a * x + b * z - w * t) - 1) * 2 - .932); return h; };
const FL = [[60, 340], [40, 200], [24, 105], [14, 52]], glf = x => x.toFixed(5), SWELL = `uniform float uSw,uT;uniform vec3 uFlat;
      vec3 swell(vec2 p,float d){vec3 r=vec3(0.);float f,e;` + SW.map(([a, b, w, m], i) => `f=${glf(a)}*p.x+${glf(b)}*p.y-${glf(w)}*uT;e=exp(sin(f)-1.)*2.*${glf(m)}*smoothstep(${FL[i][1]}.,${FL[i][0]}.,d);r+=vec3(e-${glf(m * .932)}*smoothstep(${FL[i][1]}.,${FL[i][0]}.,d),e*cos(f)*vec2(${glf(a)},${glf(b)}));`).join('') + 'return r;}';
// Malla polar: muy fina junto a la cámara y ancha en el horizonte.
function seaGeo(n, m) { const p = [], I = []; for (let i = 0; i <= n; i++) { const r = 2400 * (Math.exp(i / n * 6.2) - 1) / (Math.exp(6.2) - 1); for (let j = 0; j < m; j++) { const a = (j + (i % 2) * .5) / m * 6.28319; p.push(Math.sin(a) * r, 0, Math.cos(a) * r); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; I.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); return g; }
export const HMAP = { x: -170, z: -270, w: 340, h: 340 };
export class Water {
  constructor(zone, heightFn, res, map = HMAP) {
    const W = WATER[zone], open = map !== HMAP, n = open ? 768 : 256, d = new Uint8Array(n * n * 4); this.open = open; this.hf = heightFn; this.sw = W.swell || 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, q = -heightFn(map.x + x / n * map.w, map.z + y / n * map.h); d[i] = (open ? Math.sqrt(clamp(q / 16)) : clamp(q / 6)) * 255; d[i + 3] = 255; } const ht = new THREE.DataTexture(d, n, n); ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true;
    this.rt = new THREE.WebGLRenderTarget(res, res, { type: THREE.HalfFloatType }); this.cam = new THREE.PerspectiveCamera(); this.tm = new THREE.Matrix4(); this.rings = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)); this.ri = 0;
    this.u = { uR: { value: this.rt.texture }, uTM: { value: this.tm }, uW: { value: waveTex() }, uN: { value: noiseTex() }, uD: { value: detailTex() }, uClr: { value: W.clr }, uBed: { value: new THREE.Color(W.bed) }, uH: { value: ht }, uDeep: { value: new THREE.Color(W.deep) }, uShal: { value: new THREE.Color(W.shal) }, uSun: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uFogC: { value: new THREE.Color() }, uFog: { value: .002 }, uT: { value: 0 }, uFlow: { value: new THREE.Vector2(...W.flow) }, uS: { value: W.scale }, uA: { value: W.wave }, uRain: { value: 0 }, uGlow: { value: W.glow || 0 }, uRing: { value: this.rings }, uHM: { value: new THREE.Vector4(map.x, map.z, map.w, map.h) }, uSw: { value: this.sw }, uFlat: { value: new THREE.Vector3(0, 0, 1) } };
    const g = res > 900 ? seaGeo(180, 190) : res > 500 ? seaGeo(130, 140) : seaGeo(80, 90);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ defines: { ...(res < 500 ? { LOW: 1 } : {}), ...(open ? { OPEN: 1 } : {}) }, uniforms: this.u, vertexShader: 'uniform mat4 uTM;uniform sampler2D uH;uniform vec4 uHM;varying vec4 vM;varying vec3 vP;varying vec2 vS;' + SWELL + `void main(){vec4 w=modelMatrix*vec4(position,1.);vM=uTM*w;float d=length(w.xz-cameraPosition.xz);vec2 u=(w.xz-uHM.xy)/uHM.zw;float q=(all(greaterThan(u,vec2(.002)))&&all(lessThan(u,vec2(.998))))?texture2D(uH,u).r:1.;
#ifdef OPEN
q*=q*2.7;
#endif
float k=uSw*smoothstep(0.,.75,q)*mix(1.,smoothstep(14.,70.,length(w.xz-uFlat.xy)),uFlat.z);float h=swell(w.xz,d).x;w.y+=h*k;vS=vec2(k,h);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: SWELL + `varying vec2 vS;uniform sampler2D uR,uW,uN,uH,uD;uniform float uClr;uniform vec3 uBed,uDeep,uShal,uSun,uSunC,uAmb,uFogC;uniform float uFog,uS,uA,uRain,uGlow;uniform vec2 uFlow;uniform vec4 uRing[8],uHM;varying vec4 vM;varying vec3 vP;
      vec2 w(vec2 p){return texture2D(uW,p).xy-.5;}
      
#ifdef OPEN
#define DEP(x) ((x)*(x)*16.)
#define DMAX 16.
#define WC .1
#define FN 1.9
#else
#define DEP(x) ((x)*6.)
#define DMAX 6.
#define WC .3
#define FN 1.
#endif
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      void main(){vec3 V=cameraPosition-vP;float d=length(V);V/=d;vec2 p=vP.xz*uS;vec2 fl=uFlow*uT;
        float gust=texture2D(uN,vP.xz*.006+uT*.004).r,ga=uA*mix(.35,1.3,smoothstep(.35,.65,gust));
        vec2 n=w((p-fl)*.021+uT*vec2(.004,.006))*1.+w((p-fl*1.3)*.067+uT*vec2(-.011,.007)).yx*.8+(w((p-fl*1.7)*.19+uT*vec2(.02,.017))*.6+w((p*mat2(.8,.6,-.6,.8)-fl*2.)*.47+uT*vec2(-.05,.035))*.34)*smoothstep(80.,6.,d)*FN;n*=ga*.5/(1.+d*.011);vec2 sl=-swell(vP.xz,d).yz*vS.x;n+=sl;
        float ringG=0.;for(int i=0;i<8;i++){vec4 r=uRing[i];float a=uT-r.z;if(r.w>0.&&a>0.&&a<5.){vec2 q=vP.xz-r.xy;float l=length(q)+.001;float e=exp(-abs(l-a*1.25)*1.5)*exp(-a*.75)*r.w;n+=q/l*cos(l*7.-a*10.)*e*.42;ringG+=e;}}
        if(uRain>.01&&d<45.){for(int k=0;k<2;k++){vec2 q=vP.xz*(1.6+float(k)*.7);vec2 id=floor(q);float r=h2(id+float(k)*7.);float a=fract(uT*1.1+r);vec2 c=fract(q)-.5-(vec2(h2(id+3.),h2(id+5.))-.5)*.5;float l=length(c);n+=c/(l+.01)*cos(l*42.-a*20.)*exp(-abs(l-a*.42)*16.)*(1.-a)*uRain*.38*step(r,uRain*.9)*smoothstep(45.,12.,d);}}
        vec3 N=normalize(vec3(n.x,1.,n.y));vec2 huv=(vP.xz-uHM.xy)/uHM.zw;float dep=(all(greaterThan(huv,vec2(.002)))&&all(lessThan(huv,vec2(.998))))?DEP(texture2D(uH,huv).r):DMAX;
        // bajo el muelle: sombra y anillos alrededor de los postes
        #ifndef OPEN
        vec2 dq=vec2(abs(vP.x)-1.42,vP.z-(vP.z>5.3?7.:vP.z>1.9?3.6:vP.z>-1.4?.2:-2.95));float dl=length(dq);if(dl<1.1){n+=dq/dl*cos(dl*34.-uT*3.2)*exp(-(dl-.14)*5.)*.05*(1.+uFlow.y);N=normalize(vec3(n.x,1.,n.y));}
        float ud=smoothstep(1.75,1.05,abs(vP.x-.15))*smoothstep(-3.5,-2.6,vP.z)*step(vP.z,9.);
        #else
        float ud=0.;
        #endif
        vec2 uv=vM.xy/vM.w+n*vec2(.2,.5)/(1.+d*.02);float sp1=(.004+.02*uA)*smoothstep(3.,90.,d);vec3 R=vec3(0.);
        #ifdef LOW
        const int TP=2;
        #else
        const int TP=5;
        #endif
        for(int k=0;k<TP;k++){float o=float(k)/float(TP-1)*2.-1.;R+=texture2D(uR,clamp(uv+vec2(n.y*.05*o,o*sp1),.002,.998)).rgb;}R/=float(TP);
        float cs=max(dot(N,V),0.);float F=.02+.98*pow(1.-min(cs+.035*uA,1.),5.);F=clamp(F*1.08,0.,1.);
        // fondo visto a través del agua, con refracción, absorción y cáusticas
        vec3 T=refract(-V,N,.752);float pt=min(dep/max(-T.y,.35),9.);vec2 bp=vP.xz+T.xz*pt;vec2 bu=(bp-uHM.xy)/uHM.zw;float d2=DEP(texture2D(uH,clamp(bu,0.,1.)).r);d2=mix(dep,d2,.6);
        vec4 q1=texture2D(uD,bp*.16),q2=texture2D(uD,bp*.55);float al=texture2D(uN,bp*.045).r;vec3 bed=uBed*(.4+q1.g*.5+q2.g*.45);bed=mix(bed,uBed*vec3(.4,.5,.28),smoothstep(.5,.68,al)*(uClr<.3?.35:.75));
        float c1=texture2D(uN,bp*.13+uT*.013).g-texture2D(uN,bp*.13*vec2(-1.,1.)+vec2(.4-uT*.011,uT*.009)).g,c2=1.;
        #ifndef LOW
        c2=texture2D(uN,bp*.21-uT*.012).g-texture2D(uN,bp*.21*vec2(1.,-1.)+vec2(uT*.013,.3)).g;
        #endif
        float ca=pow(clamp(1.-abs(c1)*5.,0.,1.),4.)+pow(clamp(1.-abs(c2)*5.,0.,1.),4.)*.6;
        vec3 body=mix(uShal,uDeep,1.-exp(-d2*.5));body*=uAmb*(.86+.3*gust);vec3 tr=exp(-uClr*(pt*.7+d2*.6)*mix(vec3(1.),1.7-uShal/max(max(uShal.r,uShal.g),uShal.b),.6));vec3 bl=bed*(uAmb*.9+uSunC*max(uSun.y,0.)*(.35+ca*1.5*exp(-d2*.35)));body=mix(body,bl,tr);
        body+=uShal*uSunC*.09*pow(max(dot(V,-normalize(vec3(uSun.x,0.,uSun.z))),0.),2.)*smoothstep(-.1,.4,n.x+n.y+.12);body+=uShal*(uSunC*.3+uAmb*.16)*smoothstep(-.1,.75,vS.y)*vS.x*(.35+.65*pow(max(dot(V,-normalize(vec3(uSun.x,0.,uSun.z))),0.),2.));body*=1.-ud*.62;
        vec3 col=mix(body,R,F);vec3 H=normalize(uSun+V);vec2 hn=(w(p*.93+uT*vec2(.06,-.04))+w(p*1.7-uT*vec2(.05,.07)))*.42*uA*smoothstep(60.,8.,d);float sp=pow(max(dot(normalize(vec3(n.x*1.5,1.,n.y*1.5)),H),0.),420.)*1.5+pow(max(dot(normalize(vec3(n.x*1.6+hn.x,1.,n.y*1.6+hn.y)),H),0.),1400.)*3.;col+=uSunC*sp*1.4*(1.-ud);
        // espuma: orla fina con encaje y olas que lamen la orilla
        vec2 fp=vP.xz-fl;float la=texture2D(uD,fp*.21+n*.12).a*.6+texture2D(uD,fp*.53-n*.1+uT*.006).a*.5,fn=texture2D(uN,vP.xz*.07+uT*.006).g;float wv=uFlow.y>.3?.5:.5+.5*sin(uT*.75+vP.x*.09+fn*7.);float ln=dep-(.05+wv*.16*uA)-(fn-.5)*.22;float foam=smoothstep(.09,.0,abs(ln))*.85*smoothstep(.1,.5,la+.12)+smoothstep(.02,-.12,ln)*la*.7;
        if(uA>.9){float ph=fract(dep*.42+uT*.085+fn*.5);foam=max(foam,smoothstep(.86,.98,ph)*smoothstep(1.,.985,ph)*smoothstep(2.3,.5,dep)*smoothstep(.12,.55,la)*.9*step(uFlow.y,.3));foam=max(foam,smoothstep(.62,.8,gust+n.x*.5)*smoothstep(.45,.85,la)*WC*step(uFlow.y,.3)*smoothstep(90.,20.,d));}
        float cr=smoothstep(.34,.72,vS.y+(gust-.5)*.9)*vS.x*1.5;foam=max(foam,cr*smoothstep(.5,.95,la+(fn-.5)*.4)*smoothstep(240.,30.,d));
        if(uFlow.y>.3){float ra=texture2D(uD,fp*vec2(.26,.11)+n*.25).a*.6+texture2D(uD,fp*vec2(.6,.24)-n*.2).a*.5;foam=max(foam,smoothstep(1.5,.15,dep)*smoothstep(.34,.85,ra+(fn-.5)*.7)*.85);}
        col=mix(col,(uAmb*.8+uSunC*.24)*vec3(.94,.98,1.),clamp(foam,0.,1.)*.86);
        if(uGlow>.01){float pl=texture2D(uN,vP.xz*.05+uT*.006).r*texture2D(uN,vP.xz*.31-uT*.01).g;vec3 gc=vec3(.03,.75,1.);col+=gc*smoothstep(.2,.62,pl)*.3*smoothstep(80.,4.,d);col+=gc*ringG*.9;vec2 q=vP.xz-vec2(3.,-44.);float l=length(q),a=atan(q.y,q.x);float sw=.55+.45*sin(a*3.+log(l+1.)*5.-uT*.7);col+=vec3(.02,.42,.75)*exp(-l*l/330.)*sw*1.1;}
        float f=1.-exp(-uFog*uFog*d*d*1.1);col=mix(col,uFogC,f*.93);gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.res = res; this.n = 0; this.every = 1;
  }
  // Ahorro: reflejo más pequeño y refrescado cada varios fotogramas (la proyección guardada sigue siendo la suya).
  lite(k) { this.every = [1, 2, 3][k]; const r = Math.round(this.res * [1, .75, .55][k]); if (r !== this.rt.width) { this.rt.setSize(r, r); this.n = 0; } }
  ring(x, z, t, a = 1) { this.rings[this.ri].set(x, z, t, a); this.ri = (this.ri + 1) % 8; }
  set(P) { const u = this.u; u.uSun.value.copy(P.dir); u.uSunC.value.copy(P.sun).multiplyScalar(P.sunI * .42); addC(u.uAmb.value.copy(P.amb).multiplyScalar(P.ambI * .95), P.sun, P.sunI * .1 * P.dir.y); u.uFogC.value.copy(P.fogC); u.uFog.value = P.fog; u.uRain.value = P.wet; }
  // Cámara espejo respecto a y=0 con plano cercano oblicuo para no dibujar lo sumergido.
  render(r, scene, cam) {
    if (this.n++ % this.every) return;
    const m = this.cam, p = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), R = new THREE.Matrix4().extractRotation(cam.matrixWorld), look = new THREE.Vector3(0, 0, -1).applyMatrix4(R).add(p); look.y *= -1; m.up.set(0, 1, 0).applyMatrix4(R); m.up.y *= -1; m.up.negate(); m.position.set(p.x, -p.y, p.z); m.lookAt(look); m.up.set(0, 1, 0);
    m.projectionMatrix.copy(cam.projectionMatrix); m.updateMatrixWorld(); m.matrixWorldInverse.copy(m.matrixWorld).invert();
    this.tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), .02).applyMatrix4(m.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = m.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert(); this.mesh.visible = false; const o = r.getRenderTarget(); r.setRenderTarget(this.rt); r.clear(); r.render(scene, m); r.setRenderTarget(o); this.mesh.visible = true;
  }
  // Altura real del agua en un punto, para barcas, boyas y nadadores.
  height(x, z, t) { const f = this.u.uFlat.value, q = this.open ? Math.max(0, -this.hf(x, z)) / 5.9 : 1, k = this.sw * sm(0, .75, q) * lerp(1, sm(14, 70, Math.hypot(x - f.x, z - f.y)), f.z); return swell(x, z, t) * k; }
  dispose() { this.rt.dispose(); this.u.uH.value.dispose(); }
}
