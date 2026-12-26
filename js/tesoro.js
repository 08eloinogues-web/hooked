// Cofres y caja del muelle en 3D, y las luces que anuncian lo que viene: brillo bajo el agua, destello del salto y calor de la caña.
import * as THREE from '../vendor/three.module.min.js';
import { Kit, S, rbox, turned, torus, cyl } from './stuff.js';
import { cord, ball, sheet } from './person.js';
import { M, clamp, lerp, sm, rng, noise, canvas, tex, dispose } from './util.js';
import { glowTex } from './fish.js';
import { toWorld } from './nav.js';
import { RARITY } from './data.js';
import { VARIANTS } from './variants.js';
import { CHESTS } from './premios.js';

// Destello: planos que miran a la cámara y se apagan antes de tocar el agua, para que no se vea ningún corte.
const beam = map => { const q = { m: { value: map }, c: { value: new THREE.Color() }, o: { value: 0 }, r: { value: 0 } }, o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: q, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;varying float y;void main(){v=uv-.5;vec4 p=modelMatrix*vec4(position,1.);y=p.y;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec2 v;varying float y;uniform sampler2D m;uniform vec3 c;uniform float o,r;void main(){vec2 q=mat2(cos(r),sin(r),-sin(r),cos(r))*v;float d=length(v);if(d>.5)discard;gl_FragColor=vec4(c,texture2D(m,q+.5).a*o*smoothstep(0.,1.1,y)*smoothstep(.5,.36,d));\n#include <colorspace_fragment>\n}' })); o.layers.set(1); o.visible = false; o.frustumCulled = false; o.userData.u = q; return o; };
const Q0 = new THREE.Quaternion(), face = (o, cam) => o.quaternion.copy(o.parent.getWorldQuaternion(Q0).invert().multiply(cam.quaternion));
const GOLD = [.86, .55, .16], TAU = Math.PI * 2;
// Metal y madera de cada cofre: los herrajes delatan lo que vale.
const LOOKS = [
  { wood: [.3, .175, .09], metal: [.11, .1, .095], mat: S.iron, trim: [.16, .14, .125], studs: 0 },
  { wood: [.21, .13, .085], metal: [.62, .65, .68], mat: S.steel, trim: [.74, .77, .8], studs: 1 },
  { wood: [.2, .055, .035], metal: GOLD, mat: S.brass, trim: [.95, .66, .24], studs: 1 },
  { wood: [.035, .085, .1], metal: [.2, .42, .42], mat: S.brass, trim: [.35, .75, .72], studs: 1 },
];
const W = .8, D = .5, H = .34, R = D / 2, RISE = .2;
// Un arco de la tapa entre dos ángulos.
const arch = (x0, x1, r, k = 1, a0 = 0, a1 = 1, n = 16) => sheet(n, 2, (i, j) => { const a = lerp(a0, a1, i) * Math.PI; return [lerp(x0, x1, j), Math.sin(a) * RISE * (r / R) * k, -Math.cos(a) * r]; });
export function buildChest(kind) {
  const L = LOOKS[kind], root = new THREE.Group(), B = new Kit(4 + kind), T = new Kit(9 + kind), rn = rng(3 + kind), old = c => c.map(x => x * (.75 + rn() * .5));
  // Cuerpo: tablas a lo largo, fondo oscuro y hueco de verdad.
  for (let i = 0; i < 4; i++) { const h = H / 4 - .004, y = .02 + h / 2 + i * H / 4; for (const s of [1, -1]) B.add(rbox(W - .02, h, .032, .005), M(0, y, s * (R - .016)), old(L.wood), S.wood); for (const s of [1, -1]) B.add(rbox(.032, h, D - .06, .005), M(s * (W / 2 - .026), y, 0), old(L.wood), S.wood, { ax: 2 }); }
  B.add(rbox(W - .06, .03, D - .06, .004), M(0, .035, 0), [.05, .03, .02], S.wood);
  for (const s of [1, -1]) for (const q of [1, -1]) { B.add(rbox(.07, H + .012, .012, .004), M(s * (W / 2 - .04), .02 + H / 2, q * (R + .002)), L.metal, L.mat); B.add(rbox(.012, H + .012, .07, .004), M(s * (W / 2 - .004), .02 + H / 2, q * (R - .03)), L.metal, L.mat); B.add(ball(.03, .022, .03, 12), M(s * (W / 2 - .05), .008, q * (R - .04)), L.metal, L.mat); }
  for (const y of [.035, H + .008]) { for (const q of [1, -1]) B.add(rbox(W + .012, .034, .014, .004), M(0, y, q * (R + .003)), L.metal, L.mat); for (const s of [1, -1]) B.add(rbox(.014, .034, D + .008, .004), M(s * (W / 2 + .001), y, 0), L.metal, L.mat); }
  // Asas de cabo y cerradura
  for (const s of [1, -1]) { B.add(cord([[0, .02, -.075], [.03, -.03, -.05], [.036, -.05, 0], [.03, -.03, .05], [0, .02, .075]], .011, 24, 9), M(s * (W / 2 + .006), .24, 0, 0, s > 0 ? 0 : Math.PI), [.42, .32, .19], S.cloth); for (const q of [-.075, .075]) B.add(torus(.017, .006, 8, 16), M(s * (W / 2 + .008), .262, q, 0, Math.PI / 2), L.metal, L.mat); }
  B.add(rbox(.13, .12, .018, .008, 3), M(0, H - .035, R + .012), L.trim, L.mat); B.add(cyl(.011, .011, .01, 14), M(0, H - .025, R + .021, Math.PI / 2), [.01, .01, .01]); B.add(rbox(.009, .032, .01, .002), M(0, H - .045, R + .0205), [.01, .01, .01]);
  if (L.studs) for (let i = 0; i < 9; i++) for (const y of [.035, H + .008]) B.add(ball(.0085, .0085, .006, 8), M((i - 4) * .088, y, R + .011), L.trim, L.mat);
  // Tapa curva: duelas, aros y pestillo. El origen es la bisagra.
  for (let i = 0; i < 9; i++) { const a = i / 9, b = (i + .94) / 9, c = old(L.wood); T.add(arch(-W / 2 + .012, W / 2 - .012, R, 1, a, b, 4), M(0, 0, R), c, S.wood, { ax: 0 }); } T.add(arch(-W / 2 + .02, W / 2 - .02, R - .03), M(0, 0, R), [.06, .035, .022], S.wood, { ax: 0 });
  for (const s of [1, -1]) { const g = sheet(1, 24, (i, j) => { const a = j * Math.PI; return [0, i * Math.sin(a) * RISE, -Math.cos(a) * R * (i || .0001)]; }); T.add(g, M(s * (W / 2 - .02), 0, R), L.wood, S.wood, { ax: 1 }); }
  for (const [x, w] of [[-W / 2 + .035, .07], [W / 2 - .035, .07], [-.2, .045], [.2, .045]]) { T.add(arch(x - w / 2, x + w / 2, R + .007, 1.02, 0, 1, 26), M(0, 0, R), L.metal, L.mat); for (const s of [1, -1]) T.add(sheet(26, 1, (i, j) => { const a = i * Math.PI, r = R + .007 * j; return [x + s * w / 2, Math.sin(a) * RISE * (r / R) * 1.02, -Math.cos(a) * r]; }), M(0, 0, R), L.metal, L.mat); if (L.studs) for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI; T.add(ball(.009, .009, .009, 8), M(x, Math.sin(a) * RISE * 1.05, R - Math.cos(a) * (R + .009)), L.trim, L.mat); } }
  for (const q of [0, 1]) T.add(rbox(W + .01, .026, .014, .004), M(0, .012, q ? D + .003 : -.003), L.metal, L.mat); T.add(rbox(.07, .1, .014, .006, 3), M(0, -.015, D + .016), L.trim, L.mat); T.add(torus(.018, .005, 8, 18), M(0, -.03, D + .028), L.trim, L.mat);
  // Lo que ha dejado el mar: algas y percebes
  for (let i = 0; i < 16; i++) { const s = rn() < .5 ? 1 : -1, x = (rn() - .5) * W, q = .007 + rn() * .012; B.add(turned([[q * 1.3, 0], [q, q * .9], [q * .5, q * 1.3], [q * .4, q * .7]], 9, 2), M(x, .03 + rn() * .11, s * (R + .001), s * Math.PI / 2), [.55, .52, .44], S.stone); }
  for (let i = 0; i < 9; i++) { const x = (rn() - .5) * W * .9, f = rn() < .5 ? 1 : 0, l = .12 + rn() * .2, w = .012 + rn() * .012, h = .16 * rn(); (f ? T : B).add(sheet(14, 2, (u, v) => { const a = f ? lerp(1, .52, u * l * 3) * Math.PI : 0, z = f ? R - Math.cos(a) * (R + .013) : R + .012 + .006 * Math.sin(u * 9 + i), y = f ? Math.sin(a) * RISE * 1.06 : H - h - u * l; return [x + (v - .5) * w * Math.sin(u * 2.6 + .5) * 2 + .02 * Math.sin(u * 5 + i), y, z]; }), M(), [.05 + rn() * .05, .13 + rn() * .07, .035], S.gloss, { r: .2 }); }
  // Monedas y alguna gema
  const C = new Kit(20); C.add(sheet(10, 16, (i, j) => { const x = i * 2 - 1, z = j * 2 - 1; return [x * (W / 2 - .045), H - .1 + .075 * (1 - x * x) * (1 - z * z) + .012 * noise(i * 9, j * 9), z * (R - .045)]; }), M(), GOLD, S.brass); const coin = cyl(.03, .03, .006, 18), up = (x, z) => H - .09 + .075 * (1 - (x / .36) ** 2) * (1 - (z / .21) ** 2); for (let i = 0; i < 150; i++) { const x = (rn() - .5) * .66, z = (rn() - .5) * .36; C.add(coin, M(x, up(x, z) + rn() * .012, z, (rn() - .5) * 1.1, rn() * 6, (rn() - .5) * 1.1), rn() < .2 ? [.72, .74, .76] : [.9, .6 + rn() * .08, .2], S.brass, { r: .24 }); }
  if (kind) { const G = [[.75, .04, .08], [.05, .5, .2], [.07, .2, .8], [.45, .12, .8]]; for (let i = 0; i < 4 + kind * 4; i++) { const x = (rn() - .5) * .6, z = (rn() - .5) * .32; C.add(new THREE.OctahedronGeometry(.02 + rn() * .012, 0), M(x, up(x, z) + .02, z, rn() * 3, rn() * 3, 0, 1, .8, 1), G[i % 4], S.gloss, { r: .06 }); } }
  const lid = new THREE.Group(); lid.position.set(0, H + .026, -R); lid.add(T.mesh()); const gold = C.mesh(); root.add(B.mesh(), lid, gold); const col = new THREE.Color(kind > 2 ? '#43e4ff' : '#ffc860');
  const gl = beam(glowTex()); gl.userData.u.c.value.copy(col); gl.visible = true; gl.position.set(0, H + .1, .05); gl.scale.setScalar(1.7); root.add(gl);
  root.userData = { lid, gl, gold, col }; root.traverse(o => { o.castShadow = o.receiveShadow = !!o.isMesh; }); return root;
}
// La caja del muelle: tablas de pino con esquinas de hierro, cabo de cáñamo y el nombre marcado a fuego. pos: sobre las tablas.
export function buildCrate() {
  const root = new THREE.Group(), B = new Kit(41), T = new Kit(43), rn = rng(12), P = () => [.46, .31, .17].map(x => x * (.8 + rn() * .4)), IR = [.1, .098, .095], w = .66, d = .46, h = .3;
  for (let i = 0; i < 3; i++) { const y = .058 + i * .1; for (const s of [1, -1]) { B.add(rbox(w, .092, .02, .004), M(0, y, s * (d / 2 - .01), 0, 0, (rn() - .5) * .006), P(), S.wood); B.add(rbox(.02, .092, d - .04, .004), M(s * (w / 2 - .01), y, 0), P(), S.wood, { ax: 2 }); } } for (let i = 0; i < 4; i++) B.add(rbox(w - .04, .018, .1, .003), M(0, .02, (i - 1.5) * .105), P(), S.wood);
  for (const s of [1, -1]) for (const q of [1, -1]) { B.add(rbox(.045, h, .045, .005), M(s * (w / 2 - .042), .012 + h / 2, q * (d / 2 - .042)), P(), S.wood); for (const y of [.06, .26]) { B.add(rbox(.085, .035, .006, .002), M(s * (w / 2 - .04), y, q * (d / 2 + .002)), IR, S.iron); B.add(rbox(.006, .035, .085, .002), M(s * (w / 2 + .002), y, q * (d / 2 - .04)), IR, S.iron); for (const k of [-.02, .02]) B.add(ball(.0055, .0055, .004, 8), M(s * (w / 2 - .04) + k, y, q * (d / 2 + .006)), [.2, .2, .2], S.iron); } }
  for (const s of [1, -1]) B.add(cord([[0, .05, -.07], [.04, .0, -.055], [.05, -.02, 0], [.04, 0, .055], [0, .05, .07]], .012, 26, 9), M(s * (w / 2 + .002), .2, 0, 0, s > 0 ? 0 : Math.PI), [.5, .38, .22], S.cloth);
  for (let i = 0; i < 4; i++) T.add(rbox(w + .02, .02, .112, .004), M(0, .01, .058 + i * .116), P(), S.wood); for (const s of [-.23, .23]) { T.add(rbox(.05, .016, d, .004), M(s, .027, d / 2), P(), S.wood, { ax: 2 }); T.add(rbox(.032, .006, .14, .002), M(s, .038, .07), IR, S.iron); }
  T.add(rbox(.045, .07, .008, .003), M(0, -.012, d + .012), IR, S.iron);
  // Paja y lo que asoma
  const C = new Kit(47); C.add(sheet(8, 10, (i, j) => [(i - .5) * (w - .05), .2 + .03 * noise(i * 5, j * 5), (j - .5) * (d - .05)]), M(), [.42, .3, .1], S.cloth); for (let i = 0; i < 170; i++) { const x = (rn() - .5) * (w - .12), z = (rn() - .5) * (d - .12), a = rn() * TAU, l = .05 + rn() * .06, y = .22 + rn() * .03; C.add(cord([[x, y, z], [x + Math.cos(a) * l * .5, y + .012 + rn() * .02, z + Math.sin(a) * l * .5], [x + Math.cos(a) * l, y - .004, z + Math.sin(a) * l]], .0022, 5, 4, 0), M(), [.72, .54, .22].map(q => q * (.7 + rn() * .5)), S.cloth); }
  const gift = new THREE.Group(); gift.add(C.mesh()); const lid = new THREE.Group(); lid.position.set(0, h + .014, -d / 2); lid.add(T.mesh()); root.add(B.mesh(), lid, gift);
  const t = tex(canvas(256, 80, g => { g.fillStyle = 'rgba(38,16,6,.92)'; g.font = 'italic 800 54px Montserrat, sans-serif'; g.textAlign = 'center'; g.fillText('HONDO.', 128, 58); })), brand = new THREE.Mesh(new THREE.PlaneGeometry(.3, .094), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .95 })); brand.position.set(0, .158, d / 2 + .0012); root.add(brand);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffc860, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); gl.position.set(0, .34, 0); gl.scale.setScalar(1.25); root.add(gl); root.userData = { lid, gl, col: new THREE.Color('#ffc860') }; root.traverse(o => { o.castShadow = o.receiveShadow = !!o.isMesh; }); return root;
}

// Rayos de luz para el destello: suaves y desiguales, como el sol entre gotas.
const rayTex = () => tex(canvas(256, 256, g => { const im = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const X = x / 128 - 1, Y = y / 128 - 1, r = Math.hypot(X, Y), a = (Math.atan2(Y, X) / TAU + .5) * 26, n = noise(a, 3.3, 26) * .6 + noise(a * 2, 9.1, 52) * .4, k = Math.max(0, 1 - r); im.data.set([255, 255, 255, 255 * clamp(k ** 2.6 * (.35 + 1.3 * sm(.45, .85, n)) + .7 * Math.exp(-r * r * 26))], (y * 256 + x) * 4); } g.putImageData(im, 0, 0); }));

export class Magic {
  constructor(w) {
    this.w = w; this.col = new THREE.Color(); this.to = new THREE.Color(); this.k = 0; this.heat = 0; this.fl = 0; this.boil = 0; const add = THREE.AdditiveBlending;
    // Luz bajo la sombra: un resplandor con ondas dentro, tumbado sobre el agua.
    const u = { t: { value: 0 }, c: { value: this.col }, a: { value: 0 }, p: { value: 9 } }; this.u = u;
    this.aura = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add, uniforms: u, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float t,a,p;uniform vec3 c;float w(vec2 q){return sin(q.x*5.+t*1.3+sin(q.y*4.-t))*sin(q.y*6.-t*1.1+sin(q.x*3.+t*.7));}void main(){float r=length(v);float k=exp(-r*r*5.5)*smoothstep(1.,.55,r);float n=pow(1.-abs(w(v*2.2)),6.)*.8+pow(1.-abs(w(v.yx*3.1+2.)),8.)*.5;float g=smoothstep(.09,.0,abs(r-p*.95))*exp(-p*2.2)*step(p,1.1);gl_FragColor=vec4(c*(k*(.55+n)+g*1.4),a);\n#include <colorspace_fragment>\n}' })); this.aura.renderOrder = 5; this.aura.layers.set(1); this.aura.visible = false; w.rigG.add(this.aura);
    const sp = (map, o = 0) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, blending: add, depthWrite: false, transparent: true, opacity: o, fog: false })); s.layers.set(1); s.visible = false; return s; };
    this.ray = beam(rayTex()); this.halo = beam(glowTex()); this.tip = sp(glowTex()); this.tip.material.color.set(0xffa040); w.rigG.add(this.ray, this.halo, this.tip); this.chest = null; this.crate = null; this.peek = 0; this.lidT = 0;
  }
  event(e, d) { if (e === 'brillo') { this.u.p.value = 0; const b = this.w.sh.position; this.w.ripple(b.x, b.z, this.w.t, .8 + d * .16); } if (e === 'abrir') this.burst(this.chest.userData.col, d); }
  burst(c, r) { this.fl = 1; this.flR = r; this.ray.userData.u.c.value.copy(c); this.halo.userData.u.c.value.copy(c); this.ray.userData.u.r.value = Math.random() * 6; }
  // El salto de un pez raro o extraordinario: luz de su color.
  leap(L, rank, col) { this.on = L; if (rank < 2) return; this.burst(this.to.set(col), rank); }
  // Cofre bajo el muelle, listo para subir.
  raise(kind) { this.sink(); this.chest = buildChest(kind); this.chest.position.set(0, -1.2, -5.1); this.lidA = 0; this.lidV = 0; this.w.rigG.add(this.chest); this.w.warm(this.chest); }
  sink() { if (this.chest) { this.chest.removeFromParent(); dispose(this.chest); this.chest = null; } }
  // Caja en las tablas del muelle; full: aún se puede abrir hoy.
  dock(root, y) { this.crate = buildCrate(); this.crate.position.set(.62, y, 2.02); this.crate.rotation.y = -.32; root.add(this.crate); }
  update(dt, G, t) {
    const w = this.w, st = G.state, e = k => 1 - Math.exp(-dt * k), u = this.u; u.t.value = t; u.p.value += dt * 1.1;
    const g = G.glow, wet = ['waiting', 'bite', 'fight'].includes(st); if (g) this.to.set(g.c); this.k += ((g && wet ? (st === 'fight' ? .5 : .72 + Math.min(g.r, 6) * .05) : 0) - this.k) * e(g ? 4 : 6); this.col.lerp(this.to, e(7)); this.aura.visible = this.k > .01; if (this.aura.visible) { const b = w.sh.position, s = (2.3 + (g?.r || 1) * .3) * (1 + .06 * Math.sin(t * 3)) * (st === 'fight' ? 1.15 : 1); this.aura.position.set(b.x, b.y + .012, b.z); this.aura.scale.set(s, 1, s * 1.15); u.a.value = this.k * lerp(1, 1.5, w.P.stars || 0); }
    // Destello
    this.fl = Math.max(0, this.fl - dt * (this.flR > 3 ? .62 : .95)); const L = w.leap, C = this.chest, on = this.fl > .01 && (L || C && st === 'cofre'); this.ray.visible = this.halo.visible = !!on; if (on) { const p = L ? L.f.position : C.position, k = this.fl, big = 2.6 + Math.min(this.flR, 6) * .75; this.ray.position.set(p.x, p.y + (L ? .1 : .5), p.z - (L ? .7 : .35)); this.halo.position.copy(this.ray.position); this.ray.scale.setScalar(big * (1.5 - k * .6)); face(this.ray, w.cam); face(this.halo, w.cam); this.ray.userData.u.r.value += dt * .16; this.ray.userData.u.o.value = sm(0, .5, k) * (L ? .85 : .55); this.halo.scale.setScalar(big * .75); this.halo.userData.u.o.value = k * k * (L ? .9 : .4); }
    // Calor de la caña: la punta se enciende con la racha y chisporrotea en la fiebre.
    const s = w.zeal || { heat: 0, fever: false }, hot = s.fever ? 1 : s.heat; this.heat += (hot - this.heat) * e(2); const show = this.heat > .03 && w.rodG.visible && w.tip && !['idle', 'result', 'cofre'].includes(st); this.tip.visible = !!show; if (show) { this.tip.position.copy(w.tip); this.tip.scale.setScalar((.12 + this.heat * .3) * (1 + .12 * Math.sin(t * 9) * this.heat)); this.tip.material.opacity = this.heat * .75; this.tip.material.color.setHSL(lerp(.1, .035, this.heat), 1, .55); }
    // Agua viva: con fiebre, los peces rompen la superficie por todas partes.
    if ((s.fever || s.heat > .45) && ['aim', 'casting', 'waiting', 'bite', 'fight'].includes(st) && (this.boil -= dt) < 0) { this.boil = s.fever ? .1 + Math.random() * .16 : .7 + Math.random() * 1.4; const a = (Math.random() - .5) * 1.1, r = 6 + Math.random() * 13, x = Math.sin(a) * r, z = -Math.cos(a) * r - 1; w.ripple(x, z, t, .4 + Math.random() * .7); w.bst(x, z, s.fever ? 14 + Math.random() * 22 | 0 : 8, 1.3 + Math.random() * 1.5, .7, .05); if (s.fever && Math.random() < .3) w.onWater?.(Math.random() * .25); }
    // Cofre: sube chorreando, se mece y se abre con un poco de rebote en la bisagra.
    if (C) { if (st !== 'cofre') this.sink(); else { const got = !!G.chest?.got, q = got ? 1 : sm(.15, 1.05, G.t), Q = toWorld(w.rig, 0, -5.1); C.position.y = lerp(-1.1, -.13, q) + Math.sin(q * Math.PI) * .16 + Math.sin(t * 1.6) * .022 + (w.water.sw ? w.water.height(Q.x, Q.z, t) : 0); C.rotation.set(Math.sin(t * 1.25) * .035 + (1 - q) * .3 + .1, .16 + Math.sin(t * .6) * .05, Math.sin(t * 1.05 + 1) * .04);
      const h = Math.min(dt, .033), to = got ? 1.95 : 0; this.lidV += ((to - this.lidA) * 46 - this.lidV * 7.5) * h; this.lidA += this.lidV * h; if (this.lidA < 0) { this.lidA = 0; this.lidV *= -.3; } C.userData.lid.rotation.x = -this.lidA; const o = clamp(this.lidA / 1.6); face(C.userData.gl, w.cam); C.userData.gl.userData.u.o.value = o * (.2 + .04 * Math.sin(t * 5)); C.userData.gl.scale.setScalar(1.1 + o * .7); w.leapL.color.copy(C.userData.col); w.leapL.intensity = o * 2.4 + .5 * q; w.leapL.position.set(0, C.position.y + .75, -4.75);
      if (!got && G.t < 1.9) { if (Math.random() < dt * 60) { w.bst((Math.random() - .5) * .8, -5.1 + (Math.random() - .5) * .4, 5, .8 + (1 - q), .5, .05); } if ((this.rp = (this.rp || 0) - dt) < 0) { this.rp = .28; w.ripple(0, -5.1, t, 1.2); } } else if ((this.rp = (this.rp || 0) - dt) < 0) { this.rp = 1.5; w.ripple(0, -5.1, t, .5); } } this.lit = true; } else if (this.lit) { this.lit = false; if (!w.leap) w.leapL.intensity = 0; }
    // Caja del muelle
    if (this.crate) { const c = this.crate.userData, b = w.box || {}; c.a = (c.a || 0) + ((b.open ? 1.9 : b.full ? .07 + .03 * Math.sin(t * 2.2) : 0) - (c.a || 0)) * e(b.open ? 6 : 3); c.lid.rotation.x = -c.a; c.gl.material.opacity = b.open ? .55 + .06 * Math.sin(t * 5) : b.full ? .24 + .08 * Math.sin(t * 2.2) : 0; }
  }
}
export const colorOf = c => VARIANTS[c.v]?.color || RARITY[c.r].color;
