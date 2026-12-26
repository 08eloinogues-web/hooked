// Lógica de pesca sin dependencias gráficas: lanzamiento, picada, precisión, tensión y captura.
import { rollVariant } from './variants.js';
import { BAITS, dryBonus, farBonus, omen } from './premios.js';
import { lacks, famOf, pullOf, forceOf, loadOf, tensionState, RARITY, SPECIES, TENSION, LEAPS, HUNTERS, speciesById, zoneById, currentEvent } from './data.js';

export const CAST_RELEASE = 0.62, CAST_TIME = 1.55, LAND_TIME = 2.3;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;

export function pickSpecies(ctx, rnd = Math.random) {
  // recent: lo último que ha picado (sale menos); dry: picadas seguidas sin nada raro (la espera se compensa y a la octava pica algo bueno).
  const ev = currentEvent(), dry = ctx.dry || 0, luck = ctx.luck; let tot = 0; const list = [];
  for (const sp of SPECIES) {
    const isEv = sp.event && sp.event === ev.id; if (!isEv && !sp.zones.includes(ctx.zone)) continue; if (lacks(sp, ctx.equip).length) continue;
    let w = isEv ? 2.2 : RARITY[sp.rarity].weight; w *= 1 + luck * 0.012 * sp.rarity;
    if (sp.lures.includes(ctx.lure)) w *= 2.1; if (sp.when === ctx.when) w *= 1.6; if (sp.weather === ctx.weather) w *= 1.35;
    const i = ctx.recent ? ctx.recent.indexOf(sp.id) : -1; if (i >= 0) w *= [0.25, 0.5, 0.75][i] ?? 1; if (ctx.far && sp.rarity > 2) w *= farBonus(ctx.far); if (sp.rarity > 1) w *= dryBonus(dry); else if (dry >= 7) w *= 0.001;
    tot += w; list.push([sp, w]);
  }
  let x = rnd() * tot; for (const [sp, w] of list) if ((x -= w) <= 0) return sp; return list[0][0];
}
export const whenOf = h => (h >= 5 && h < 8) || (h >= 17.5 && h < 20.5) ? 'alba' : h >= 8 && h < 17.5 ? 'dia' : 'noche';

// Tamaño y peso de un pez concreto; el servidor usa la misma función.
export function rollFish(sp, hot, rnd = Math.random) {
  const cm = lerp(sp.cm[0], sp.cm[1], clamp((rnd() < 0.1 ? 0.8 + rnd() * 0.2 : Math.pow(rnd(), 1.5)) + (hot ? 0.08 : 0), 0, 1)), k = (cm - sp.cm[0]) / (sp.cm[1] - sp.cm[0]);
  const kg = lerp(sp.kg[0], sp.kg[1], Math.pow(k, 1.9)) * (0.94 + rnd() * 0.12); return { cm: Math.round(cm), kg: kg < 10 ? +kg.toFixed(2) : +kg.toFixed(1), k };
}
// Lo que ha ido picando a una persona, para no repetir siempre lo mismo.
export const note = (o, sp) => { o.recent = [sp.id, ...(o.recent || []).filter(x => x !== sp.id)].slice(0, 3); o.dry = sp.rarity > 1 ? 0 : (o.dry || 0) + 1; };
export const JUMP = 1.05;
export const needOf = (sp, k, power, v) => clamp(sp.hits + (k > 0.8 ? 1 : 0) + (v === 'mitico' ? 1 : 0) - Math.floor(power / 45), 3, 7);
export const luckOf = (st, r, hot, env) => st.luck + (env?.when === 'noche' ? st.moon : 0) + (env && env.weather !== 'sol' ? st.rain : 0) + clamp((r - 8) / 20, 0, 1) * 12 + (hot ? 25 * (1 + st.hot / 100) : 0) + (env?.extra || 0);
export const waitOf = (st, hot, rnd) => (3 + rnd() * 4.5) * (hot ? 0.65 : 1) / (1 + st.speed / 100);
export const makeHot = (R, rnd, extra = 0) => (extra ? [0, 1, 2] : [0, 1]).map(i => { const a = i > 1 ? (rnd() - 0.5) * 0.2 : (i ? 1 : -1) * (0.12 + rnd() * 0.36), r = lerp(8.5, Math.max(10, R - 1), rnd()); return { x: Math.sin(a) * r, z: -Math.cos(a) * r - 1, r: 1.9 }; });
export const isHot = (hot, p) => hot.some(h => Math.hypot(h.x - p.x, h.z - p.z) < h.r);

// remote: en una sala, el servidor decide puntos calientes, espera y pez. Sin sala vale null y todo ocurre aquí.
export class Fishing {
  constructor(store, rnd = Math.random) { this.store = store; this.rnd = rnd; this.on = () => {}; this.remote = null; this.state = 'idle'; this.t = 0; this.aim = { x: 0, z: -13 }; this.hot = []; this.luck = { recent: [], dry: store.s.stats.caught < 4 ? 4 : 0 }; this.hold = false; this.env = { zone: 'lago', when: 'dia', weather: 'sol' }; this.clear(); }
  clear() { this.glow = null; this.fight = null; this.plan = null; this.hold = false; this.catch = null; this.hotIn = false; this.nib = 0; }
  go(s) { this.state = s; this.t = 0; this.on('state', s); }
  // Pesca en solitario y ya aprendida: ahí hay racha, cofres, fiebre y suerte guardada. En salas y competiciones, no.
  get solo() { return !this.remote && !this.store.s.lent && !!this.store.s.tutorial; }
  get fever() { return this.solo && this.store.s.fiebre.t > 0; }
  get bait() { return this.solo && BAITS[this.store.s.cebo] || null; }
  // Equipo más cebo, para decidir qué pica. En la pelea el cebo no cuenta.
  lureStats() { const st = this.store.stats(), b = this.bait; if (b?.add) for (const k in b.add) st[k] += b.add[k]; return st; }
  luckNow() { return luckOf(this.lureStats(), this.target?.r || 12, this.hotIn, this.env) + (this.fever ? 35 : 0); }
  lose() { this.gone = this.store.addLoss(this.solo); }
  // Un cofre sube junto al muelle: el botón de acción lo abre.
  treasure() { this.clear(); this.chest = { kind: this.store.nextChest(), got: null }; this.go('cofre'); this.on('cofre', this.chest.kind); }
  start() { this.clear(); this.chest = null; if (this.solo && this.store.startFever()) this.on('fiebre'); this.makeHotspots(); this.setAim(this.aim.x, this.aim.z); this.go('aim'); }
  stop() { this.clear(); this.go('idle'); }
  makeHotspots() { this.hot = this.remote ? this.remote.hot || [] : makeHot(this.store.stats().range, this.rnd, this.store.stats().spots); if (this.env.frenzy || this.fever) this.hot.push({ x: 0, z: -13, r: 9 }); }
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
      case 'cofre': if (!this.chest.got) { if (this.t > 1.1 && (this.chest.got = this.store.openChest(this.chest.kind))) { this.t = 0; this.on('abrir', this.chest.kind); } } else if (this.t > 1.3) this.start(); return;
    }
  }
  cast() {
    this.target = { ...this.aim }; this.hotIn = isHot(this.hot, this.target);
    this.store.s.stats.casts++; this.landed = false; this.go('casting'); this.on('cast');
  }
  retrieve() { this.plan = null; this.on('retrieve'); this.go('aim'); }
  beginWait() {
    const st = this.store.stats(); const hot = this.fever, base = this.remote ? 4 : hot ? 0.5 + this.rnd() * 0.6 : waitOf(st, this.hotIn, this.rnd) * (this.bait?.fast || 1);
    this.wait = this.remote ? Infinity : base + 0.8; this.nibbles = []; const n = base < 1.6 ? 0 : Math.floor(this.rnd() * 3); for (let i = 0; i < n; i++) this.nibbles.push(1 + (base - 1.2) * ((i + this.rnd() * 0.7) / n)); this.plan = this.remote ? null : this.choose(); this.go('waiting');
  }
  // En solitario el pez existe desde que empieza la espera: su sombra ya ronda la boya.
  choose() {
    const luck = this.luckNow(), k = this.solo ? this.store.s.seca : null, eq = this.store.s.equip, first = !this.store.s.tutorial;
    const sp = first ? speciesById.perca : pickSpecies({ ...this.env, ...this.luck, ...(k ? { dry: k.r, far: k.e } : {}), luck, lure: eq.lure, equip: eq }, this.rnd); if (!first) note(this.luck, sp); if (k) { k.r = sp.rarity > 1 ? 0 : k.r + 1; k.e = sp.rarity > 2 ? 0 : k.e + 1; } const z = this.size(sp); return { sp, z, omen: k ? omen(sp.rarity, z.v, Math.random) : [] };
  }
  size(sp) { const z = rollFish(sp, this.hotIn, this.rnd); return this.store.s.tutorial ? rollVariant(z, this.luckNow(), this.rnd, this.lureStats()) : z; }
  bite(sent) {
    const st = this.store.stats(); this.sent = sent;
    const first = !this.store.s.tutorial;
    this.sp = sent ? speciesById[sent.id] : (this.plan ||= this.choose()).sp;
    if (!sent && !this.remote) this.tell(Infinity); if (this.solo) this.store.useBait(); this.window = (first ? 3.2 : 1.7 - this.sp.speed * 0.5) * (1 + st.window / 100); this.go('bite'); this.on('bite');
  }
  // La luz bajo la sombra sube de color en su momento.
  tell(k) { const o = this.plan?.omen; while (o?.length && o[0].at <= k) { const s = o.shift(); this.glow = { r: s.r, c: s.c, t: 0 }; this.on('brillo', s.r); } }
  hook() {
    if (this.boot) { this.boot = false; this.reason = 'boot'; this.lose(); this.go('lost'); this.on('boot'); return; }
    const sp = this.sp, z = this.sent || (this.plan?.sp === sp ? this.plan.z : this.size(sp)); this.mk(sp, z);
    // A veces, un cazador ve al pequeño en apuros.
    if (!this.sent && !this.remote && this.store.s.tutorial && sp.rarity < 2 && z.kg < 4 && this.rnd() < 0.12) { const eq = this.store.s.equip, L = SPECIES.filter(s => HUNTERS.has(s.id) && s.zones.includes(this.env.zone) && !lacks(s, eq).length); let x = this.rnd() * L.reduce((a, s) => a + RARITY[s.rarity].weight, 0); this.fight.thief = L.find(s => (x -= RARITY[s.rarity].weight) <= 0) || null; }
    this.placeZone(); this.go('fight'); this.on('hook');
  }
  // El cazador se queda con el anzuelo: empieza otra pelea, mucho más seria.
  snatch() { const old = this.fight, sp = old.thief; this.sp = sp; const f = this.mk(sp, this.size(sp)); f.misses = old.misses; f.perfects = old.perfects; f.prey = old.sp; f.seen = true; f.tension = f.max * 0.34; f.surge = 1.8; f.nextSurge = 4.5; f.jumps = 1; f.nextJump += 2.5; note(this.luck, sp); this.placeZone(); this.on('steal'); }
  mk(sp, z) {
    const st = this.store.stats(), diff = zoneById[this.env.zone].diff, { cm, kg, k } = z, v = z.v || null;
    const resist = clamp(sp.resist + k * 0.1, 0, 1);
    const f = this.fight = {
      sp, cm, kg, v, resist, need: needOf(sp, k, st.power, v), hits: 0, misses: 0, perfects: 0,
      phase: this.rnd() * 2, dir: 1, pos: 0.5, clock: 0, turn: 1.2, zoneC: 0.5, zoneW: clamp(0.33 - resist * 0.11 - diff * 0.12, 0.14, 0.34) * (1 + st.focus / 100), zoneV: 0,
      speed: sp.speed * (v === 'mitico' ? 1.12 : 1) * (1 + diff * 0.45) * (1 - Math.min(st.control, 90) * 0.0042), tension: 18, max: 100 + st.strength * 0.8, power: st.power,
      surge: 0, nextSurge: 3 + this.rnd() * 3, lock: 0.35, prog: 0, shown: 0, last: null, jump: 0, jumps: LEAPS.has(sp.id) ? 1 + Math.floor(this.rnd() * 2 + k) : 0, nextJump: 1.8 + this.rnd() * 2.6, held: 0, grow: 0, give: 0, gave: false, spool: 1, cap: st.kg, seen: false,
    };
    // Pez contra sedal
    f.force = forceOf(kg, resist, sp.rarity); f.pull = pullOf(kg, resist); f.ratio = f.pull / Math.max(0.5, st.kg); f.load = loadOf(f.ratio); f.shock = 1 - Math.min(st.shock, 95) * 0.007;
    f.save = st.save; f.strain = 0; f.limit = 0.92 + this.rnd() * 0.16; f.red = 0; f.pulled = 0; f.tug = 0; f.out = this.target ? this.target.r || 12 : 12;
    // Un ejemplar extraordinario pelea mucho más si no se llevan sus piezas; con el equipo prestado, igual para todos.
    f.help = v && !this.store.s.lent ? famOf(this.store.s.equip, v) : null; if (f.help !== null) { f.zoneW *= [0.8, 0.9, 1, 1.06][f.help]; f.speed *= [1.12, 1.06, 1, 1][f.help]; }
    if (!this.store.s.tutorial) { f.load = Math.min(f.load, 1); f.speed *= 0.8; f.zoneW *= 1.25; f.nextSurge = 99; f.jumps = 0; }
    return f;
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
  // Dar carrete: con la tensión alta, soltar el freno mientras se mantiene pulsado. El pez se va y la tensión cae.
  // A cambio hace falta un acierto más, una sola vez por pez. La bobina da para dos segundos por pez, a repartir.
  canGive() { const f = this.fight; return this.state === 'fight' && !!f && f.spool > 0.12 && f.tension / f.max >= TENSION[2][0]; }
  give(on) { const f = this.fight; if (this.state !== 'fight' || !f) return; if (!on) { f.give = 0; return; } if (!f.give && this.canGive()) { f.give = 1e-6; this.hold = false; } }
  inZone() { const f = this.fight; return Math.abs(f.pos - f.zoneC) <= f.zoneW / 2; }
  strike() {
    const f = this.fight; if (f.lock > 0 || f.give) return;
    // En el aire no se tira: hay que bajar la caña y darle sedal.
    if (f.jump > 0) { if (JUMP - f.jump < 0.2 || f.yank) return; f.yank = true; f.lock = 0.3; f.tension += (1 + f.load) / 2 * (13 + f.resist * 13); this.on('yank'); return; }
    f.lock = 0.16; const off = Math.abs(f.pos - f.zoneC) / (f.zoneW / 2);
    if (off <= 1) {
      const perfect = off < 0.3; f.hits++; if (perfect) f.perfects++; f.prog = f.hits / f.need; f.tension = Math.max(0, f.tension - (perfect ? 24 : 15)); f.surge = 0;
      f.zoneW *= 0.91 / (1 + f.grow); f.grow = 0; if (f.prog >= 0.5) f.seen = true; f.speed *= 1.065; f.last = { ok: true, perfect, at: f.clock }; this.store.addHit(perfect, this.solo);
      if (f.hits >= f.need) { this.on('hit', f.last); this.land(); return; }
      this.placeZone(); this.on('hit', f.last); if (f.thief) f.stealT = 0.55;
      if (f.hits === f.need - 1 && f.resist > 0.25 && this.store.s.tutorial) f.nextSurge = Math.min(f.nextSurge, 0.7); // el último arreón, al ver la orilla
    } else {
      f.misses++; this.store.s.stats.misses++; if (f.tension >= f.max * 0.98) f.strain += 0.2 * f.load; f.tension += (1 + f.load) / 2 * (15 + f.resist * 17) * (1 - Math.min(f.power, 90) * 0.0035) * (f.surge > 0 ? 1.35 : 1); f.last = { ok: false, at: f.clock }; this.on('miss');
    }
  }
  wearLine(broke) { const f = this.fight; this.store.addWear?.((0.4 + f.force) * f.load + f.red * 0.7 + (broke ? 5 : 0)); }
  land() { const f = this.fight; this.wearLine(false); this.catch = { id: f.sp.id, v: f.v, kg: f.kg, cm: f.cm, zone: this.env.zone, clean: f.misses === 0, hot: this.hotIn, perfects: f.perfects, ...(f.prey ? { prey: f.prey.id } : {}) }; this.leapt = false; this.go('landing'); }
  update(dt) {
    this.t += dt; if (this.nib > 0) this.nib -= dt; if (this.glow) this.glow.t += dt;
    if (this.fever && ['aim', 'casting', 'waiting', 'bite', 'fight'].includes(this.state)) { const q = this.store.s.fiebre; q.t -= dt; if (q.t <= 0) { q.t = 0; this.on('calma'); } }
    if (this.state === 'casting') { if (!this.landed && this.t >= CAST_TIME) { this.landed = true; this.on('splash'); } if (this.t >= CAST_TIME + 0.35) this.beginWait(); }
    else if (this.state === 'waiting') { if (this.nibbles.length && this.t >= this.nibbles[0]) { this.nibbles.shift(); this.nib = 0.45; this.on('nibble'); } if (this.plan) { this.tell(this.t / this.wait); if (this.wait - this.t < 0.75) this.tell(2); } if (this.t >= this.wait) this.bite(); }
    else if (this.state === 'bite') { if (this.t >= this.window) { this.reason = 'late'; this.lose(); this.go('lost'); this.on('escape'); } }
    else if (this.state === 'fight') {
      let f = this.fight; if (f.stealT > 0 && (f.stealT -= dt) <= 0) { this.snatch(); f = this.fight; } if (f.lock > 0) f.lock -= dt; this.moveLine(dt); const m = f.zoneW / 2 + 0.03; f.zoneC += f.zoneV * dt; if (f.zoneC < m || f.zoneC > 1 - m) { f.zoneC = clamp(f.zoneC, m, 1 - m); f.zoneV *= -1; }
      const soft = 1 - Math.min(f.power, 90) * 0.004;
      // Salto: un segundo sin tirar. Si cedes, el sedal descansa; si das un tirón, sufre.
      if (f.jump > 0) { if ((f.jump -= dt) <= 0) { f.jump = 0; f.nextJump = 4.5 + this.rnd() * 4; if (!f.yank) f.tension = Math.max(0, f.tension - 10); this.on('fall', !f.yank); f.yank = false; } }
      else if (f.jumps > 0 && f.surge <= 0 && f.hits > 0 && (f.nextJump -= dt) <= 0) { f.jumps--; f.jump = JUMP; f.seen = true; f.yank = false; f.held = 0; this.on('jump'); }
      // Mantener pulsado recoge sedal: el pez se acerca y la zona crece, pero la tensión sube, y mucho más si tira en ese momento.
      f.held = this.hold && !f.give && f.jump <= 0 ? f.held + dt : 0; f.reel = f.held > 0.24; if (f.reel) { f.tension += (f.surge > 0 ? 22 + f.resist * 18 : 5) * soft * f.load * dt; if (f.surge <= 0) { const g = Math.min(0.32, f.grow + 0.2 * dt); f.zoneW *= (1 + g) / (1 + f.grow); f.grow = g; } }
      if (f.give) {
        f.give += dt; f.spool -= dt / 2; f.tension *= Math.exp(-dt * 1.2); f.strain = Math.max(0, f.strain - dt * 0.35); f.pulled += (2 + f.force * 3) * dt; if (f.surge > 0) f.surge -= dt;
        if (!f.gave && f.give > 0.15) { f.gave = true; f.need++; f.prog = f.hits / f.need; this.on('give'); } if (f.spool <= 0) { f.spool = 0; f.give = 0; this.on('spool'); }
      }
      if (f.jump > 0 || f.give) { /* en el aire, o con el freno suelto, no carga el sedal */ } else if (f.surge > 0) { f.surge -= dt; f.tension += (7 + f.resist * 11) * soft * f.load * dt; f.pulled += (0.6 + f.force * 6) * dt; if ((f.tug -= dt) <= 0) { f.tug = 0.34 + this.rnd() * 0.22; const k = f.force * (0.75 + this.rnd() * 0.25); f.tension += 5 * k * f.load * f.shock; this.on('tug', k); } } else { f.pulled *= Math.exp(-dt * 0.9); f.tug = 0; f.tension += (1.6 + f.resist * 3.2) * soft * f.load * dt; if ((f.nextSurge -= dt) <= 0) { f.surge = 1.1 + f.resist * 0.9; f.nextSurge = 4.5 - f.resist * 1.6 + this.rnd() * 3; this.on('surge'); } }
      f.shown += (f.prog - f.shown) * Math.min(1, dt * 4);
      // En rojo el sedal se va dañando; fuera del rojo se recupera despacio. Rompe al agotar su aguante, no por un golpe de mala suerte.
      f.out = Math.max(2, lerp(this.target?.r || 12, 4, Math.min(1, f.shown + f.grow * 0.4)) + f.pulled); f.tension = Math.min(f.tension, f.max); const k = f.tension / f.max, red = tensionState(k) === 3;
      if (red) { if (!f.inRed) this.on('red'); f.red += dt; f.strain += dt * (0.24 + (k - 0.86) * 2.6) * f.load * (f.surge > 0 ? 1.25 : 1); } else f.strain = Math.max(0, f.strain - dt * 0.14); f.inRed = red;
      if (f.strain >= f.limit && f.save > 0) { f.save--; f.strain = 0; f.surge = 0; f.tension = f.max * 0.4; f.inRed = false; this.on('saved'); }
      if (f.strain >= f.limit) { this.wearLine(true); this.lost = { kg: f.kg, ratio: f.ratio, misses: f.misses }; this.reason = 'snap'; this.lose(); this.go('lost'); this.on('snap'); }
    } else if (this.state === 'landing') { if (!this.leapt && this.t > 0.5) { this.leapt = true; this.on('leap'); } if (this.t >= LAND_TIME) { this.reward = this.store.addCatch(this.catch, this.solo); this.go('result'); this.on('caught'); } }
  }
}
