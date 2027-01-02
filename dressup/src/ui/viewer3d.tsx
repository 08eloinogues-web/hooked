import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import type * as T3 from 'three'
import type { GarmentMesh, Sheet } from '../../shared/engine3d/volume'
import type { FabricId } from '../../shared/types'

/** Respuesta a la luz de cada tejido. Son valores genéricos del material, no medidos en la foto. */
const CLOTH: Record<FabricId, { rough: number; sheen: number; metal: number; relief: number }> = { jersey: { rough: 0.92, sheen: 0.35, metal: 0, relief: 1 }, popelina: { rough: 0.85, sheen: 0.15, metal: 0, relief: 0.8 }, felpa: { rough: 1, sheen: 0.6, metal: 0, relief: 1.2 }, punto: { rough: 1, sheen: 0.7, metal: 0, relief: 2 }, lana: { rough: 1, sheen: 0.7, metal: 0, relief: 1.3 }, sarga: { rough: 0.88, sheen: 0.15, metal: 0, relief: 1 }, denim: { rough: 0.95, sheen: 0.1, metal: 0, relief: 1.5 }, piel: { rough: 0.48, sheen: 0, metal: 0, relief: 1 }, saten: { rough: 0.38, sheen: 0.4, metal: 0, relief: 0.6 }, nailon: { rough: 0.55, sheen: 0.1, metal: 0, relief: 0.8 }, lona: { rough: 0.95, sheen: 0, metal: 0, relief: 1.2 }, metal: { rough: 0.3, sheen: 0, metal: 0.8, relief: 0.5 } }
export interface ModelSource { mesh: GarmentMesh; front: HTMLCanvasElement; back: HTMLCanvasElement | null; fabric: FabricId; name: string }

/** Color medio de la tela en la foto: es lo que usamos donde no hay imagen. */
function cloth(c: HTMLCanvasElement): string { const t = document.createElement('canvas'); t.width = t.height = 40; const g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(c, 0, 0, 40, 40); const d = g.getImageData(0, 0, 40, 40).data, l: number[][] = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3]! > 230) l.push([d[i]!, d[i + 1]!, d[i + 2]!]); if (!l.length) return '#8C8C8A'; const m = [0, 1, 2].map((k) => l.map((x) => x[k]!).sort((a, b) => a - b)[l.length >> 1]!); return `rgb(${m.join(',')})` }
/** Lleva el color del borde hacia fuera para que no asome el fondo en los cantos. */
function bleed(c: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const k = Math.min(1, 1024 / Math.max(c.width, c.height)); const o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); const g = o.getContext('2d')!; g.fillStyle = color; g.fillRect(0, 0, o.width, o.height)
  for (const r of [14, 9, 5, 2]) for (let a = 0; a < 8; a++) g.drawImage(c, Math.cos((a * Math.PI) / 4) * r, Math.sin((a * Math.PI) / 4) * r, o.width, o.height); g.drawImage(c, 0, 0, o.width, o.height); return o
}
const geometry = (T: typeof T3, s: Sheet) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(s.position, 3)); g.setAttribute('normal', new T.BufferAttribute(s.normal, 3)); g.setAttribute('uv', new T.BufferAttribute(s.uv, 2)); const c = new Float32Array(s.certainty.length * 3); s.certainty.forEach((v, i) => c.set(v > 0.5 ? [0.34, 0.42, 0.16] : v > 0 ? [0.82, 0.5, 0.16] : [0.5, 0.49, 0.47], i * 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setIndex(new T.BufferAttribute(s.index, 1)); return g }
/** Objeto listo para mostrar o exportar: cara vista con la foto, cara interior lisa. */
export function build(T: typeof T3, s: ModelSource) {
  const color = cloth(s.front); const group = new T.Group(); group.name = s.name; const m = CLOTH[s.fabric]; const plain = new T.Color(color), inside = plain.clone().multiplyScalar(0.55); const trash: { dispose(): void }[] = []
  const tex = (c: HTMLCanvasElement) => { const t = new T.CanvasTexture(bleed(c, color)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; trash.push(t); return t }
  const swaps: { mesh: T3.Mesh; real: T3.Material; map: T3.Material }[] = []
  for (const [name, sheet, photo] of [['frente', s.mesh.front, s.front], ['espalda', s.mesh.back, s.back]] as const) {
    const geo = geometry(T, sheet); const t = photo && tex(photo); const real = new T.MeshPhysicalMaterial({ map: t, color: t ? 0xffffff : plain, roughness: m.rough, metalness: m.metal, sheen: m.sheen, sheenRoughness: 0.7, sheenColor: plain.clone().lerp(new T.Color('#fff'), 0.4), bumpMap: t, bumpScale: m.relief * 1.4 }); const map = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
    const outer = new T.Mesh(geo, real); outer.name = name; const inner = new T.Mesh(geo, new T.MeshStandardMaterial({ color: inside, roughness: 1, side: T.BackSide })); inner.name = `${name}-interior`; group.add(outer, inner); swaps.push({ mesh: outer, real, map }); trash.push(geo, real, map, inner.material as T3.Material)
  }
  return { group, certainty: (on: boolean) => swaps.forEach((x) => (x.mesh.material = on ? x.map : x.real)), dispose: () => trash.forEach((x) => x.dispose()) }
}
export async function exportGlb(s: ModelSource): Promise<Blob> { const [T, { GLTFExporter }] = await Promise.all([import('three'), import('three/examples/jsm/exporters/GLTFExporter.js')]); const b = build(T, s); b.group.userData = { motor: s.mesh.report.engine, aviso: 'Reconstrucción estimada a partir de fotografías', superficieSinFoto: `${s.mesh.report.unknown} %` }; try { return new Blob([(await new GLTFExporter().parseAsync(b.group, { binary: true })) as ArrayBuffer], { type: 'model/gltf-binary' }) } finally { b.dispose() } }

export type Angle = 'frente' | 'lado' | 'espalda'
export function Viewer3D({ source, certainty, angle, className = '' }: { source: ModelSource | null; certainty: boolean; angle: { to: Angle; n: number }; className?: string }) {
  const host = useRef<HTMLDivElement>(null), ctl = useRef<{ show(s: ModelSource | null): void; certainty(on: boolean): void; turn(a: Angle): void; stop(): void } | null>(null); const still = useReducedMotion(); const [state, setState] = useState<'carga' | 'listo' | 'sin'>('carga'); const last = useRef({ source, certainty, angle }); last.current = { source, certainty, angle }
  useEffect(() => {
    let dead = false; const el = host.current!
    void (async () => {
      try {
        const [T, { OrbitControls }, { RoomEnvironment }] = await Promise.all([import('three'), import('three/examples/jsm/controls/OrbitControls.js'), import('three/examples/jsm/environments/RoomEnvironment.js')]); if (dead) return
        const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05; el.appendChild(r.domElement); r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;outline:none'
        const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 0.01, 30); const pm = new T.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), 0.04); scene.environment = env.texture; scene.environmentIntensity = 0.62; const key = new T.DirectionalLight(0xfff4e4, 1.5); cam.add(key); key.position.set(-1.2, 1.4, 0.6); scene.add(cam)
        const o = new OrbitControls(cam, r.domElement); o.enableDamping = true; o.enablePan = false; o.minPolarAngle = 0.35; o.maxPolarAngle = Math.PI - 0.5; o.autoRotate = !still; o.autoRotateSpeed = 1.3; o.addEventListener('start', () => { o.autoRotate = false; to = null })
        let cur: ReturnType<typeof build> | null = null, to: number | null = null, raf = 0, dist = 2, seen = true
        const fit = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }
        const frame = () => { raf = requestAnimationFrame(frame); if (!seen || document.hidden) return; if (to !== null) { const p = new T.Spherical().setFromVector3(cam.position); let d = to - p.theta; d = Math.atan2(Math.sin(d), Math.cos(d)); p.theta += still ? d : d * 0.11; p.phi += (Math.PI / 2 - 0.08 - p.phi) * 0.11; cam.position.setFromSpherical(p); if (Math.abs(d) < 0.004) to = null } o.update(); r.render(scene, cam) }
        const ro = new ResizeObserver(fit); ro.observe(el); const io = new IntersectionObserver(([e]) => { seen = e!.isIntersecting }); io.observe(el); fit()
        ctl.current = {
          show(s) { const first = !cur; cur && (scene.remove(cur.group), cur.dispose()); cur = s && build(T, s); if (!cur || !s) return; scene.add(cur.group); const R = s.mesh.report, H = R.lengthCm / 100, W = R.widthCm / 100; const half = Math.tan(((cam.fov / 2) * Math.PI) / 180); dist = Math.max(H / 2 / half, W / 2 / half / cam.aspect) * 1.18 + R.depthCm / 200; if (first) cam.position.setFromSpherical(new T.Spherical(dist, Math.PI / 2 - 0.08, 0.5)); else cam.position.setLength(dist); o.minDistance = dist * 0.35; o.maxDistance = dist * 1.7 },
          certainty: (on) => cur?.certainty(on), turn: (a) => { o.autoRotate = false; to = a === 'frente' ? 0 : a === 'lado' ? Math.PI / 2 : Math.PI },
          stop() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); o.dispose(); cur?.dispose(); env.dispose(); pm.dispose(); r.dispose(); r.forceContextLoss(); r.domElement.remove() },
        }
        ctl.current.show(last.current.source); ctl.current.certainty(last.current.certainty); if (last.current.angle.n) ctl.current.turn(last.current.angle.to); frame(); setState('listo')
      } catch (e) { console.warn('[3D]', (e as Error).message); if (!dead) setState('sin') }
    })(); return () => { dead = true; ctl.current?.stop(); ctl.current = null }
  }, [still])
  useEffect(() => { ctl.current?.show(source); ctl.current?.certainty(last.current.certainty) }, [source]); useEffect(() => ctl.current?.certainty(certainty), [certainty]); useEffect(() => { if (angle.n) ctl.current?.turn(angle.to) }, [angle])
  return <div ref={host} role="img" aria-label={source ? `Modelo 3D estimado de ${source.name}. Arrastra para girarlo.` : 'Visor 3D'} className={`relative cursor-grab active:cursor-grabbing ${className}`} data-estado={state}>{state === 'sin' && <p className="absolute inset-0 grid place-items-center p-8 text-center">Este dispositivo no puede mostrar gráficos 3D.</p>}</div>
}
