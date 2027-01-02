import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { enter } from '../lib/store'
import { Button, ease, Field } from '../ui/kit'
import { Mark } from '../ui/icons'
const PREVIEW = import.meta.env.MODE === 'preview'
export function AuthForm({ mode, onDone, dark }: { mode: 'login' | 'register'; onDone?: () => void; dark?: boolean }) {
  const [email, setE] = useState(''), [pw, setP] = useState(''), [busy, setB] = useState(false), [err, setErr] = useState('')
  return <form className="grid gap-5" onSubmit={async (e) => { e.preventDefault(); setB(true); setErr(''); try { await enter(mode, email, pw); onDone?.() } catch (x) { setErr((x as Error).message) } setB(false) }}>
    <Field label="Correo"><input id={`${mode}-email`} className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setE(e.target.value)} /></Field>
    <Field label="Contraseña" hint={mode === 'register' ? 'Mínimo 10 caracteres.' : undefined}><input id={`${mode}-pw`} className="field" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'register' ? 10 : 1} value={pw} onChange={(e) => setP(e.target.value)} /></Field>
    {err && <p role="alert" className={dark ? 'text-[#f0a58c]' : 'text-clay'}>{err}</p>}<Button type="submit" kind={dark ? 'lime' : 'solid'} busy={busy} className="justify-self-start">{mode === 'login' ? 'Entrar' : 'Crear cuenta'}</Button></form>
}
export function Welcome() {
  const [mode, setMode] = useState<'' | 'login' | 'register'>(''), [busy, setB] = useState(false), [err, setErr] = useState('')
  return <motion.div className="dark relative min-h-dvh overflow-hidden bg-[#131412] text-paper" exit={{ opacity: 0 }}>
    <motion.img src="./img/e/noche.webp" alt="Abrigo camel sobre jersey negro y pantalón amplio, iluminados sobre fondo oscuro" initial={{ scale: 1.08, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.8, ease }} className="absolute inset-0 h-[74%] w-full object-cover object-[50%_18%] md:left-auto md:h-full md:w-[58%]" />
    <div className="absolute inset-0 bg-gradient-to-t from-[#131412] from-25% via-[#131412]/55 via-50% to-transparent md:bg-gradient-to-r md:from-38% md:via-[#131412]/60 md:via-52%" />
    <div className="relative mx-auto flex min-h-dvh max-w-[1360px] flex-col justify-between px-6 py-7 md:px-14 md:py-12"><div className="flex items-center gap-3"><Mark /><span className="text-[16px] font-bold tracking-[0.16em]">DRESSUP</span></div>
      <motion.div className="max-w-[560px]" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease, delay: 0.35 }}><h1 className="text-[clamp(54px,9vw,112px)] leading-[0.9]">Ya tienes qué ponerte.</h1><p className="mt-5 max-w-[40ch] text-[17px] text-white/75">Tu armario, un estilista que lo conoce y las prendas que de verdad le faltan.</p>
        <div className="mt-8"><AnimatePresence mode="wait" initial={false}>{mode ? <motion.div key={mode} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-[380px]"><AuthForm mode={mode} dark /><div className="mt-5 flex gap-6 text-[14px]"><button className="link min-h-11" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Crear una cuenta' : 'Ya tengo cuenta'}</button><button className="link min-h-11" onClick={() => setMode('')}>Volver</button></div></motion.div> : <motion.div key="a" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><div className="flex flex-wrap gap-3"><Button kind="lime" busy={busy} onClick={async () => { setB(true); setErr(''); try { await enter('guest') } catch (e) { setErr((e as Error).message); setB(false) } }}>Empezar ahora</Button>{!PREVIEW && <Button kind="light" onClick={() => setMode('register')}>Crear cuenta</Button>}</div>{PREVIEW ? <p className="mt-5 text-[14px] text-white/60">Vista previa. Lo que añadas se guarda solo en este navegador.</p> : <button className="link mt-5 min-h-11 text-[14px]" onClick={() => setMode('login')}>Ya tengo cuenta</button>}{err && <p role="alert" className="mt-3 text-[#f0a58c]">{err}</p>}</motion.div>}</AnimatePresence></div></motion.div></div></motion.div>
}
