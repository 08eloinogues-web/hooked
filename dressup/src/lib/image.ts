import { rgbToHex, rgbToLab } from '../../shared/color'
/** Tratamiento de fotos en el dispositivo: reducción, recorte de fondo y color dominante. */
export async function toCanvas(f: Blob, max = 1400): Promise<HTMLCanvasElement> {
  let b: ImageBitmap; try { b = await createImageBitmap(f, { imageOrientation: 'from-image' }) } catch { throw new Error('No podemos leer esta imagen. Prueba con JPG, PNG o WebP.') }
  const k = Math.min(1, max / Math.max(b.width, b.height)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height); b.close(); return c
}
export const toBlob = (c: HTMLCanvasElement, type = 'image/jpeg', q = 0.88) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('No se ha podido procesar la imagen'))), type, q))
export const dataUrl = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => no(new Error('No se ha podido leer la imagen')); r.readAsDataURL(b) })

let session: Promise<import('onnxruntime-web').InferenceSession> | null = null
async function net() {
  const ort = await import('onnxruntime-web/wasm'); const base = new URL('./', document.baseURI).href; ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { wasm: base + 'wasm/ort-wasm-simd-threaded.wasm', mjs: base + 'wasm/ort-wasm-simd-threaded.mjs' }
  session ??= fetch(base + 'models/u2netp.onnx').then((r) => { if (!r.ok) throw new Error('modelo'); return r.arrayBuffer() }).then((b) => ort.InferenceSession.create(b, { executionProviders: ['wasm'] })); session.catch(() => (session = null)); return { ort, s: await session }
}
/** Separa la prenda del fondo con una red neuronal local (U²-Net). */
export async function cutout(c: HTMLCanvasElement): Promise<HTMLCanvasElement> {
  const { ort, s } = await net(); const N = 320, t = document.createElement('canvas'); t.width = t.height = N; const g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(c, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data; const x = new Float32Array(3 * N * N), M = [0.485, 0.456, 0.406], S = [0.229, 0.224, 0.225]; let mx = 1; for (let i = 0; i < d.length; i += 4) mx = Math.max(mx, d[i]!, d[i + 1]!, d[i + 2]!)
  for (let i = 0; i < N * N; i++) for (let k = 0; k < 3; k++) x[k * N * N + i] = (d[i * 4 + k]! / mx - M[k]!) / S[k]!
  const r = await s.run({ [s.inputNames[0]!]: new ort.Tensor('float32', x, [1, 3, N, N]) }); const o = r[s.outputNames[0]!]!.data as Float32Array; let lo = 9, hi = -9; for (const v of o) { if (v < lo) lo = v; if (v > hi) hi = v }
  if (hi - lo < 0.2) throw new Error('sin contorno'); const im = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { const a = (o[i]! - lo) / (hi - lo); im.data[i * 4 + 3] = Math.max(0, Math.min(255, (a - 0.25) * 510)) } g.putImageData(im, 0, 0)
  const out = document.createElement('canvas'); out.width = c.width; out.height = c.height; const q = out.getContext('2d', { willReadFrequently: true })!; q.imageSmoothingQuality = 'high'; q.drawImage(t, 0, 0, out.width, out.height); q.globalCompositeOperation = 'source-in'; q.drawImage(c, 0, 0); return trim(out)
}
export function trim(c: HTMLCanvasElement): HTMLCanvasElement {
  const g = c.getContext('2d', { willReadFrequently: true })!, d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0; for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3]! > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  if (x1 - x0 < 20 || y1 - y0 < 20) throw new Error('sin contorno'); const p = 6; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(c.width, x1 + p); y1 = Math.min(c.height, y1 + p); const o = document.createElement('canvas'); o.width = x1 - x0; o.height = y1 - y0; o.getContext('2d')!.drawImage(c, -x0, -y0); return o
}
/** Canal alfa reducido, para comparar el contorno. */
export function alphaOf(c: HTMLCanvasElement): { a: Uint8Array; w: number; h: number } { const k = Math.min(1, 220 / Math.max(c.width, c.height)), t = document.createElement('canvas'); t.width = Math.max(1, Math.round(c.width * k)); t.height = Math.max(1, Math.round(c.height * k)); const g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(c, 0, 0, t.width, t.height); const d = g.getImageData(0, 0, t.width, t.height).data; return { a: Uint8Array.from({ length: t.width * t.height }, (_, i) => d[i * 4 + 3]!), w: t.width, h: t.height } }
/** Color dominante por k-medias en espacio perceptual, ponderado hacia el centro. */
export function dominantColor(c: HTMLCanvasElement): string {
  const n = 64, t = document.createElement('canvas'); t.width = t.height = n; const g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(c, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data; const P: { rgb: number[]; lab: number[]; w: number }[] = []
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; if (d[i + 3]! < 200) continue; const w = Math.exp(-(((x - 32) / 20) ** 2 + ((y - 32) / 24) ** 2)) + 0.05; const rgb = [d[i]!, d[i + 1]!, d[i + 2]!]; P.push({ rgb, lab: rgbToLab(rgb[0]!, rgb[1]!, rgb[2]!), w }) }
  if (!P.length) return '#8C8C8A'; const K = 4; let C = Array.from({ length: K }, (_, i) => P[Math.floor(((i + 0.5) / K) * P.length)]!.lab.slice()); const A = new Array(P.length).fill(0)
  for (let it = 0; it < 12; it++) { P.forEach((p, i) => { let b = 0, m = 9; C.forEach((q, k) => { const e = (p.lab[0]! - q[0]!) ** 2 * 0.6 + (p.lab[1]! - q[1]!) ** 2 * 3 + (p.lab[2]! - q[2]!) ** 2 * 3; if (e < m) { m = e; b = k } }); A[i] = b }); C = C.map((q, k) => { let w = 0; const s = [0, 0, 0]; P.forEach((p, i) => { if (A[i] === k) { w += p.w; p.lab.forEach((v, j) => (s[j]! += v * p.w)) } }); return w ? s.map((v) => v / w) : q }) }
  const W = C.map((_, k) => P.reduce((a, p, i) => a + (A[i] === k ? p.w : 0), 0)), top = W.indexOf(Math.max(...W)); let w = 0; const s = [0, 0, 0]; P.forEach((p, i) => { if (A[i] === top) { w += p.w; p.rgb.forEach((v, j) => (s[j]! += v * p.w)) } }); return rgbToHex(s[0]! / w, s[1]! / w, s[2]! / w)
}
