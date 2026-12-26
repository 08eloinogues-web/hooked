// Lógica de pesca sin dependencias gráficas: lanzamiento, picada, precisión, tensión y captura.
import { rollVariant } from './variants.js';
import { lacks, pullOf, forceOf, loadOf, tensionState, RARITY, SPECIES, speciesById, zoneById, currentEvent } from './data.js';

export const CAST_RELEASE = 0.62, CAST_TIME = 1.55, LAND_TIME = 2.3;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;

export function pickSpecies(ctx, rnd = Math.random) {
  const ev = currentEvent(), luck = ctx.luck; let tot = 0; const list = [];
  for (const sp of SPECIES) {
    const isEv = sp.event && sp.event === ev.id; if (!isEv && !sp.zones.includes(ctx.zone)) continue; if (lacks(sp, ctx.equip).length) continue;
    let w = isEv ? 2.2 : RARITY[sp.rarity].weight; w *= 1 + luck * 0.012 * sp.rarity;
    if (sp.lures.includes(ctx.lure)) w *= 2.1; if (sp.when === ctx.when) w *= 1.6; if (sp.weather === ctx.weather) w *= 1.35;
    tot += w; list.push([sp, w]);
  }
  let x = rnd() * tot; for (const [sp, w] of list) if ((x -= w) <= 0) return sp; return list[0][0];
}
export const whenOf = h => (h >= 5 && h < 8) || (h >= 17.5 && h < 20.5) ? 'alba' : h >= 8 && h < 17.5 ? 'dia' : 'noche';

// Tamaño y peso de un pez concreto; el servidor usa la misma función.
export function rollFish(sp, hot, rnd = Math.random) {
  const cm = lerp(sp.cm[0], sp.cm[1], clamp(Math.pow(rnd(), 1.5) + (hot ? 0.08 : 0), 0, 1)), k = (cm - sp.cm[0]) / (sp.cm[1] - sp.cm[0]);
  const kg = lerp(sp.kg[0], sp.kg[1], Math.pow(k, 1.9)) * (0.94 + rnd() * 0.12); return { cm: Math.round(cm), kg: kg < 10 ? +kg.toFixed(2) : +kg.toFixed(1), k };
}
export const needOf = (sp, k, power, v) => clamp(sp.hits + (k > 0.8 ? 1 : 0) + (v === 'mitico' ? 1 : 0) - Math.floor(power / 45), 3, 7);
export const luckOf = (st, r, hot, env) => st.luck + (env?.when === 'noche' ? st.moon : 0) + (env && env.weather !== 'sol' ? st.rain : 0) + clamp((r - 8) / 20, 0, 1) * 12 + (hot ? 25 * (1 + st.hot / 100) : 0) + (env?.extra || 0);
export const waitOf = (st, hot, rnd) => (3 + rnd() * 4.5) * (hot ? 0.65 : 1) / (1 + st.speed / 100);
export const makeHot = (R, rnd, extra = 0) => (extra ? [0, 1, 2] : [0, 1]).map(i => { const a = i > 1 ? (rnd() - 0.5) * 0.2 : (i ? 1 : -1) * (0.12 + rnd() * 0.36), r = lerp(8.5, Math.max(10, R - 1), rnd()); return { x: Math.sin(a) * r, z: -Math.cos(a) * r - 1, r: 1.9 }; });
export const isHot = (hot, p) => hot.some(h => Math.hypot(h.x - p.x, h.z - p.z) < h.r);

// remote: en una sala, el servidor decide puntos calientes, espera y pez. Sin sala vale null y todo ocurre aquí.
export class Fishing {
  constructor(store, rnd = Math.random) { this.store = store; this.rnd = rnd; this.on = () => {}; this.remote = null; this.state = 'idle'; this.t = 0; this.aim = { x: 0, z: -13 }; this.hot = []; this.env = { zone: 'lago', when: 'dia', weather: 'sol' }; this.clear(); }
  clear() { this.fight = null; this.catch = null; this.hotIn = false; this.nib = 0; }
  go(s) { this.state = s; this.t = 0; this.on('state', s); }
  start() { this.clear(); this.makeHotspots(); this.setAim(this.aim.x, this.aim.z); this.go('aim'); }
  stop() { this.clear(); this.go('idle'); }
  makeHotspots() { this.hot = this.remote ? this.remote.hot || [] : makeHot(this.store.stats().range, this.rnd, this.store.stats().spots); if (this.env.frenzy) this.hot.push({ x: 0, z: -13, r: 9 }); }
  // Limita el punto elegido al abanico que permite el alcance de la caña.
  setAim(x, z) { const R = this.store.stats().range; let a = Math.atan2(x, -(z + 1)), r = Math.hypot(x, z + 1); a = clamp(a, -0.62, 0.62); r = clamp(r, 6.5, R); this.aim = { x: Math.sin(a) * r, z: -Math.cos(a) * r - 1, r, max: R }; }

  // Único botón de acción: su efecto depende de la fase.
  press() {
    switch (this.state) {
      case 'aim': return this.cast();
      case 'waiting':
        if (this.nib > 0) { this.nib = 0; if (!this.remote) this.wait = this.t + 2.5 + this.rnd() * 3; this.nibbles = []; this.on('early'); } else this.retrieve(); return;
      case 'bite': return this.hook();
      case 'fight': return this.strike();
      case 'lost': if (this.t > 0.6) this.start(); return;
    }
  }
  cast() {
    this.target = { ...this.aim }; this.hotIn = isHot(this.hot, this.target);
    this.store.s.stats.casts++; this.landed = false; this.go('casting'); this.on('cast');
  }
  retrieve() { this.on('retrieve'); this.go('aim'); }
  beginWait() {
    const st = this.store.stats(); const base = this.remote ? 4 : waitOf(st, this.hotIn, this.rnd);
    this.wait = this.remote ? Infinity : base + 0.8; this.nibbles = []; const n = Math.floor(this.rnd() * 3); for (let i = 0; i < n; i++) this.nibbles.push(1 + (base - 1.2) * ((i + this.rnd() * 0.7) / n)); this.go('waiting');
  }
  bite(sent) {
    const st = this.store.stats(), luck = luckOf(st, this.target.r, this.hotIn, this.env); this.sent = sent;
    const first = !this.store.s.tutorial;
    this.sp = sent ? speciesById[sent.id] : first ? speciesById.perca : this.env.legend && this.rnd() < this.env.legend ? speciesById.abuelo : pickSpecies({ ...this.env, luck, lure: this.store.s.equip.lure, equip: this.store.s.equip }, this.rnd);
    this.window = (first ? 3.2 : 1.7 - this.sp.speed * 0.5) * (1 + st.window / 100); this.go('bite'); this.on('bite');
  }
  hook() {
    if (this.boot) { this.boot = false; this.reason = 'boot'; this.store.addLoss(); this.go('lost'); this.on('boot'); return; }
    const st = this.store.stats(), sp = this.sp, diff = zoneById[this.env.zone].diff, z = this.sent || (this.store.s.tutorial ? rollVariant(rollFish(sp, this.hotIn, this.rnd), luckOf(st, this.target?.r || 12, this.hotIn, this.env), this.rnd) : rollFish(sp, this.hotIn, this.rnd)), { cm, kg, k } = z, v = z.v || null;
    const resist = clamp(sp.resist + k * 0.1, 0, 1);
    const f = this.fight = {
      sp, cm, kg, v, resist, need: needOf(sp, k, st.power, v), hits: 0, misses: 0, perfects: 0,
      phase: this.rnd() * 2, dir: 1, pos: 0.5, clock: 0, turn: 1.2, zoneC: 0.5, zoneW: clamp(0.33 - resist * 0.11 - diff * 0.12, 0.14, 0.34) * (1 + st.focus / 100), zoneV: 0,
      speed: sp.speed * (v === 'mitico' ? 1.12 : 1) * (1 + diff * 0.45) * (1 - Math.min(st.control, 90) * 0.0042), tension: 18, max: 100 + st.strength * 0.8, power: st.power,
      surge: 0, nextSurge: 3 + this.rnd() * 3, lock: 0.35, prog: 0, shown: 0, last: null,
    };
    // Pez contra sedal
    f.force = forceOf(kg, resist, sp.rarity); f.pull = pullOf(kg, resist); f.ratio = f.pull / Math.max(0.5, st.kg); f.load = loadOf(f.ratio); f.shock = 1 - Math.min(st.shock, 95) * 0.007;
    f.save = st.save; f.strain = 0; f.limit = 0.92 + this.rnd() * 0.16; f.red = 0; f.pulled = 0; f.tug = 0; f.out = this.target ? this.target.r || 12 : 12;
    if (!this.store.s.tutorial) { f.load = Math.min(f.load, 1); f.speed *= 0.8; f.zoneW *= 1.25; f.nextSurge = 99; }
    if (sp.wild) f.load = Math.min(f.load, 1.05); // con el sedal trenzado de Bruno
    this.placeZone(); this.go('fight'); this.on('hook');
  }
  placeZone() { const f = this.fight, m = f.zoneW / 2 + 0.05; f.zoneC = lerp(m, 1 - m, this.rnd()); f.zoneV = f.resist > 0.62 ? (this.rnd() < 0.5 ? -1 : 1) * 0.07 * f.resist : 0; }
  // Posición de la línea según el comportamiento de la especie.
  moveLine(dt) {
    const f = this.fight, tri = x => { x = ((x % 2) + 2) % 2; return x < 1 ? x : 2 - x; }; f.clock += dt; let v = f.speed * (f.surge > 0 ? 1.18 : 1);
    switch (f.sp.pattern) {
      case 'rafagas': v *= 1 + 0.65 * Math.sin(f.clock * 2.6); f.phase += v * dt; f.pos = tri(f.phase); break;
      case 'quiebros': if ((f.turn -= dt) <= 0) { f.dir *= -1; f.turn = 0.7 + this.rnd() * 1.5; } f.phase += v * dt * f.dir; f.pos = tri(f.phase); break;
      case 'abisal': f.phase += v * dt; f.pos = clamp(0.5 + 0.36 * Math.sin(f.phase * 2.7) + 0.17 * Math.sin(f.phase * 5.9 + 1), 0, 1); break;
      case 'lineal': f.phase += v * dt; f.pos = tri(f.phase); break;
      default: f.phase += v * dt; f.pos = 0.5 - 0.5 * Math.cos(f.phase * Math.PI);
    }
  }
  inZone() { const f = this.fight; return Math.abs(f.pos - f.zoneC) <= f.zoneW / 2; }
  strike() {
    const f = this.fight; if (f.lock > 0) return; f.lock = 0.16; const off = Math.abs(f.pos - f.zoneC) / (f.zoneW / 2);
    if (off <= 1) {
      const perfect = off < 0.3; f.hits++; if (perfect) f.perfects++; f.prog = f.hits / f.need; f.tension = Math.max(0, f.tension - (perfect ? 24 : 15)); f.surge = 0;
      f.zoneW *= 0.91; f.speed *= 1.065; f.last = { ok: true, perfect, at: f.clock }; this.store.addHit(perfect);
      if (f.hits >= f.need) { this.on('hit', f.last); this.land(); return; }
      this.placeZone(); this.on('hit', f.last);
    } else {
      f.misses++; this.store.s.stats.misses++; if (f.tension >= f.max * 0.98) f.strain += 0.2 * f.load; f.tension += (1 + f.load) / 2 * (15 + f.resist * 17) * (1 - Math.min(f.power, 90) * 0.0035) * (f.surge > 0 ? 1.35 : 1); f.last = { ok: false, at: f.clock }; this.on('miss');
    }
  }
  wearLine(broke) { const f = this.fight; this.store.addWear?.((0.4 + f.force) * f.load + f.red * 0.7 + (broke ? 5 : 0)); }
  land() { const f = this.fight; this.wearLine(false); this.catch = { id: f.sp.id, v: f.v, kg: f.kg, cm: f.cm, zone: this.env.zone, clean: f.misses === 0, hot: this.hotIn, perfects: f.perfects, ...(this.env.hold ? { hold: true } : {}) }; this.leapt = false; this.go('landing'); }
  update(dt) {
    this.t += dt; if (this.nib > 0) this.nib -= dt;
    if (this.state === 'casting') { if (!this.landed && this.t >= CAST_TIME) { this.landed = true; this.on('splash'); } if (this.t >= CAST_TIME + 0.35) this.beginWait(); }
    else if (this.state === 'waiting') { if (this.nibbles.length && this.t >= this.nibbles[0]) { this.nibbles.shift(); this.nib = 0.45; this.on('nibble'); } if (this.t >= this.wait) this.bite(); }
    else if (this.state === 'bite') { if (this.t >= this.window) { this.reason = 'late'; this.store.addLoss(); this.go('lost'); this.on('escape'); } }
    else if (this.state === 'fight') {
      const f = this.fight; if (f.lock > 0) f.lock -= dt; this.moveLine(dt); const m = f.zoneW / 2 + 0.03; f.zoneC += f.zoneV * dt; if (f.zoneC < m || f.zoneC > 1 - m) { f.zoneC = clamp(f.zoneC, m, 1 - m); f.zoneV *= -1; }
      const soft = 1 - Math.min(f.power, 90) * 0.004;
      if (f.surge > 0) { f.surge -= dt; f.tension += (7 + f.resist * 11) * soft * f.load * dt; f.pulled += (0.6 + f.force * 6) * dt; if ((f.tug -= dt) <= 0) { f.tug = 0.34 + this.rnd() * 0.22; const k = f.force * (0.75 + this.rnd() * 0.25); f.tension += 5 * k * f.load * f.shock; this.on('tug', k); } } else { f.pulled *= Math.exp(-dt * 0.9); f.tug = 0; f.tension += (1.6 + f.resist * 3.2) * soft * f.load * dt; if ((f.nextSurge -= dt) <= 0) { f.surge = 1.1 + f.resist * 0.9; f.nextSurge = 4.5 - f.resist * 1.6 + this.rnd() * 3; this.on('surge'); } }
      f.shown += (f.prog - f.shown) * Math.min(1, dt * 4);
      // En rojo el sedal se va dañando; fuera del rojo se recupera despacio. Rompe al agotar su aguante, no por un golpe de mala suerte.
      f.out = Math.max(2, lerp(this.target?.r || 12, 4, f.shown) + f.pulled); f.tension = Math.min(f.tension, f.max); const k = f.tension / f.max, red = tensionState(k) === 3;
      if (red) { if (!f.inRed) this.on('red'); f.red += dt; f.strain += dt * (0.24 + (k - 0.86) * 2.6) * f.load * (f.surge > 0 ? 1.25 : 1); } else f.strain = Math.max(0, f.strain - dt * 0.14); f.inRed = red;
      if (f.strain >= f.limit && f.save > 0) { f.save--; f.strain = 0; f.surge = 0; f.tension = f.max * 0.4; f.inRed = false; this.on('saved'); }
      if (f.strain >= f.limit) { this.wearLine(true); this.lost = { kg: f.kg, ratio: f.ratio, misses: f.misses }; this.reason = 'snap'; this.store.addLoss(); this.go('lost'); this.on('snap'); }
    } else if (this.state === 'landing') { if (!this.leapt && this.t > 0.5) { this.leapt = true; this.on('leap'); } if (this.t >= LAND_TIME) { this.reward = this.store.addCatch(this.catch); this.go('result'); this.on('caught'); } }
  }
}
