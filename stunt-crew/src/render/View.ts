import * as THREE from 'three/webgpu';
import { Fn, clamp, convertToTexture, float, mix, pass, renderOutput, screenCoordinate, screenSize, screenUV, smoothstep, time, uniform, vec2, vec3, vec4, interleavedGradientNoise } from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { smaa } from 'three/addons/tsl/display/SMAANode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import type { Tier } from '../core/settings';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Renderer, post pipeline and resolution scaling. One place decides how a frame is finished. */
export class View {
  renderer!: THREE.WebGPURenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.08, 120); backend: 'WebGPU' | 'WebGL 2' = 'WebGPU'; tier!: Tier;
  /** 1 = open, 0 = black */
  exposure = uniform(1); /** cuánto abre el diafragma según la luz que hay delante */ ojo = uniform(1); focus = uniform(9); blur = uniform(0);
  scale = 1; private pipe: THREE.RenderPipeline | null = null; private lens: THREE.RenderPipeline | null = null; private ema = 16; private hold = 0; private cooldown = 2; private atasco = 0; onSlow: () => void = () => {}; /** la tarjeta gráfica se ha caído */ onLost: () => void = () => {}; private escena: N = null;

  constructor(private canvas: HTMLCanvasElement) {}
  async init(forceWebGL: boolean) {
    this.camera.layers.enable(2); /* lo de los locales */
    const mk = (gl: boolean) => new THREE.WebGPURenderer({ canvas: this.canvas, antialias: false, forceWebGL: gl, powerPreference: 'high-performance' });
    this.renderer = mk(forceWebGL); await this.renderer.init(); const rr = this.renderer as N, pierde = rr.onDeviceLost; rr.onDeviceLost = (i: N) => { pierde.call(rr, i); if (i?.reason !== 'destroyed') this.onLost(); }; this.backend = (this.renderer.backend as N).isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
    const r = this.renderer; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.5; r.outputColorSpace = THREE.SRGBColorSpace; addEventListener('resize', () => this.resize());
  }
  configure(t: Tier) { this.tier = t; this.scale = 1; this.cooldown = 2; this.resize(); this.build(); }
  resize() { const w = innerWidth, h = innerHeight; if (!this.tier || !w || !h) return; this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.tier.pixelRatio) * this.scale); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  /** Two finishes: a clean one for play, and one with depth of field for the screens where the room is a backdrop. */
  private build() { this.pipe?.dispose(); this.lens?.dispose(); this.pipe = this.finish(false); this.lens = this.tier.dof ? this.finish(true) : null; this.table?.dispose(); this.table = null; }
  /** Another scene to draw instead of the world, while there is one. */
  other: { scene: THREE.Scene; camera: THREE.PerspectiveCamera; open: boolean } | null = null; private table: THREE.RenderPipeline | null = null;
  private finish(lens: boolean, S: THREE.Scene = this.scene, C: THREE.PerspectiveCamera = this.camera) {
    const t = this.tier, p = new THREE.RenderPipeline(this.renderer); p.outputColorTransform = false;
    const scene: N = pass(S, C); if (S === this.scene && !lens) this.escena = scene; let c: N = scene.getTextureNode('output'); const depth: N = scene.getTextureNode('depth');
    if (t.ao) { const g: N = (ao as N)(depth, null, C); g.resolutionScale = t.ao.scale; g.samples.value = t.ao.samples; g.radius.value = 0.55; g.thickness.value = 0.6; g.distanceExponent.value = 1.4; const a: N = g.getTextureNode(), px: N = vec2(1).div((screenSize as N)).mul(1 / t.ao.scale);
      // 3 x 3 box over the noise tile, otherwise it prints a fine grid into smooth surfaces
      let sum: N = float(0); for (const x of [-1.5, 0, 1.5]) for (const y of [-1.5, 0, 1.5]) sum = sum.add(a.sample((screenUV as N).add(px.mul(vec2(x, y)))).r); c = vec4(c.rgb.mul(mix(float(0.45), float(1), sum.div(9))), 1); }
    if (lens) c = (dof as N)(c, scene.getViewZNode(), this.focus, float(7), this.blur);
    if (t.bloom) {      // capped and masked at the frame edge, so a lamp entering frame cannot flare across the whole picture
      const e: N = (smoothstep as N)(0, 0.03, (screenUV as N).x).mul((smoothstep as N)(1, 0.97, (screenUV as N).x)).mul((smoothstep as N)(0, 0.045, (screenUV as N).y)).mul((smoothstep as N)(1, 0.955, (screenUV as N).y));
      c = c.add((bloom as N)(vec4(c.rgb.min(3.5).mul(e), 1), 0.2, 0.62, 1.2));
    }
    const graded: N = (renderOutput as N)(vec4(c.rgb.mul(this.exposure).mul(this.ojo), 1)); const liso: N = t.aa === 'smaa' ? (smaa as N)(graded) : (fxaa as N)(graded);
    // El suavizado de bordes y la escala dinámica ablandan la imagen: un realce que mira a los cuatro vecinos la devuelve a su sitio sin halos, porque nunca se sale de lo que hay alrededor.
    const src: N = t.nitidez ? Fn(() => { const T: N = (convertToTexture as N)(liso), q: N = vec2(1).div(screenSize as N), e: N = T.sample(screenUV).rgb.toVar(), a: N = T.sample((screenUV as N).add(q.mul(vec2(0, -1)))).rgb.toVar(), b: N = T.sample((screenUV as N).add(q.mul(vec2(-1, 0)))).rgb.toVar(), d: N = T.sample((screenUV as N).add(q.mul(vec2(1, 0)))).rgb.toVar(), h: N = T.sample((screenUV as N).add(q.mul(vec2(0, 1)))).rgb.toVar(); /* los cantos finos parpadean en puntos claros: un punto más claro que casi todo lo que lo rodea se acerca a su segundo vecino más claro */ const m1: N = a.max(h), m2: N = b.max(d), seg: N = m1.min(m2).max(a.min(h)).max(b.min(d)).toVar(); e.assign(e.min(seg.add(seg.mul(0.25)).add(0.015))); const lo: N = e.min(a).min(b).min(d).min(h), hi: N = e.max(seg), w: N = lo.min(float(1).sub(hi)).div(hi.max(0.004)).clamp(0, 1).sqrt().mul(-t.nitidez / 5), s: N = a.add(b).add(d).add(h).mul(w).add(e).div(w.mul(4).add(1)); return vec4(s.clamp(lo.sub(0.02), hi.add(0.02)), 1); })() : liso;
    // lens: gentle falloff and a trace of grain, both below the threshold of notice
    p.outputNode = Fn(() => { const q: N = src.toVar(); const d: N = (screenUV as N).sub(0.5).mul(vec2(1.0, 0.82)).length(); const g: N = (interleavedGradientNoise as N)((screenCoordinate as N).xy.add(time.mul(60).floor().mod(64).mul(5.588))).sub(0.5); const v: N = float(1).sub(smoothstep(0.4, 0.9, d).mul(0.22)); const o: N = q.rgb.mul(v); const l: N = (o as N).dot(vec3(0.3, 0.59, 0.11)); const s: N = (mix as N)(vec3(l), o, 1.17).add((mix as N)(vec3(-0.007, 0, 0.011), vec3(0.01, 0.003, -0.01), smoothstep(0.05, 0.75, l))).clamp(0, 1).toVar(); /* curva suave: negros con cuerpo y medios más limpios */ const k: N = s.mul(s).mul(float(3).sub(s.mul(2))); return vec4((clamp as N)((mix as N)(s, k, 0.52), 0, 1).add(g.mul(0.012)), 1); })();
    return p;
   
  }
  /** Cada pieza se prepara con el tono con el que luego se dibuja, y fuera de eso no se toca: así la imagen puede seguir en marcha mientras tanto. */
  /** Con esto puesto solo se dibuja el portal: lo demás se va montando y preparando detrás de sus puertas. */
  solo(si: boolean) { const c = this.camera.layers; if (si) { this.scene.traverse((o) => { if ((o as THREE.Light).isLight) o.layers.enable(4); }); if (c.mask !== 16) this.capas = c.mask; c.set(4); } else if (c.mask === 16) c.mask = this.capas; }
  private capas = 5;
  /** Lo que ya se preparó una vez se guarda un tiempo: si no, cada paso de la calle a casa obligaría a prepararlo todo de nuevo. */
  private guarda() {
    const r = this.renderer as N, n = r._nodes, p = r._pipelines; if (!n || !p || n.guardado) return; n.guardado = true; const S: N[] = [], P: N[] = [], a = n.delete, b = p._releasePipeline, c = p._releaseProgram;
    n.delete = function (o: N) { if (o.isRenderObject) { const q = this.get(o).nodeBuilderState; if (q && q.usedTimes === 1 && !q.fijo && this.nodeBuilderCache.get(this.getForRenderCacheKey(o)) === q) { q.fijo = true; q.usedTimes++; S.push([q, this.getForRenderCacheKey(o)]); if (S.length > 900) { const [v, k] = S.shift(); v.fijo = false; if (--v.usedTimes === 0) this.nodeBuilderCache.delete(k); } } } return a.call(this, o); };
    const suelta = () => { while (P.length > 1400) { const [q, prog] = P.shift(); q.fijo = false; if (q.usedTimes === 0) (prog ? c : b).call(p, q); } };
    p._releasePipeline = (q: N) => { if (!q.fijo) { q.fijo = true; P.push([q, false]); suelta(); } }; p._releaseProgram = (q: N) => { if (!q.fijo) { q.fijo = true; P.push([q, true]); suelta(); } };
  }
  private tono() { const r = this.renderer as N; if (r.tonoPropio) return; r.tonoPropio = true; const a = r._beginPreCompile, b = r._finishPreCompile, P: [N, N][] = []; r._beginPreCompile = (q: N) => { P.push([r.toneMapping, r.outputColorSpace]); r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.ColorManagement.workingColorSpace; a.call(r, q); }; r._finishPreCompile = () => { b.call(r); const t = P.pop(); if (t) [r.toneMapping, r.outputColorSpace] = t; }; }
  /** Prepara lo que hay en escena para el mismo destino en que se va a dibujar, a trozos y sin parar la página. Si la tarjeta deja de dar señales, sigue: lo que falte se prepara al dibujarlo. Con `solo`, nada más que lo que cuelga de ahí, aunque esté escondido. */
  async compile(paso: (p: number) => void = () => {}, todo = false, solo: THREE.Object3D | null = null) {
    const r = this.renderer as N, orig = r.compileAsync, mio = Object.prototype.hasOwnProperty.call(r, 'compileAsync'), suelta: THREE.Object3D[] = []; if (r._isDeviceLost || !this.escena) return; this.tono(); this.guarda(); const capas = this.camera.layers.mask; if (capas === 16) this.camera.layers.mask = this.capas; let vivo = performance.now(), k = 0, listo = false;
    if (todo || solo) (solo ?? this.scene).traverse((o) => { if (o.frustumCulled && (o as THREE.Mesh).isMesh) { o.frustumCulled = false; suelta.push(o); } }); const ve = solo?.visible; if (solo) solo.visible = true;
    r.compileAsync = (s: N, c: N) => orig.call(r, solo ?? s, c, solo ? s : null, (e: ProgressEvent) => { vivo = performance.now(); k = e.loaded / Math.max(1, e.total); paso(k); }); let p: Promise<void>; try { p = this.escena.compileAsync(r); } finally { if (mio) r.compileAsync = orig; else delete r.compileAsync; this.camera.layers.mask = capas; for (const o of suelta) o.frustumCulled = true; if (solo) solo.visible = ve!; }
    void p.catch((e) => console.warn('compile', e)).finally(() => (listo = true)); while (!listo) { await new Promise((f) => setTimeout(f, 40)); if (performance.now() - vivo > 15000) { console.warn('compile: sin noticias, al', Math.round(k * 100), '%'); return; } }
  }
  private subido = new WeakSet<object>(); private subidas = new WeakSet<THREE.Texture>();
  /** Las texturas de lo que hay en escena, de una en una y cediendo el paso: se puede estar jugando mientras tanto. */
  async texturas(raiz: THREE.Object3D = this.scene) {
    const L: THREE.Texture[] = [], ya = new Set<THREE.Material>(), pon = (t: unknown) => { const q = t as THREE.Texture; if (q?.isTexture && !(q as N).isRenderTargetTexture && !(q as N).isVideoTexture && q.image && !this.subidas.has(q)) { this.subidas.add(q); L.push(q); } };
    raiz.traverse((o) => { const m = (o as THREE.Mesh).material; for (const q of (Array.isArray(m) ? m : m ? [m] : []) as N[]) { if (ya.has(q)) continue; ya.add(q); for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap', 'lightMap', 'emissiveMap', 'alphaMap']) pon(q[k]); if (q._v) for (const k in q._v) pon(q._v[k]); } });
    let t = performance.now(); for (const q of L) { if (this.perdida) return; try { this.renderer.initTexture(q); } catch (e) { console.warn('textura', e); } if (performance.now() - t > 5) { await new Promise((f) => setTimeout(f, 0)); t = performance.now(); } }
  }
  /** Sube modelos y texturas a la tarjeta por tandas, con un respiro entre una y otra: si fuese todo en el primer fotograma, el juego se quedaría parado. Solo con algo delante que tape la escena. */
  async calienta(paso: (p: number) => void = () => {}) {
    const L: { m: THREE.Mesh; l: number; c: boolean; peso: number }[] = []; this.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry) return; let peso = 0; if (!this.subido.has(m.geometry)) { this.subido.add(m.geometry); for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) if (a) peso += ((a as THREE.BufferAttribute).array ?? (a as THREE.InterleavedBufferAttribute).data?.array)?.byteLength ?? 0; } for (const q of Array.isArray(m.material) ? m.material : [m.material]) if (q && !this.subido.has(q)) { this.subido.add(q); peso += 2.5e6; } if (peso > 0) L.push({ m, l: m.layers.mask, c: m.frustumCulled, peso }); });
    if (!L.length) return; const total = L.reduce((a, q) => a + q.peso, 0); let hecho = 0, tanda = 0; for (const q of L) q.m.layers.mask = 0; try { for (let i = 0; i < L.length; i++) { const q = L[i]; q.m.layers.mask = q.l; q.m.frustumCulled = false; hecho += q.peso; tanda += q.peso; if (tanda > total / 14 || i === L.length - 1) { tanda = 0; if (this.perdida) return; this.render(); paso(hecho / total); /* el motor solo redibuja una vez por refresco de pantalla */ await new Promise<void>((r) => { const k = setTimeout(r, 300); requestAnimationFrame(() => { clearTimeout(k); setTimeout(r); }); }); } } } finally { for (const q of L) { q.m.layers.mask = q.l; q.m.frustumCulled = q.c; } }
  }
  private get perdida() { return !!(this.renderer as N)._isDeviceLost; }
  render() { if (this.other?.open) { (this.table ??= this.finish(false, this.other.scene, this.other.camera)).render(); return; } (this.lens && this.blur.value > 0.04 ? this.lens : this.pipe!).render(); }

  /** Keeps the frame rate steady by trading resolution first; asks for a lower tier only when that is not enough. */
  govern(ms: number, dt: number) {
    if (document.hidden) return; /* un tirón suelto no cuenta; varios seguidos sí, que es una tarjeta que no puede */ if (ms > 400) { if (++this.atasco < 4) return; ms = 120; dt = 0.4; } else this.atasco = 0; this.ema += (ms - this.ema) * 0.06; this.cooldown -= dt; if (this.cooldown > 0) return; const t = this.tier;
    if (this.ema > 20.5) { if (this.scale > t.minScale + 0.01) { this.scale = Math.max(t.minScale, this.scale - 0.1); this.resize(); this.cooldown = 1.2; this.hold = 0; } else { this.hold += dt; if (this.hold > 3 && this.ema > 24) { this.hold = 0; this.cooldown = 4; this.onSlow(); } } }
    else { this.hold = 0; if (this.ema < 13 && this.scale < 1) { this.scale = Math.min(1, this.scale + 0.1); this.resize(); this.cooldown = 4; } }
  }
  get frameMs() { return this.ema; }
}
