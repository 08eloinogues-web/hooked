import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { suggestType } from '../../shared/engine/silhouette'
import { canModel, ENGINE, reconstruct, type Alpha } from '../../shared/engine3d/volume'
import { CAT, slotOf } from '../../shared/taxonomy'
import type { Garment, GarmentModel, Product } from '../../shared/types'
import { api, blobUrl } from '../lib/api'
import { alphaOf, cutout, toBlob, toCanvas, trim } from '../lib/image'
import { download } from '../lib/download'
import { del, fail, put, toast, useData } from '../lib/store'
import { useGarmentSrc } from './garments'
import { Icon } from './icons'
import { Button, Chip } from './kit'
import type { Angle, ModelSource } from './viewer3d'

const Viewer3D = lazy(() => import('./viewer3d').then((m) => ({ default: m.Viewer3D })))
type Item = Garment | Product
/** Prenda sola y sin fondo. Si la foto ya viene recortada no se vuelve a tocar. */
async function clean(src: string | Blob): Promise<HTMLCanvasElement> {
  const c = await toCanvas(src instanceof Blob ? src : await (await fetch(src)).blob()); const a = alphaOf(c); let clear = 0; for (const v of a.a) if (v < 40) clear++; return clear > a.a.length * 0.03 ? trim(c) : cutout(c)
}
/** ¿El contorno es el de una prenda sola? Evita reconstruir una foto con una persona o con varias cosas. */
const plausible = (a: Alpha, g: Item) => { const s = suggestType(a.a, a.w, a.h); return !!s && s.options.some((o) => slotOf(o) === slotOf(g.category) || (slotOf(o) !== 'bottom' && slotOf(o) !== 'shoes' && ['top', 'mid', 'outer', 'onepiece'].includes(slotOf(g.category)) && slotOf(o) !== 'accessory')) }
const VIEW = { espalda: 'backImageId', lado: 'sideImageId' } as const
const ANGLES: [Angle, string][] = [['frente', 'Frente'], ['lado', 'Lado'], ['espalda', 'Espalda']]

/** Reconstrucción 3D estimada de una prenda, siempre con la cuenta de lo que se ha visto y lo que no. */
export function Model3D({ g, dark, tall }: { g: Item; dark?: boolean; tall?: boolean }) {
  const d = useData(), mine = 'origin' in g; const m = mine ? (d.garmentModels.find((x) => x.id === g.id) ?? null) : null; const { src, loading } = useGarmentSrc(g); const shots = !mine ? (g.images ?? []) : []
  const [model, setModel] = useState<ModelSource | null>(null), [state, setState] = useState<'pensando' | 'listo' | 'duda' | 'error'>('pensando'), [err, setErr] = useState(''), [force, setForce] = useState(false), [cert, setCert] = useState(false), [angle, setAngle] = useState<{ to: Angle; n: number }>({ to: 'frente', n: 0 }), [pick, setPick] = useState<number | null>(null), [up, setUp] = useState<'espalda' | 'lado' | null>(null), [depth, setDepth] = useState(m?.depth ?? 1), [len, setLen] = useState(m?.lengthCm ? String(m.lengthCm) : '')
  const file = useRef<HTMLInputElement>(null), want = useRef<'espalda' | 'lado'>('espalda'); const parts = useRef<{ key: string; front: HTMLCanvasElement; back: HTMLCanvasElement | null; side: HTMLCanvasElement | null } | null>(null)
  const ok = canModel(g.category), lengthCm = m?.lengthCm ?? null, backId = m?.backImageId ?? null, sideId = m?.sideImageId ?? null
  const base = (): Omit<GarmentModel, 'createdAt'> => ({ id: g.id, engine: ENGINE, backImageId: backId, sideImageId: sideId, lengthCm, depth })
  useEffect(() => {
    if (!ok || !src) return; let live = true; const key = [src, backId, sideId, pick].join('|')
    void (async () => {
      try {
        if (parts.current?.key !== key) { setState('pensando'); const at = (i: string | null) => (i ? blobUrl(`/images/${i}`).then(clean).catch(() => null) : null); const [front, back, side] = await Promise.all([clean(src), pick !== null ? blobUrl(`/products/${g.id}/image?n=${pick}`).then(clean).catch(() => null) : at(backId), at(sideId)]); if (!live) return; parts.current = { key, front, back, side } }
        const p = parts.current!, a = alphaOf(p.front); if (!force && !plausible(a, g)) return setState('duda'); await new Promise((r) => setTimeout(r, 20)); if (!live) return
        setModel({ mesh: reconstruct({ front: a, back: p.back && alphaOf(p.back), side: p.side && alphaOf(p.side) }, { category: g.category, lengthCm, depth }), front: p.front, back: p.back, fabric: g.fabric, name: g.name }); setState('listo')
      } catch (e) { if (live) { setErr((e as Error).message === 'sin contorno' ? 'No distinguimos la prenda del fondo. Prueba con una foto sobre una superficie lisa.' : (e as Error).message); setState('error') } }
    })(); return () => { live = false }
  }, [src, backId, sideId, pick, g.id, g.category, g.fabric, lengthCm, depth, force, ok]) // eslint-disable-line
  const root = useRef<HTMLDivElement>(null); useEffect(() => { if (!tall) root.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [tall])
  const turn = (to: Angle) => setAngle((a) => ({ to, n: a.n + 1 }))
  const add = async (f: File | undefined) => { if (!f) return; const v = want.current; setUp(v); try { const c = await clean(f); if (!force && v === 'espalda' && !plausible(alphaOf(c), g)) throw new Error('En esa foto no reconocemos la prenda sola. Prueba con ella extendida y sin nadie.'); const img = await api.send<{ id: string }>('POST', '/images?kind=prenda', await toBlob(c, 'image/webp', 0.9)); await put('garmentModels', { ...base(), [VIEW[v]]: img.id }); turn(v); toast(v === 'espalda' ? 'Espalda añadida' : 'Lado añadido: el fondo sale ahora de tu foto') } catch (e) { fail((e as Error).message === 'sin contorno' ? new Error('No distinguimos la prenda del fondo.') : e) } setUp(null) }
  const r = model?.mesh.report, soft = dark ? 'text-white/60' : 'text-mute', line = dark ? 'border-white/12' : 'border-line', chip = (on: boolean) => (dark ? (on ? '!border-lime !bg-lime !text-ink' : '!border-white/20') : '')
  if (!ok) return <p className={`py-10 ${soft}`}>Todavía no sabemos reconstruir {CAT[g.category].plural.toLowerCase()} en 3D.</p>
  if (!loading && !src) return <div className="py-10"><p className="font-serif text-[28px]">Hace falta una foto.</p><p className={`mt-2 max-w-[44ch] ${soft}`}>El volumen sale del contorno real de la prenda. Añade su foto en el armario y vuelve.</p></div>
  return <div ref={root}>
    <div className={`relative overflow-hidden ${tall ? 'h-[62dvh] rounded-[26px] lg:h-[calc(100dvh-300px)] lg:min-h-[460px]' : '-mx-6 h-[52dvh] min-h-[340px]'}`} style={{ background: 'radial-gradient(90% 75% at 50% 42%, #ECE6DB, #CFC7B9)' }}>
      {model && <Suspense fallback={null}><Viewer3D source={model} certainty={cert} angle={angle} className="h-full text-ink" /></Suspense>}
      {state === 'pensando' && <p role="status" className="absolute inset-0 grid place-items-center text-[15px] text-ink/70">Calculando el volumen…</p>}
      {(state === 'duda' || state === 'error') && <div className="absolute inset-0 grid place-content-center justify-items-center gap-4 bg-[#DCD3C8] p-8 text-center text-ink"><p className="max-w-[36ch]">{state === 'duda' ? 'No vemos la prenda sola en esta foto. Si sale una persona o hay varias cosas, el volumen no será fiable.' : err}</p>{state === 'duda' && <Button sm kind="line" onClick={() => setForce(true)}>Intentarlo igualmente</Button>}</div>}
      {state === 'listo' && <><span className="absolute top-4 left-4 rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-ink">Volumen estimado</span><div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-center gap-1.5">{ANGLES.map(([a, l]) => <button key={a} onClick={() => turn(a)} className="min-h-10 rounded-full bg-white/80 px-3 sm:px-4 text-[13px] font-semibold text-ink backdrop-blur hover:bg-white">{l}</button>)}<button aria-pressed={cert} onClick={() => setCert(!cert)} className={`min-h-10 rounded-full px-3 text-[13px] font-semibold ${cert ? 'bg-ink text-paper' : 'bg-white/80 text-ink hover:bg-white'}`}>Qué es real</button></div></>}
    </div>
    {r && state === 'listo' && <>
      <div className="mt-5"><div className="flex h-2 overflow-hidden rounded-full" aria-hidden><i style={{ width: `${r.seen}%`, background: '#8B9A4B' }} /><i style={{ width: `${r.grazing}%`, background: '#D19A4E' }} /><i style={{ width: `${r.unknown}%`, background: dark ? '#5c5b58' : '#bdb8ae' }} /></div>
        <ul className={`mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13.5px] ${soft}`}><li>{r.seen} % se ve en tus fotos</li><li>{r.grazing} % de canto</li>{r.unknown > 0 && <li>{r.unknown} % sin foto</li>}</ul>
        <p className="mt-3 max-w-[56ch] text-[14.5px]">{!r.views.includes('espalda') ? 'La espalda va en color liso porque nadie nos la ha enseñado: no inventamos costuras, bolsillos ni estampados. ' : 'Frente y espalda salen de fotos reales. '}{r.views.includes('lado') ? 'El fondo está ajustado con la foto de lado.' : 'El grosor es un cálculo a partir del contorno.'}</p></div>
      {mine ? <div className="mt-6"><input ref={file} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Foto de otro ángulo" onChange={(e) => { void add(e.target.files?.[0]); e.target.value = '' }} /><div className="flex flex-wrap gap-2.5">{(['espalda', 'lado'] as const).map((v) => { const id = v === 'espalda' ? backId : sideId; return <span key={v} className="inline-flex"><Button sm kind={r.next === v ? (dark ? 'lime' : 'solid') : dark ? 'ghost' : 'line'} icon="camara" busy={up === v} onClick={() => { want.current = v; file.current?.click() }}>{id ? `Cambiar foto de ${v}` : `Añadir foto de ${v}`}</Button>{id && <button aria-label={`Quitar foto de ${v}`} className="grid size-11 place-items-center opacity-60 hover:opacity-100" onClick={() => put('garmentModels', { ...base(), [VIEW[v]]: null }).catch(fail)}><Icon n="x" s={14} /></button>}</span> })}</div>{r.next && <p className={`mt-3 text-[13.5px] ${soft}`}>{r.next === 'espalda' ? 'Con la espalda, el modelo queda completo por los dos lados.' : 'De perfil, colgada en una percha, nos dice el grosor verdadero.'}</p>}</div>
        : shots.length > 1 && <div className="mt-6"><p className="text-[14px]">¿Alguna de estas fotos enseña la espalda?</p><div className="mt-3 flex flex-wrap gap-2">{shots.slice(1, 8).map((_, i) => <Chip key={i} on={pick === i + 1} className={chip(pick === i + 1)} onClick={() => { setPick(pick === i + 1 ? null : i + 1); turn('espalda') }}>Foto {i + 2}</Chip>)}</div></div>}
      <dl className={`mt-7 grid grid-cols-2 border-t ${line}`}>{[['Largo', `${r.lengthCm} cm${r.measured ? '' : ' aprox.'}`], ['Ancho', `${r.widthCm} cm${r.measured ? '' : ' aprox.'}`], ...r.traits.map((t) => [t.label, t.value])].map(([k, v]) => <div key={k} className={`border-b py-3 pr-3 ${line}`}><dt className={`text-[12.5px] ${soft}`}>{k}</dt><dd className="mt-0.5 font-semibold first-letter:uppercase">{v}</dd></div>)}</dl>
      <p className={`mt-3 text-[13px] ${soft}`}>Medido sobre el contorno de la foto. Botones, cremalleras y logotipos se ven en la imagen, pero aún no tienen relieve propio.</p>
      {mine && <div className="mt-6 grid gap-6 sm:grid-cols-2"><label className="block text-[13.5px]"><span className={soft}>Volumen</span><input type="range" min={0.4} max={1.8} step={0.05} value={depth} className="mt-2 w-full" aria-label="Volumen" onChange={(e) => setDepth(+e.target.value)} onPointerUp={() => put('garmentModels', base()).catch(fail)} onKeyUp={() => put('garmentModels', base()).catch(fail)} /></label><label className="block text-[13.5px]"><span className={soft}>Largo real en cm</span><input className={`field ${dark ? '!border-white/25' : ''}`} inputMode="decimal" placeholder={String(r.lengthCm)} value={len} onChange={(e) => setLen(e.target.value)} onBlur={() => { const n = parseFloat(len.replace(',', '.')); const v = n >= 5 && n <= 250 ? n : null; if (len && !v) toast('Escribe el largo en centímetros'); if (v !== lengthCm) put('garmentModels', { ...base(), lengthCm: v }).catch(fail) }} /></label></div>}
      <div className="mt-6 flex flex-wrap gap-2"><Button sm kind="ghost" icon="descargar" onClick={async () => { try { const { exportGlb } = await import('./viewer3d'); await download(await exportGlb(model!), `${g.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-')}.glb`) } catch (e) { fail(e) } }}>Descargar GLB</Button>{m && <Button sm kind="ghost" onClick={() => { setDepth(1); setLen(''); del('garmentModels', g.id).then(() => toast('Volvemos a la foto de frente'), fail) }}>Empezar de cero</Button>}</div>
    </>}
  </div>
}
