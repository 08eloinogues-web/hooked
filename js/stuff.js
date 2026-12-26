// Materiales sólidos generados por código (madera, cuero, piedra, tela, metal…) y formas de mobiliario.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, sm, noise, fbm, rng, canvas, tex } from './util.js';
import { sheet, limb, cord, ball } from './person.js';
export { sheet, limb, cord, ball };

// [tipo, rugosidad, metal]
export const S = { flat: [0, .55, 0], gloss: [0, .12, 0], wax: [0, .45, 0], wood: [1, .58, 0], varnish: [1, .3, 0], log: [2, .72, 0], bark: [3, .95, 0], leather: [4, .42, 0], cloth: [5, .95, 0], stone: [6, .9, 0], paint: [7, .5, 0], iron: [8, .55, 1], brass: [8, .27, 1], steel: [8, .2, 1], sand: [9, .97, 0], velvet: [5, .8, 0], paper: [10, .92, 0] };

export function stuff({ room = false, sway = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    if (sway) s.uniforms.uT = sway;
    s.vertexShader = `attribute vec3 aL;attribute vec4 aS;varying vec3 vL,vW;varying vec4 vS;${sway ? 'uniform float uT;' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvL=aL;vS=aS;vW=(modelMatrix*vec4(position,1.)).xyz;${sway ? 'float bh=max(0.,transformed.y-.74);transformed.x+=sin(uT*1.1+aS.w*40.+bh*7.)*bh*.09;transformed.z+=cos(uT*.8+aS.w*31.)*bh*.04;' : ''}`);
    s.fragmentShader = `varying vec3 vL,vW;varying vec4 vS;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fade(vec3 q){vec3 w=fwidth(q);return 1.-smoothstep(.3,.9,max(w.x,max(w.y,w.z)));}
vec2 cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=vec2(x,y),o=vec2(h3(vec3(i+g,1.)),h3(vec3(i+g,7.)));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return vec2(a,b-a);}
void feel(out vec3 c,out float r,out float h){
  float k=vS.x;vec3 p=vL;c=vec3(1.);r=1.;h=0.;if(k<.5)return;
  vec3 fn=abs(normalize(cross(dFdx(p),dFdy(p))+1e-9));vec2 q=fn.y>.6?p.xz:fn.x>.6?p.zy:p.xy;
  if(k<2.5||(k>6.5&&k<7.5)){
    float w=n3(vec3(p.x*7.,p.y*1.3,p.z*7.));vec3 f1=vec3(p.x*230.,p.y*10.,p.z*230.);float fa=fade(f1);
    float R=length(p.xz+(w-.5)*.05)*78.+w*1.2,rg=fract(R),late=smoothstep(.35,.93,rg)*(1.-smoothstep(.93,1.,rg))*(1.-smoothstep(.3,.9,fwidth(R)));
    float fi=mix(.5,n3(f1),fa),st=n3(vec3(p.x*38.,p.y*1.6,p.z*38.));
    bool lg=k>1.5&&k<2.5;float t=lg?(1.02-.2*late)*(.78+.26*st+.18*fi):(1.08-.36*late)*(.74+.36*st+.2*fi);
    if(k>6.5){float ch=smoothstep(.81,.83,n3(p*vec3(9.,5.,9.))*.6+n3(p*47.)*.4);c=mix(vec3(.9+.14*st)*(.95+.1*fi),vec3(.62,.42,.26)*t*.7,ch);h=(fi-.5)*.0004-ch*.0008;r=mix(1.,1.5,ch);return;}
    h=(fi-.5)*.0007-late*.0002;r=.86+.3*fi+.12*late;
    if(k>1.5){float cr=1.-smoothstep(.0,.05,abs(n3(vec3(p.x*17.,p.y*.75,p.z*17.))-.5)),kn=length(vec2(fract(p.y*.83+.3)-.5,(n3(vec3(floor(p.y*.83+.3),3.,vS.w*50.))-.5)*.5+atan(p.x,p.z)*.16)*vec2(1.2,1.));float kk=1.-smoothstep(.012,.06,kn);t*=1.-.5*cr*(1.-kk);t*=mix(1.,.5+.1*sin(kn*200.),kk*.7);h-=cr*.004-kk*.003;r+=cr*.3;}
    c=vec3(t,pow(t,1.13),pow(t,1.3));return;}
  if(k<3.5){vec2 g=cell(vec2(atan(p.x,p.z)*5.,p.y*11.+n3(p*30.)));float e=smoothstep(.0,.22,g.y),n=n3(p*vec3(120.,60.,120.));c=vec3(.3+.75*e)*(.7+.6*n);h=e*.006+n*.002;return;}
  if(k<4.5){vec2 g=cell(q*230.);float fa=fade(vec3(q*230.,0.)),e=mix(.6,smoothstep(.0,.35,g.y),fa),w=n3(p*9.),cr=1.-smoothstep(0.,.035,abs(n3(p*21.+w)-.5));c=vec3(.76+.42*w)*(.82+.2*e)*(1.-.22*cr);h=e*.0003-cr*.0009;r=.85+.35*w+.25*(1.-e);return;}
  if(k<5.5){vec2 g=q*430.;float fa=fade(vec3(g,0.)),v=sin(g.x*3.1416)*sin(g.y*3.1416),n=n3(p*70.);c=vec3(.86+.22*n)*(1.+.26*v*fa);h=v*.0004*fa+n*.0005;return;}
  if(k<6.5){float a=n3(p*7.),b=n3(p*31.),d=n3(p*110.);c=mix(vec3(1.),vec3(1.1,.97,.8),smoothstep(.45,.8,a))*(.55+.45*a+.32*b+.22*d);c=mix(c,vec3(.55,.62,.42),smoothstep(.62,.8,n3(p*13.+9.))*.35);h=a*.004+b*.004+d*.0014;r=.9+.2*b;return;}
  if(k<8.5){float a=n3(p*26.),b=n3(p*150.),d=n3(p*vec3(420.,12.,420.));float dk=vS.y>.4?1.:0.;c=vec3(mix(.86+.18*a+.08*d,.6+.5*a+.25*b,dk));r=mix(.75+.7*a*a+.2*d,.8+.5*b,dk);h=mix(.0002*b,.0022*a+.0004*b,dk);return;}
  if(k<9.5){vec3 g=p*620.;float fa=fade(g),n=mix(.5,n3(g),fa),b=n3(p*24.);c=vec3(.66+.5*n)*(.86+.25*b);h=n*.0009;return;}
  float n=n3(p*46.),b=n3(p*8.);c=vec3(.78+.16*n+.14*b);h=n*.0003;
}
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nvec3 kC;float kR,kH;feel(kC,kR,kH);diffuseColor.rgb*=kC;${room ? 'vec3 e3=smoothstep(vec3(-.1,-.12,-.1),vec3(.75,.7,.75),vec3(4.-abs(vW.x),min(vW.y,3.25-vW.y),3.-abs(vW.z)));diffuseColor.rgb*=mix(.4,1.,e3.x*.4+e3.y*.3+e3.z*.3)*mix(.72,1.,e3.x*e3.y*e3.z);' : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vS.y*kR,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vS.z;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if(vS.x>.5){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(clamp(dFdx(kH),-.01,.01)*r1+clamp(dFdy(kH),-.01,.01)*r2);normal=normalize((abs(dt)+1e-7)*normal-g);}`);
  }; m.customProgramCacheKey = () => 'stuff' + room + !!sway; return m;
}

// Acumula piezas en una sola malla y recuerda la posición local de cada una para que la veta siga a la pieza.
export class Kit {
  constructor(seed = 1) { this.p = []; this.n = []; this.l = []; this.s = []; this.c = []; this.i = []; this.r = rng(seed); }
  add(geo, m, c = 1, k = S.flat, o = {}) {
    const P = geo.attributes.position, N = geo.attributes.normal, b = this.p.length / 3, v = new THREE.Vector3(), nm = m && new THREE.Matrix3().getNormalMatrix(m), sd = this.r(), sc = m ? new THREE.Vector3().setFromMatrixScale(m) : new THREE.Vector3(1, 1, 1); geo.computeBoundingBox(); const z = geo.boundingBox.getSize(new THREE.Vector3()).multiply(sc), ax = o.ax ?? (z.x >= z.y && z.x >= z.z ? 0 : z.z > z.y ? 2 : 1), pith = o.pith || k[0] === 2 || k[0] === 3 ? 0 : .05 + sd * .09, col = typeof c === 'function' ? c : null, C = typeof c === 'number' ? [c, c, c] : c, vr = 1 + (sd - .5) * (o.vary ?? (k[0] === 1 || k[0] === 2 ? .3 : 0)), dy = sd * 37;
    const A = P.array, B = N.array, e = (m || new THREE.Matrix4()).elements, f = (nm || new THREE.Matrix3()).elements, R = o.r ?? k[1];
    for (let i = 0; i < P.count; i++) { const X = A[i * 3], Y = A[i * 3 + 1], Z = A[i * 3 + 2], q = col ? col(v.set(X, Y, Z)) : C, x = X * sc.x, y = Y * sc.y, w = Z * sc.z; this.c.push(q[0] * vr, q[1] * vr, q[2] * vr); if (ax === 0) this.l.push(y + pith, x + dy, w + pith * .4); else if (ax === 2) this.l.push(x + pith, w + dy, y + pith * .4); else this.l.push(x + pith, y + dy, w + pith * .4); this.p.push(e[0] * X + e[4] * Y + e[8] * Z + e[12], e[1] * X + e[5] * Y + e[9] * Z + e[13], e[2] * X + e[6] * Y + e[10] * Z + e[14]); const a = B[i * 3], c2 = B[i * 3 + 1], d = B[i * 3 + 2], nx = f[0] * a + f[3] * c2 + f[6] * d, ny = f[1] * a + f[4] * c2 + f[7] * d, nz = f[2] * a + f[5] * c2 + f[8] * d, l = Math.hypot(nx, ny, nz) || 1; this.n.push(nx / l, ny / l, nz / l); this.s.push(k[0], R, k[2], sd); }
    if (geo.index) for (const q of geo.index.array) this.i.push(q + b); else for (let i = 0; i < P.count; i++) this.i.push(i + b); return this;
  }
  mesh(o) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['aL', this.l, 3], ['aS', this.s, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); const m = new THREE.Mesh(g, stuff(o)); m.castShadow = m.receiveShadow = true; return m; }
}

// Caja con cantos redondeados de radio r (no proporcional al tamaño).
export function rbox(w, h, d, r = .008, k = 2, seg = [1, 1, 1]) {
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); const H = [w / 2, h / 2, d / 2], line = (a, n) => { const l = []; for (let i = 0; i < k; i++) l.push(-(H[a] - r) - r * Math.tan((1 - i / k) * Math.PI / 4)); for (let i = 0; i <= n; i++) l.push(lerp(-(H[a] - r), H[a] - r, i / n)); for (let i = 1; i <= k; i++) l.push(H[a] - r + r * Math.tan(i / k * Math.PI / 4)); return l; }, L = seg.map((n, a) => line(a, n)), P = [], N = [], I = [];
  for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const b = (a + 1) % 3, c = (a + 2) % 3, o = P.length / 3, nb = L[b].length, nc = L[c].length; for (const x of L[b]) for (const y of L[c]) { const v = []; v[a] = s * H[a]; v[b] = x; v[c] = y; const q = v.map((z, i) => clamp(z, -(H[i] - r), H[i] - r)), e = v.map((z, i) => z - q[i]), l = Math.hypot(...e) || 1; for (let i = 0; i < 3; i++) { P.push(q[i] + e[i] / l * r); N.push(e[i] / l); } } for (let i = 0; i < nb - 1; i++) for (let j = 0; j < nc - 1; j++) { const p = o + i * nc + j; s > 0 ? I.push(p, p + nc, p + nc + 1, p, p + nc + 1, p + 1) : I.push(p, p + nc + 1, p + nc, p, p + 1, p + nc + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
export const lathe = (p, n = 32) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n), cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), torus = (r, t, a = 10, b = 32, arc) => new THREE.TorusGeometry(r, t, a, b, arc);
// Torneado suave: perfil [radio, altura] interpolado.
export const turned = (p, n = 24, k = 5) => { const c = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], q[1], 0)), false, 'catmullrom', .35), l = c.getPoints(p.length * k).map(v => new THREE.Vector2(Math.max(0, v.x), v.y)); return new THREE.LatheGeometry([new THREE.Vector2(0, p[0][1]), ...l, new THREE.Vector2(0, p[p.length - 1][1])], n); };
// Cojín relleno con arrugas suaves; e: cuadratura de las esquinas.
export const cushion = (w, h, d, e = .3, sd = 1, wr = .006, n = 30) => sheet(Math.ceil(n * .7), n * 2, (i, j) => { const a = (i - .5) * Math.PI, b = j * 2 * Math.PI, s = (x, q) => Math.sign(x) * Math.abs(x) ** q, x = s(Math.cos(a), .28) * s(Math.sin(b), e), z = s(Math.cos(a), .28) * s(Math.cos(b), e), y = s(Math.sin(a), .62), k = 1 + wr * 10 * (fbm(x * 2 + sd * 9 + 20, z * 2 + y * 2 + 20, 3) - .5); return [w / 2 * x * (1 + (k - 1) * .4), h / 2 * y * k * (1 - .16 * Math.max(0, x * x * z * z)), d / 2 * z * (1 + (k - 1) * .4)]; }, true);
// Ribete a lo largo del canto de un cojín.
export const piping = (w, d, r = .007, e = .3) => { const p = []; for (let i = 0; i <= 48; i++) { const b = i / 48 * 6.2832, s = x => Math.sign(x) * Math.abs(x) ** e; p.push([w / 2 * s(Math.sin(b)), 0, d / 2 * s(Math.cos(b))]); } return cord(p, r, 96, 7, 0); };
// Panel capitoné: rombos de a×b con botones; devuelve además dónde van los botones.
export function tufted(w, h, dp, a, b, bend = 0) { const pts = [], f = (x, y) => { const u = x / a + y / b, v = x / a - y / b, c = Math.abs(Math.sin(u * Math.PI) * Math.sin(v * Math.PI)) ** .42, ed = Math.min(1, (w / 2 - Math.abs(x)) / .05, (h / 2 - Math.abs(y)) / .05); return dp * (.35 + .65 * c) * Math.sqrt(Math.max(0, ed)) + bend * (1 - (2 * y / h) ** 2); }; for (let i = -9; i < 10; i++) for (let j = -9; j < 10; j++) { const x = (i + j) * a / 2, y = (i - j) * b / 2; if (Math.abs(x) < w / 2 - .06 && Math.abs(y) < h / 2 - .06) pts.push([x, y, f(x, y)]); } return { geo: sheet(Math.round(h * 90), Math.round(w * 90), (i, j) => { const x = (j - .5) * w, y = (i - .5) * h; return [x, y, f(x, y)]; }), pts }; }
// Tronco irregular a lo largo de Y.
export const trunk = (len, r, sd = 1, k = .06, n = 18, m = 0) => { m ||= Math.max(4, Math.round(len * 5)); return sheet(m + 4, n, (i, j) => { const q = Math.round(i * (m + 4)), t = clamp((q - 2) / m), e = q < 1 || q > m + 3 ? 0 : 1, a = j * 6.2832, R = r * e * (1 + k * (fbm(Math.cos(a) * 1.3 + 20 + sd * 7, t * len * 2.2 + Math.sin(a) * 1.3 + 20, 3) - .5) * 2); return [Math.sin(a) * R, (t - .5) * len, Math.cos(a) * R]; }, true); };
// Piedra labrada a mano de w×h×d.
export const rock = (w, h, d, sd = 1, n = 14, e = .42) => sheet(Math.ceil(n * .7), n, (i, j) => { const a = (i - .5) * Math.PI, b = j * 2 * Math.PI, s = x => Math.sign(x) * Math.abs(x) ** e, x = s(Math.cos(a)) * s(Math.sin(b)), y = s(Math.sin(a)), z = s(Math.cos(a)) * s(Math.cos(b)), k = .9 + .24 * (fbm(x * 1.4 + sd * 3.7 + 20, y * 1.4 + z * 1.2 + 20 + sd, 3) - .3); return [w / 2 * x * k, h / 2 * y * k, d / 2 * z * k]; }, true);
// Marco a inglete: perfil [hacia fuera, saliente].
export function moulding(w, h, pr) { const p = [], I = [], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let s = 0; s < 4; s++) for (let i = 0; i < pr.length - 1; i++) { const o = p.length / 3, q = (c, r) => p.push(c[0] * (w / 2 + r[0]), c[1] * (h / 2 + r[0]), r[1]); q(C[s], pr[i]); q(C[(s + 1) % 4], pr[i]); q(C[(s + 1) % 4], pr[i + 1]); q(C[s], pr[i + 1]); I.push(o, o + 2, o + 1, o, o + 3, o + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
export const chain = (K, a, b, c, k, r = .012) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = Math.max(2, Math.round(A.distanceTo(B) / (r * 2.5))), d = B.clone().sub(A).normalize(), Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), g = torus(r, r * .24, 6, 14); g.scale(.72, 1.25, 1); for (let i = 0; i < n; i++) { const m = new THREE.Matrix4().compose(A.clone().lerp(B, (i + .5) / n), Q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i % 2 * Math.PI / 2)), new THREE.Vector3(1, 1, 1)); K.add(g, m, c, k); } };

// Llama que siempre mira a la cámara.
export function flame(w, h, T, seed = 0, pow = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uT: T, uS: { value: seed }, uW: { value: new THREE.Vector2(w, h) }, uP: { value: pow } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;uniform vec2 uW;void main(){v=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 rt=normalize(cross(up,vec3(0.,0.,1.)));c.xyz+=rt*position.x*uW.x+up*(position.y+.5)*uW.y;gl_Position=projectionMatrix*c;}',
    fragmentShader: `varying vec2 v;uniform float uT,uS,uP;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float t=uT*1.7+uS*9.;vec2 q=vec2(v.x-.5,v.y);q.x+=(n(vec2(q.y*2.6-t*1.3,uS*7.+t*.3))-.5)*.34*q.y;float f=n(vec2(q.x*6.+uS*5.,q.y*3.-t*2.1))*.6+n(vec2(q.x*13.,q.y*6.5-t*3.3))*.4;float w=.4*pow(max(0.,1.-q.y),.62)*smoothstep(-.06,.16,q.y);float d=1.-abs(q.x)/max(w,.001);float a=smoothstep(.0,.75,d+(f-.62)*(.5+1.5*q.y))*smoothstep(1.,.65,q.y);vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.5,.1),smoothstep(.1,.6,a));c=mix(c,vec3(1.,.86,.5),smoothstep(.55,1.,a*(1.15-q.y*.6)));c=mix(c,vec3(.2,.35,1.),smoothstep(.12,0.,q.y)*.35);gl_FragColor=vec4(c*a*2.1*uP,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = 3; return m;
}
// Sombra de contacto bajo un mueble.
let blobT; export function blob(w, d, a = .55) { if (!blobT) { blobT = tex(canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.55, '#888'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), false); blobT.userData.shared = true; } const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, alphaMap: blobT, transparent: true, opacity: a, depthWrite: false })); m.position.y = .045; m.renderOrder = 1; return m; }
