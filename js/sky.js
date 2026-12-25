// Cielo procedural, paletas por hora y agua con reflejo plano, ondas y espuma.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, sm, noise, fbm, rng, addC } from './util.js';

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
        vec2 cp=d.xz/(d.y+.12);float n=texture2D(uN,cp*.055+uT*.0009).r*.62+texture2D(uN,cp*.17-uT*.0012).g*.33+.025;float cl=smoothstep(uCover,uCover+.3,n)*smoothstep(.0,.13,d.y);
        float lit=clamp((texture2D(uN,cp*.055+uT*.0009+uSun.xz*.012).r-n)*2.4+.62,0.,1.);vec3 cc=mix(mix(uTop,uMid,.6)*.85,uCloud,lit)+uSunC*pow(s,7.)*.45*(1.-uNight*.7);c=mix(c,cc,cl*.86);
        float disc=smoothstep(uNight>.5?.99925:.99885,uNight>.5?.9995:.9993,s);vec3 moon=vec3(1.5,1.6,1.8)*(.65+.5*texture2D(uN,(d.xy-uSun.xy)*7.).r);c=mix(c,uNight>.5?moon:uSunC*7.,disc*(1.-cl*.85));if(uNight>.5)c+=vec3(.35,.5,.85)*pow(s,240.)*.7;
        c=mix(uFog,c,smoothstep(-.01,.09,d.y));c+=uFl*vec3(.5,.6,.9);gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -10;
  }
  set(P) { const u = this.u; u.uTop.value.copy(P.top); u.uMid.value.copy(P.mid); u.uHor.value.copy(P.hor); u.uFog.value.copy(P.fogC); u.uSunC.value.copy(P.sun); u.uCloud.value.copy(P.cloud); u.uSun.value.copy(P.dir); u.uStars.value = P.stars; u.uCover.value = P.cover; u.uNight.value = P.night; u.uAur.value = P.aurora || 0; }
}

export const WATER = {
  manglar: { deep: '#142614', shal: '#66762e', wave: .32, flow: [.01, .0], scale: 1.1, choppy: .6 },
  fiordo: { deep: '#062840', shal: '#3c90a6', wave: .58, flow: [.0, .04], scale: .9, choppy: .9 },
  volcan: { deep: '#0a1113', shal: '#34584c', wave: .5, flow: [.02, .02], scale: .95, choppy: .8 },
  lago: { deep: '#062b3a', shal: '#2a7a70', wave: .42, flow: [.0, .0], scale: 1, choppy: .75 },
  rio: { deep: '#0a3a44', shal: '#4f9c88', wave: .95, flow: [.1, .55], scale: 1.25, choppy: 1.1 },
  costa: { deep: '#056a94', shal: '#35dcd0', wave: .95, flow: [.05, .1], scale: .8, choppy: 1 },
  abismo: { deep: '#02101f', shal: '#0c5a74', wave: 1.05, flow: [-.04, .08], scale: .72, choppy: 1.1, glow: 1 },
};
export const HMAP = { x: -170, z: -270, w: 340, h: 340 };
export class Water {
  constructor(zone, heightFn, res) {
    const W = WATER[zone], n = 256, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = clamp(-heightFn(HMAP.x + x / n * HMAP.w, HMAP.z + y / n * HMAP.h) / 6) * 255; d[i + 3] = 255; } const ht = new THREE.DataTexture(d, n, n); ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true;
    this.rt = new THREE.WebGLRenderTarget(res, res, { type: THREE.HalfFloatType }); this.cam = new THREE.PerspectiveCamera(); this.tm = new THREE.Matrix4(); this.rings = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)); this.ri = 0;
    this.u = { uR: { value: this.rt.texture }, uTM: { value: this.tm }, uW: { value: waveTex() }, uN: { value: noiseTex() }, uH: { value: ht }, uDeep: { value: new THREE.Color(W.deep) }, uShal: { value: new THREE.Color(W.shal) }, uSun: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uFogC: { value: new THREE.Color() }, uFog: { value: .002 }, uT: { value: 0 }, uFlow: { value: new THREE.Vector2(...W.flow) }, uS: { value: W.scale }, uA: { value: W.wave }, uRain: { value: 0 }, uGlow: { value: W.glow || 0 }, uRing: { value: this.rings }, uHM: { value: new THREE.Vector4(HMAP.x, HMAP.z, HMAP.w, HMAP.h) } };
    const g = new THREE.CircleGeometry(1400, 48); g.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'uniform mat4 uTM;varying vec4 vM;varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vM=uTM*w;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform sampler2D uR,uW,uN,uH;uniform vec3 uDeep,uShal,uSun,uSunC,uAmb,uFogC;uniform float uFog,uT,uS,uA,uRain,uGlow;uniform vec2 uFlow;uniform vec4 uRing[8],uHM;varying vec4 vM;varying vec3 vP;
      vec2 w(vec2 p){return texture2D(uW,p).xy-.5;}
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      void main(){vec3 V=cameraPosition-vP;float d=length(V);V/=d;vec2 p=vP.xz*uS;vec2 fl=uFlow*uT;
        vec2 n=w((p-fl)*.021+uT*vec2(.004,.006))*1.1+w((p-fl*1.3)*.067+uT*vec2(-.011,.007))*.8+w((p-fl*1.7)*.19+uT*vec2(.02,.017))*.55*smoothstep(70.,5.,d);
        float gust=texture2D(uN,vP.xz*.006+uT*.004).r;n*=uA*mix(.35,1.35,smoothstep(.35,.65,gust))*.5;n*=1./(1.+d*.006);
        float ringG=0.;for(int i=0;i<8;i++){vec4 r=uRing[i];float a=uT-r.z;if(r.w>0.&&a>0.&&a<5.){vec2 q=vP.xz-r.xy;float l=length(q)+.001;float e=exp(-abs(l-a*1.25)*1.5)*exp(-a*.75)*r.w;n+=q/l*cos(l*7.-a*10.)*e*.42;ringG+=e;}}
        if(uRain>.01&&d<45.){for(int k=0;k<2;k++){vec2 q=vP.xz*(1.6+float(k)*.7);vec2 id=floor(q);float r=h2(id+float(k)*7.);float a=fract(uT*1.1+r);vec2 c=fract(q)-.5-(vec2(h2(id+3.),h2(id+5.))-.5)*.5;float l=length(c);n+=c/(l+.01)*cos(l*42.-a*20.)*exp(-abs(l-a*.42)*16.)*(1.-a)*uRain*.38*step(r,uRain*.9)*smoothstep(45.,12.,d);}}
        vec3 N=normalize(vec3(n.x,1.,n.y));vec2 huv=(vP.xz-uHM.xy)/uHM.zw;float dep=(all(greaterThan(huv,vec2(.002)))&&all(lessThan(huv,vec2(.998))))?texture2D(uH,huv).r*6.:6.;
        vec2 uv=vM.xy/vM.w+n*vec2(.42,.62)*(1./(1.+d*.012));vec3 R=texture2D(uR,clamp(uv,.002,.998)).rgb;
        float F=.025+.975*pow(1.-max(dot(N,V),0.),5.);F=clamp(F*1.12,0.,1.);
        vec3 body=mix(uShal,uDeep,1.-exp(-dep*.62));body*=uAmb;body+=uShal*uSunC*.09*pow(max(dot(V,-normalize(vec3(uSun.x,0.,uSun.z))),0.),2.)*smoothstep(-.1,.4,n.x+n.y+.12);
        vec3 col=mix(body,R,F);vec3 H=normalize(uSun+V);float sp=pow(max(dot(normalize(vec3(n.x*1.5,1.,n.y*1.5)),H),0.),520.);col+=uSunC*sp*2.6;
        float fn=texture2D(uN,vP.xz*.09-fl*.09+uT*.01).r*.6+texture2D(uN,vP.xz*.33-fl*.33-uT*.012).g*.5;float foam=smoothstep(.55,.0,dep+(fn-.5)*1.1-.06*sin(uT*1.1+vP.x*.2))*smoothstep(.32,.62,fn);
        if(uFlow.y>.3)foam=max(foam,smoothstep(1.7,.1,dep)*smoothstep(.55,.72,fn)*.85);
        col=mix(col,(uAmb*.75+uSunC*.22)*vec3(.92,.98,1.),foam*.8);
        if(uGlow>.01){float pl=texture2D(uN,vP.xz*.05+uT*.006).r*texture2D(uN,vP.xz*.31-uT*.01).g;vec3 gc=vec3(.03,.75,1.);col+=gc*smoothstep(.2,.62,pl)*.3*smoothstep(80.,4.,d);col+=gc*ringG*.9;vec2 q=vP.xz-vec2(3.,-44.);float l=length(q),a=atan(q.y,q.x);float sw=.55+.45*sin(a*3.+log(l+1.)*5.-uT*.7);col+=vec3(.02,.42,.75)*exp(-l*l/330.)*sw*1.1;}
        float f=1.-exp(-uFog*uFog*d*d*1.1);col=mix(col,uFogC,f*.93);gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.mesh.frustumCulled = false;
  }
  ring(x, z, t, a = 1) { this.rings[this.ri].set(x, z, t, a); this.ri = (this.ri + 1) % 8; }
  set(P) { const u = this.u; u.uSun.value.copy(P.dir); u.uSunC.value.copy(P.sun).multiplyScalar(P.sunI * .42); addC(u.uAmb.value.copy(P.amb).multiplyScalar(P.ambI * .95), P.sun, P.sunI * .1 * P.dir.y); u.uFogC.value.copy(P.fogC); u.uFog.value = P.fog; u.uRain.value = P.wet; }
  // Cámara espejo respecto a y=0 con plano cercano oblicuo para no dibujar lo sumergido.
  render(r, scene, cam) {
    const m = this.cam, p = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), R = new THREE.Matrix4().extractRotation(cam.matrixWorld), look = new THREE.Vector3(0, 0, -1).applyMatrix4(R).add(p); look.y *= -1; m.up.set(0, 1, 0).applyMatrix4(R); m.up.y *= -1; m.up.negate(); m.position.set(p.x, -p.y, p.z); m.lookAt(look); m.up.set(0, 1, 0);
    m.projectionMatrix.copy(cam.projectionMatrix); m.updateMatrixWorld(); m.matrixWorldInverse.copy(m.matrixWorld).invert();
    this.tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), .02).applyMatrix4(m.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = m.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert(); this.mesh.visible = false; const o = r.getRenderTarget(); r.setRenderTarget(this.rt); r.clear(); r.render(scene, m); r.setRenderTarget(o); this.mesh.visible = true;
  }
  dispose() { this.rt.dispose(); this.u.uH.value.dispose(); }
}
