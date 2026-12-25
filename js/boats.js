// Los demás pescadores: personajes 3D en su barca, con caña, sedal, boya y pez propios.
import * as THREE from '../vendor/three.module.min.js';
import { boat } from './scenery.js';
import { buildBobber } from './gear3d.js';
import { buildFish, glowTex } from './fish.js';
import { Geo, M, dispose, clamp, lerp, sm } from './util.js';
import { speciesById, RARITY } from './data.js';
import { toWorld } from './nav.js';

const SPOTS = [[-7.5, -25], [8, -26], [-1.5, -31], [-13, -33], [13.5, -34], [4.5, -38], [-6, -40]];
export const COLORS = ['#ff6b57', '#46a6ff', '#ffc24a', '#a865ff', '#2ee6a6', '#ff7fb6', '#f2f8fb', '#ff9a3c', '#5ee0f0', '#b6e34a', '#c98d68', '#8f9dff'];
const rgb = c => new THREE.Color(c).toArray(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a = V(), b = V();
const mesh = g => { const m = new THREE.Mesh(g.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 })); m.castShadow = true; return m; };
const tube = (pts, r, n = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 8);
const lathe = p => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 20);

// Mira hacia +z, sentado en la bancada. Torso y brazos son piezas aparte para poder animarlos.
function angler(color, [, skin, hair, hat], beard) {
  const root = new THREE.Group(), sk = rgb(skin), cl = rgb(color), ht = rgb(hat), hr = rgb(hair), dk = [.03, .05, .07], legs = new Geo(), up = new Geo(), arm = new Geo();
  for (const s of [1, -1]) { legs.add(tube([[s * .11, .48, .02], [s * .14, .5, .38], [s * .14, .14, .46]], .085), M(), dk); legs.add(new THREE.CapsuleGeometry(.07, .13, 4, 10), M(s * .14, .09, .53, Math.PI / 2, 0, 0), [.16, .1, .06]); } root.add(mesh(legs));
  const T = new THREE.Group(); T.position.y = .42; root.add(T); up.add(lathe([[0, 0], [.2, .01], [.24, .12], [.235, .3], [.27, .5], [.2, .62], [.085, .68], [0, .69]]), M(), cl); up.add(new THREE.TorusGeometry(.1, .035, 8, 20), M(0, .66, 0, Math.PI / 2, 0, 0), cl.map(c => c * .6));
  up.add(new THREE.SphereGeometry(.135, 22, 18).scale(.92, 1.1, 1), M(0, .83, 0), sk); up.add(new THREE.SphereGeometry(.142, 20, 14, 0, 6.3, 0, 1.75).scale(.95, 1.06, 1), M(0, .84, -.018, -.42, 0, 0), hr); up.add(new THREE.SphereGeometry(.024, 10, 8), M(0, .82, .135), sk);
  for (const s of [1, -1]) { up.add(new THREE.SphereGeometry(.015, 8, 8), M(s * .046, .852, .122), dk); up.add(new THREE.SphereGeometry(.03, 10, 8).scale(.5, 1, .8), M(s * .126, .83, 0), sk); } if (beard) up.add(new THREE.SphereGeometry(.112, 18, 12, 0, 6.3, 1.6, 1.6).scale(.98, 1.15, 1), M(0, .8, .035), hr);
  up.add(lathe([[0, .17], [.1, .16], [.145, .06], [.15, 0], [.27, -.035], [.275, -.05], [0, -.03]]), M(0, .91, 0), ht); up.add(new THREE.CylinderGeometry(.149, .152, .03, 24), M(0, .925, 0), ht.map(c => c * .45)); T.add(mesh(up));
  const A = new THREE.Group(); A.position.set(0, .54, .02); T.add(A); for (const s of [1, -1]) { arm.add(tube([[s * .23, 0, 0], [s * .29, -.18, .16], [s * .07, -.14, .42]], .058), M(), cl); arm.add(new THREE.SphereGeometry(.06, 10, 8), M(s * .06, -.14, .44), sk); } A.add(mesh(arm));
  // Caña en cuatro tramos encadenados para que se arquee
  const R = new THREE.Group(); R.position.set(0, -.14, .36); R.rotation.x = .85; A.add(R); const mat = new THREE.MeshStandardMaterial({ color: 0x1d2a33, roughness: .35, metalness: .3 }), seg = []; let p = R; for (let i = 0; i < 4; i++) { const g = new THREE.Group(), L = .62, m = new THREE.Mesh(new THREE.CylinderGeometry(.013 - i * .0025, .0155 - i * .0025, L, 7), mat); m.position.y = L / 2; g.add(m); if (i) g.position.y = L; p.add(g); seg.push(g); p = g; } const tip = new THREE.Object3D(); tip.position.y = .62; p.add(tip); const reel = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .05, 16).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color, roughness: .3, metalness: .6 })); reel.position.set(0, .12, .06); seg[0].add(reel);
  return { root, T, A, R, seg, tip, reel };
}

export class Boats {
  constructor() { this.key = ''; this.list = []; }
  // libre: cada barca está donde diga el servidor. En las competiciones, fondeadas frente al muelle.
  set(world, players, AV, at) {
    const show = players.slice(0, at ? 11 : SPOTS.length), key = world.zone + !!at + show.map(p => p.id + p.av).join(); if (key === this.key && this.world === world) return; const old = new Map(this.list.map(q => [q.id, q])), same = this.world === world && this.mode === !!at + world.zone; this.world = world; this.key = key; this.mode = !!at + world.zone;
    this.list = show.map((p, i) => { const o = old.get(p.id); if (o && same && o.av === p.av && (at || o.k === i)) { old.delete(p.id); return o; } return this.make(p, i, AV, at); }); for (const o of old.values()) this.free(o); world.r.shadowMap.needsUpdate = true;
  }
  make(p, i, AV, at) {
    const w = this.world, g = new THREE.Group(), hull = boat(), man = angler(COLORS[p.ord % COLORS.length], AV[p.av] || AV[0], p.av % 2), q = { id: p.id, av: p.av, k: i, g, hull, man, act: 'aim', t: 9, bend: 0, tg: null, to: null, free: !!at };
    hull.rotation.y = Math.PI; hull.position.z = at ? -2.25 : 0; g.add(hull); man.root.rotation.y = Math.PI; man.root.position.set(0, 0, at ? -1.6 : .5); g.add(man.root); if (at) hull.traverse(o => { o.castShadow = false; }); if (at) man.root.traverse(o => { o.castShadow = false; });
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(17 * 3), 3)); q.line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, fog: false })); q.line.frustumCulled = false; q.line.layers.set(1); q.bob = buildBobber(2.1); q.bob.visible = q.line.visible = false; w.scene.add(g, q.line, q.bob);
    if (at) { const s = at(p.id); q.cur = s ? { ...s } : { x: 0, z: -30, a: 0 }; g.visible = !!s; } else { const [x, z] = SPOTS[i]; q.cur = { x, z, a: x > 0 ? .5 : -.5 }; } return q;
  }
  find(id) { return this.list.find(q => q.id === id); }
  // Cambia la animación de alguien: aim, cast, bite, fight, lost, got.
  act(id, act, d) { const q = this.find(id); if (!q) return; if (act === 'cast') q.tg = d; q.act = act; q.t = 0; q.splashed = false; q.next = 0; if (act === 'fight') q.need = d?.k; }
  caught(id, c) { const q = this.find(id); if (!q) return; this.drop(q); const sp = speciesById[c.id], f = buildFish(c.id, false), s = clamp(.5 + Math.log10(1 + c.cm / 40) * .8, .5, 1.9); f.scale.setScalar(s); q.fish = f; this.world.scene.add(f); if (sp.rarity > 2) { q.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: RARITY[sp.rarity].color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); q.glow.scale.setScalar(5); this.world.scene.add(q.glow); } q.act = 'got'; q.t = 0; q.next = 0; const e = this.end(q); this.world.spl.burst(e.x, e.z, 70 + sp.rarity * 30, 3.4, 1.1, .1); this.world.water.ring(e.x, e.z, this.world.t, 1.8); }
  end(q) { const near = q.act === 'got' || q.act === 'fight' ? .45 : 1, t = q.tg || { x: 0, z: -9 }; return toWorld(q.cur, t.x * near, t.z * near - (near < 1 ? 1.5 : 0)); }
  drop(q) { if (q.fish) { q.fish.removeFromParent(); dispose(q.fish); q.fish = null; } if (q.glow) { q.glow.removeFromParent(); q.glow.material.dispose(); q.glow = null; } }
  update(t, dt, at) {
    const w = this.world, e = k => 1 - Math.exp(-dt * k); if (!w) return;
    for (const q of this.list) {
      const m = q.man, s = at?.(q.id), c = q.cur; q.t += dt; if (s) { if (!q.g.visible || Math.hypot(s.x - c.x, s.z - c.z) > 9) { Object.assign(c, s); q.g.visible = true; } const d = Math.hypot(s.x - c.x, s.z - c.z); c.x += (s.x - c.x) * e(7); c.z += (s.z - c.z) * e(7); c.a += (s.a - c.a) * e(7); q.row = lerp(q.row || 0, d > .06 ? 1 : 0, e(4)); if (d > .15 && (q.wake = (q.wake || 0) - dt) < 0) { q.wake = .5; w.water.ring(c.x, c.z, t, .8); } }
      q.g.position.set(c.x, .02 + Math.sin(t * .8 + q.k) * .03, c.z); q.g.rotation.set(0, c.a, Math.sin(t * .7 + q.k * 2) * .025); const A = q.act;
      // postura: brazos (pitch), torso (lean) y arco de la caña
      let pitch = 0, lean = Math.sin(t * 1.1 + q.k) * .015, bend = .05; if (A === 'cast') { const u = q.t; pitch = u < .45 ? -1.15 * sm(0, .45, u) : u < .72 ? lerp(-1.15, .6, sm(.45, .7, u)) : lerp(.6, 0, sm(.8, 1.7, u)); bend = u < .45 ? 0 : u < .7 ? -.35 : .08; lean += u < .45 ? -.12 : u < .8 ? .14 : 0; } else if (A === 'bite') { bend = .2 + Math.sin(t * 28) * .06; pitch = .05; } else if (A === 'fight') { const u = Math.sin(t * 1.7 + q.k) * .5 + .5; pitch = -.35 - u * .3; lean = -.16 - u * .12; bend = .42 + u * .14 + Math.sin(t * 23) * .02; m.reel.rotation.x += dt * 11; } else if (A === 'got') { pitch = q.t < .5 ? -.7 : -.95; lean = -.2 + Math.abs(Math.sin(q.t * 7)) * .1 * Math.max(0, 1 - q.t / 2.4); bend = .15; } else if (q.row > .05) { lean += Math.sin(t * 4.4) * .16 * q.row; pitch += Math.cos(t * 4.4) * .18 * q.row; }
      m.A.rotation.x += (pitch - m.A.rotation.x) * e(A === 'cast' ? 20 : 8); m.T.rotation.x += (lean - m.T.rotation.x) * e(8); m.T.rotation.y = q.tg && A !== 'aim' ? clamp(Math.atan2(-q.tg.x, -q.tg.z), -.6, .6) : 0; q.bend += (bend - q.bend) * e(10); m.seg.forEach((g, i) => { if (i) g.rotation.x = q.bend * (.35 + i * .2); });
      const flying = A === 'cast' && q.t < 1.55, show = q.g.visible && q.tg && (A === 'cast' ? q.t > .62 : ['bite', 'fight'].includes(A) || A === 'got' && q.t < 1.9); q.line.visible = !!show; q.bob.visible = !!show && ['cast', 'bite'].includes(A);
      if (show) {
        q.g.updateMatrixWorld(true); m.tip.getWorldPosition(a); const p = this.end(q); b.set(p.x, .04, p.z); if (flying) { const k = clamp((q.t - .62) / .93); b.lerpVectors(a, V(p.x, .04, p.z), k); b.y += Math.sin(k * Math.PI) * 2.6; } else if (A === 'cast' && !q.splashed) { q.splashed = true; w.spl.burst(p.x, p.z, 26, 2.2, .7, .07); w.water.ring(p.x, p.z, t, 1.2); }
        if (A === 'bite') b.y -= .12 + Math.sin(t * 19) * .06; if (A === 'fight') { b.x += Math.sin(t * 1.3 + q.k) * 1.3; b.y = -.2; if ((q.next -= dt) < 0) { q.next = .25 + Math.random() * .4; w.spl.burst(b.x, b.z, 14, 1.9, .8, .07); w.water.ring(b.x, b.z, t, .8); } } if (A === 'got' && q.fish) b.copy(q.fish.position); q.bob.position.copy(b);
        const P = q.line.geometry.attributes.position, sag = ['cast', 'bite'].includes(A) && !flying ? .5 : .03; for (let i = 0; i < 17; i++) { const k = i / 16; P.setXYZ(i, lerp(a.x, b.x, k), lerp(a.y, b.y, k) - Math.sin(k * Math.PI) * sag, lerp(a.z, b.z, k)); } P.needsUpdate = true;
      }
      if (q.fish) { const k = q.t / 1.9, p = this.end(q); if (k > 1) this.drop(q); else { const y = Math.sin(clamp(k * .9 + .04) * Math.PI) * 2.1 - .3; q.fish.position.set(lerp(p.x, c.x, k * .25), y, lerp(p.z, c.z, k * .25)); q.fish.rotation.set(Math.sin(q.t * 3) * .3, c.a + .4, Math.cos(k * Math.PI) * 1.1); q.fish.update(q.t, 1.6, 3); if (q.glow) { q.glow.position.copy(q.fish.position); q.glow.material.opacity = Math.sin(k * Math.PI) * .8; } } } if (['got', 'lost'].includes(A) && q.t > 2.4) { q.act = 'aim'; q.tg = null; }
    }
  }
  // Un punto sobre la cabeza, para los carteles.
  head(q) { return { x: q.g.position.x - Math.sin(q.cur.a) * (q.free ? 1.6 : 0), y: 2.05, z: q.g.position.z - Math.cos(q.cur.a) * (q.free ? 1.6 : 0) }; }
  free(q) { this.drop(q); for (const o of [q.g, q.line, q.bob]) { o.removeFromParent(); dispose(o); } }
  clear() { for (const q of this.list) this.free(q); this.list = []; this.key = ''; }
}
