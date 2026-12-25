// Estudio 3D: visor giratorio para colección, equipo y captura, y generador de miniaturas.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, rng, dispose } from './util.js';
import { buildFish, glowTex } from './fish.js';
import { buildItem } from './gear3d.js';
import { House } from './house.js';
import { angler, COLORS } from './boats.js';
import { myBoat } from './looks.js';
import { Rod, RoundBox } from './gear3d.js';
import { splitFish } from './variants.js';
import { gearById as SPEC } from './data.js';
import { noiseTex } from './sky.js';

export class Studio {
  constructor(canvas) {
    this.cv = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setPixelRatio(1);
    const s = this.s = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(26, 1.6, .05, 30); this.key = new THREE.DirectionalLight(0xfff2e2, 2.3); this.key.position.set(1.5, 2.4, 2.2); this.rim = new THREE.DirectionalLight(0x66ddff, 2.6); this.rim.position.set(-2, 1.2, -2); this.fill = new THREE.HemisphereLight(0xb8d4f0, 0x1c2836, .7); s.add(this.key, this.rim, this.fill);
    const env = new THREE.Scene(); env.background = new THREE.Color(.035, .05, .075); for (const [x, y, z, w, h, i] of [[0, 3, .6, 3.4, 1.6, 6], [3.2, .8, 1.6, .8, 3, 4], [-3.2, .4, .8, .6, 3, 3], [0, -3, 0, 4, 4, .25]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i * 1.02, i * 1.06), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); } s.environment = new THREE.PMREMGenerator(r).fromScene(env, .02).texture;
    this.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { c: { value: new THREE.Color('#2ee6a6') }, t: { value: 0 }, a: { value: 1.6 }, o: { value: new THREE.Vector2() }, p: { value: .5 }, uN: { value: noiseTex() } }, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 v;uniform vec3 c;uniform float t,a,p;uniform vec2 o;uniform sampler2D uN;void main(){vec2 q=(v-o)*vec2(a,1.);float d=length(q);float n=texture2D(uN,q*.12+t*.008).r,m=texture2D(uN,q*.31-t*.012).g;vec3 col=mix(vec3(.012,.03,.055),vec3(.003,.008,.018),smoothstep(.2,1.9,d));col+=c*exp(-d*d*1.9)*(.1+.2*p)*(.55+n);float an=atan(q.y,q.x);float ray=pow(texture2D(uN,vec2(an*.34+t*.006,.3+t*.004)).r,3.)*2.4;col+=c*ray*exp(-d*1.5)*p*.42;col+=c*pow(m*n,2.)*exp(-d*.9)*.34;gl_FragColor=vec4(pow(col,vec3(.4545)),1.);}` })); this.bg.frustumCulled = false; this.bg.renderOrder = -5; s.add(this.bg);
    const n = 260, g = new THREE.BufferGeometry(), q = rng(3), P = new Float32Array(n * 3); this.pv = []; for (let i = 0; i < n; i++) { P.set([(q() - .5) * 4, (q() - .5) * 2.4, (q() - .5) * 2.4], i * 3); this.pv.push([0, .02 + q() * .05, 0]); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.dust = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex(), size: .035, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 })); s.add(this.dust);
    const dn = 420; this.dn = dn; this.dp = new Float32Array(dn * 3); this.dv = Array.from({ length: dn }, () => [0, 0, 0]); const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(this.dp, 3)); this.drops = new THREE.Points(dg, new THREE.PointsMaterial({ map: glowTex(), size: .04, color: 0xd8f4ff, transparent: true, depthWrite: false, opacity: .95 })); this.drops.frustumCulled = false; this.drops.visible = false; s.add(this.drops);
    this.thumbs = {}; this.queue = []; this.active = false; this.t = 0; this.rx = 0; this.ry = 0; this.vy = 0; this.off = [0, 0]; this.cache = {}; this.zoom = 1;
  }
  resize(w, h, dpr) { this.size = [w, h, dpr]; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.bg.material.uniforms.a.value = w / h; }
  // Figura de la pantalla Personalizar: pescador sentado en una caja, barca o caña.
  look(id, { style, equip, av }) {
    const g = new THREE.Group(), o = new THREE.Group(); g.add(o); g.userData = { kind: 'look', id, o };
    if (id === 'persona') { const a = angler(COLORS[0], this.AV[av], av % 2, style, { hq: true, rest: true }); a.R.removeFromParent(); dispose(a.R); o.add(a.root); const m = new THREE.MeshStandardMaterial({ color: 0x7a4c2a, roughness: .75 }), b = new THREE.Mesh(new RoundBox(.46, .4, .4), m); b.position.set(0, .2, -.1); o.add(b); o.position.y = -.76; g.scale.setScalar(1.12); g.userData.a = a; }
    else if (id === 'barca') { const b = myBoat(style); b.position.y = -.5; o.add(b); g.scale.setScalar(.31); g.userData.props = b.userData.props; }
    else { const r = new Rod(equip.rod, equip.reel, equip.line, .84, style); r.fat = 2.7; r.bend(.06, new THREE.Vector3(0, 0, 1)); r.g.position.y = -.24; const q = new THREE.Group(); q.add(r.g); q.rotation.y = -Math.PI / 2; o.add(q); o.rotation.z = -.62; g.scale.setScalar(1.3); }
    return g;
  }
  enter(thumb) { if (!this.room) { if (this.obj) this.hide(); this.room = new House(this.r, this.s.environment, (k, i) => this.thumb(k, i)); this.room.AV = this.AV; } this.active = true; return this.room; }
  leave() { this.room?.end(); this.room = null; }
  make(kind, id, opt) { if (kind === 'look') return this.look(id, opt); const o = kind === 'fish' ? buildFish(id) : buildItem(id), g = new THREE.Group(); g.add(o); g.userData = { kind, id, o }; if (kind === 'fish') { if (splitFish(id)[0] === 'manta') { o.rotation.set(.75, 0, 0); g.scale.setScalar(1.05); } o.update(1.2); } else { const kn = o.userData.knot, ln = kn?.children[1]; ln?.removeFromParent(); const b = new THREE.Box3().setFromObject(o); if (ln) kn.add(ln); const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); o.position.sub(c); g.scale.setScalar((o.userData.size || .92) / Math.max(s.y, s.x * .8)); } return g; }
  show(kind, id, color, opt = {}) { this.leave(); const same = kind === 'look' && this.obj?.userData.kind === kind && this.obj.userData.id === id, ry0 = this.ry, rx0 = this.rx, tc = this.touched; if (this.obj) this.s.remove(this.obj); const old = this.obj; if (old) dispose(old); this.obj = this.make(kind, id, opt); if (opt.dark) this.obj.traverse(o => { if (o.isSprite) o.visible = false; else if (o.isMesh) { o.material.dispose(); o.material = new THREE.MeshStandardMaterial({ color: 0x04090e, roughness: .55, metalness: .3, side: 2 }); } }); this.s.add(this.obj); this.active = true; this.ry = kind === 'fish' ? -.25 : id === 'barca' ? .85 : .2; this.rx = kind === 'look' ? .16 : .05; if (same) { this.ry = ry0; this.rx = rx0; } this.t0 = this.t; this.cap = opt.capture ? opt : null; this.vy = 0; this.touched = same && tc; this.bg.material.uniforms.c.value.set(color); this.rim.color.set(color).lerp(new THREE.Color(0xffffff), .35); this.dust.material.color.set(color); this.bg.material.uniforms.p.value = opt.power ?? .35; this.drops.visible = !!opt.capture; if (opt.capture) this.splash(); }
  hide() { this.leave(); this.active = false; if (this.obj) { this.s.remove(this.obj); dispose(this.obj); this.obj = null; } }
  splash() { for (let i = 0; i < this.dn; i++) { const a = Math.random() * 6.28, r = Math.random() * .25, s = .5 + Math.random() * 1.7; this.dp.set([-.25 + Math.cos(a) * r, -.62, Math.sin(a) * r], i * 3); this.dv[i] = [Math.cos(a) * s * .55, 1 + Math.random() * 2.3, Math.sin(a) * s * .55]; } }
  drag(dx, dy) { if (this.room) { this.room.drag(dx, dy); return; } this.touched = true; this.vy = dx * .008; this.ry += dx * .008; this.rx = clamp(this.rx + dy * .006, -1, 1); }
  zoomBy(k) { this.zoom = clamp(this.zoom * k, .65, 1.7); }
  // layout: desplaza el sujeto a la zona libre de la pantalla (unidades NDC)
  layout(x, y, z = 1) { this.off = [x, y]; this.fit = z; }
  update(dt) {
    if (this.active && this.room) { this.room.update(dt, this.cam.aspect, this.off, this.free || [1, 1]); return; }
    if (!this.active || !this.obj) return; this.t += dt; const e = this.t - this.t0, u = this.obj.userData, asp = this.cam.aspect; if (!this.touched) this.ry += dt * (u.kind === 'fish' ? .28 : u.kind === 'look' ? .22 : .35) * (this.cap ? .35 : 1); else { this.ry += this.vy; this.vy *= Math.exp(-dt * 4); }
    this.offc ||= [...this.off]; for (const i of [0, 1]) this.offc[i] = this.off[i]; const D = 3.1 / this.zoom / (this.fit || 1) * Math.max(1, 1.35 / asp); this.cam.position.set(0, 0, D); this.cam.lookAt(0, 0, 0); this.cam.setViewOffset(1000 * asp, 1000, -this.off[0] * 500 * asp, this.off[1] * 500, 1000 * asp, 1000); this.bg.material.uniforms.o.value.set(this.off[0], this.off[1]); this.bg.material.uniforms.t.value = this.t;
    this.obj.rotation.set(this.rx, this.ry, 0); if (u.kind === 'fish') { let amp = .75, spd = .8; this.obj.position.set(0, Math.sin(this.t * .9) * .015, 0); if (this.cap) { const k = clamp(e / 1.1), j = 1 - Math.pow(1 - k, 3); this.obj.position.y += lerp(-1.1, 0, j) + Math.sin(k * Math.PI) * .16; this.obj.rotation.z = lerp(1.25, .42, j) - .1 * Math.sin(this.t * 1.2) * j; amp = lerp(2, .95, j); spd = lerp(3, 1.1, j); } u.o.update(this.t, amp, spd); } else if (u.a) { u.a.life(this.t); this.obj.scale.setScalar(asp > 1 ? .88 : 1.12); } else if (u.props) for (const p of u.props) p.rotation.z += dt * 6; if (u.kind !== 'fish') this.obj.position.set(0, Math.sin(this.t * .9) * .012, 0);
    const P = this.dust.geometry.attributes.position; for (let i = 0; i < P.count; i++) { let y = P.getY(i) + this.pv[i][1] * dt * (this.cap ? 3 : 1); if (y > 1.2) y = -1.2; P.setY(i, y); P.setX(i, P.getX(i) + Math.sin(this.t * .4 + i) * dt * .02); } P.needsUpdate = true;
    if (this.drops.visible) { for (let i = 0; i < this.dn; i++) { const v = this.dv[i], k = i * 3; v[1] -= 3.6 * dt; this.dp[k] += v[0] * dt; this.dp[k + 1] += v[1] * dt; this.dp[k + 2] += v[2] * dt; } this.drops.geometry.attributes.position.needsUpdate = true; if (e > 2.4) this.drops.visible = false; }
    this.r.render(this.s, this.cam);
  }
  // Miniatura transparente; se genera una por llamada para no bloquear la interfaz.
  thumb(kind, id) { const k = kind + id; if (this.thumbs[k]) return this.thumbs[k]; if (!this.queue.some(q => q[2] === k)) this.queue.push([kind, id, k]); return null; }
  work() {
    const q = this.queue.shift(); if (!q) return false; const [kind, id, k] = q, W = 440, H = 260, o = this.make(kind, id), hid = [this.bg, this.dust, this.drops, this.obj].filter(Boolean), vis = hid.map(x => x.visible); hid.forEach(x => { x.visible = false; }); this.s.add(o); const rc = this.rim.color.clone(); this.rim.color.set(0xa8e8ff); o.rotation.set(.06, kind === 'fish' ? -.32 : .25, kind === 'fish' ? .1 : 0); if (kind === 'fish' && splitFish(id)[0] === 'manta') o.scale.setScalar(.8); if (kind === 'gear' && SPEC[id].slot === 'rod') { o.scale.multiplyScalar(2.1); o.position.set(.3, .62, 0); o.rotation.set(0, .5, -.35); }
    this.r.setPixelRatio(1); this.r.setSize(W, H, false); this.cam.clearViewOffset(); this.cam.aspect = W / H; this.cam.position.set(0, 0, kind === 'fish' ? 1.75 : 2.35); this.cam.lookAt(0, 0, 0); this.cam.updateProjectionMatrix(); this.r.render(this.s, this.cam); this.thumbs[k] = this.cv.toDataURL('image/webp', .9); this.s.remove(o); dispose(o); hid.forEach((x, i) => { x.visible = vis[i]; }); this.rim.color.copy(rc); this.zoomed = 0; if (this.size) this.resize(...this.size); if (this.active) this.update(0); return true;
  }
}
