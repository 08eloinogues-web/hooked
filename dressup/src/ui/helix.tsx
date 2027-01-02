import { useEffect, useRef } from 'react'
import type { Dna } from '../../shared/engine/dna'
/** ADN de estilo: dos hebras formadas por los colores de la persona; el grosor de cada tramo sigue el peso de sus estilos. */
export function Helix({ dna, className }: { dna: Dna; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!; let raf = 0, t = 0, vis = true; const still = matchMedia('(prefers-reduced-motion: reduce)').matches; const cols = (dna.colors.length ? dna.colors.map((x) => x.hex) : ['#C9D46A', '#F5F3EF', '#858585']).slice(0, 7); const st = dna.styles.length ? dna.styles : [{ pct: 100 }]
    const draw = () => {
      const r = Math.min(2, devicePixelRatio), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r) } g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); const N = 46, R = Math.min(w * 0.3, 150), cx = w / 2
      const pts: { x: number; y: number; z: number; c: string; r: number; x2?: number }[] = []; let acc = 0, si = 0
      for (let i = 0; i < N; i++) { const u = i / (N - 1); while (si < st.length - 1 && u * 100 > acc + st[si]!.pct) acc += st[si++]!.pct; const a = u * Math.PI * 3.4 + t, y = h * 0.05 + u * h * 0.9, rad = 3.5 + (st[si]!.pct / 100) * 13, env = 0.35 + 0.65 * Math.sin(Math.PI * u) ** 0.5; for (const s of [0, Math.PI]) pts.push({ x: cx + Math.cos(a + s) * R * env, y: y + Math.sin(a + s) * 8, z: Math.sin(a + s), c: cols[(si + (s ? 1 : 0) + Math.floor(i / 7)) % cols.length]!, r: rad * env, x2: s ? undefined : cx + Math.cos(a + Math.PI) * R * env }) }
      for (const p of pts) if (p.x2 !== undefined) { g.strokeStyle = 'rgba(245,243,239,.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x2, p.y); g.stroke() }
      for (const p of pts.sort((a, b) => a.z - b.z)) { const k = 0.62 + 0.38 * ((p.z + 1) / 2); g.globalAlpha = 0.35 + 0.65 * ((p.z + 1) / 2); const gr = g.createRadialGradient(p.x - p.r * 0.35 * k, p.y - p.r * 0.4 * k, 0, p.x, p.y, p.r * k * 1.05); gr.addColorStop(0, `color-mix(in srgb, ${p.c}, white 38%)`); gr.addColorStop(0.55, p.c); gr.addColorStop(1, `color-mix(in srgb, ${p.c}, black 42%)`); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r * k, 0, 7); g.fill(); if (p.z > 0) { g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 0.6; g.stroke() } } g.globalAlpha = 1
    }
    const loop = () => { if (vis) { t += 0.008; draw() } raf = requestAnimationFrame(loop) }; draw(); const io = new IntersectionObserver((e) => (vis = e[0]!.isIntersecting)); io.observe(c); const ro = new ResizeObserver(draw); ro.observe(c); if (!still) loop(); return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect() }
  }, [dna])
  return <canvas ref={ref} className={className} role="img" aria-label="Representación de tu ADN de estilo" />
}
