import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Game } from './content/types'
import { ACTIVITY } from './content'
import { startActivity, startMission, type Run } from './lib/game'
import { dayKey } from './lib/time'
import { speak, stopSpeak } from './lib/audio'
import { active, addProfile, boot, ensureDaily, saveProfile, setSettings, t, useProfile, useStore } from './lib/store'
import { Amna, Scenery, Siti } from './ui/Art'
import { Home } from './screens/Home'
import { DailyScreen, GameScreen, ModuleScreen, WorldMap, Worlds } from './screens/Lists'
import { Player } from './screens/Player'
import { Awards, Room } from './screens/Room'
import { Chat } from './screens/Chat'
import { Parent, PinGate } from './screens/Parent'

export type View = { s: 'home' } | { s: 'module'; id: string } | { s: 'game'; id: Game } | { s: 'worlds' } | { s: 'world'; id: string } | { s: 'daily' } | { s: 'room' } | { s: 'awards' } | { s: 'siti' } | { s: 'parent' }
export type Go = (v: View) => void

class Guard extends Component<{ children: ReactNode; onReset: () => void }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch(e: unknown) { console.error(e) }
  render() { return this.state.bad ? <div className="grid min-h-dvh place-items-center p-6 text-center"><div className="panel space-y-4 p-8"><Siti size={120} /><p className="display text-2xl">Alamak, ada yang tersilap.</p><p>Kemajuan sudah disimpan.</p><button type="button" className="b3 leaf" onClick={() => { this.setState({ bad: false }); this.props.onReset() }}>Kembali ke rumah</button></div></div> : this.props.children }
}

/** Kira masa aktif, ingatkan rehat, dan kuatkuasakan had harian. */
function useClock(paused: boolean) {
  const { settings } = useStore(), p = useProfile(), [rest, setRest] = useState(false), streak = useRef(0), touched = useRef(Date.now())
  useEffect(() => { const f = () => { touched.current = Date.now() }; for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, f, true); return () => { for (const e of ['pointerdown', 'keydown']) window.removeEventListener(e, f, true) } }, [])
  useEffect(() => {
    if (paused || rest) return
    const id = setInterval(() => {
      const idle = Date.now() - touched.current
      if (document.hidden || idle > 120000) { if (idle > 300000) streak.current = 0; return }
      const a = active(); if (!a) return
      const k = dayKey(); saveProfile({ ...a, usage: { ...a.usage, [k]: (a.usage[k] ?? 0) + 10 } }); ensureDaily()
      streak.current += 10; if (streak.current >= settings.breakMin * 60) setRest(true)
    }, 10000)
    return () => clearInterval(id)
  }, [paused, rest, settings.breakMin])
  const k = dayKey(), over = !!p && settings.limitMin > 0 && (p.usage[k] ?? 0) >= (settings.limitMin + (p.extraMin[k] ?? 0)) * 60
  return { rest, over, endRest: () => { streak.current = 0; touched.current = Date.now(); setRest(false) } }
}
function Rest({ done }: { done: () => void }) {
  const [s, setS] = useState(60), act = ['🤸 Regangkan tangan ke langit!', '👀 Pandang jauh keluar tingkap.', '💧 Minum seteguk air.', '🦩 Berdiri dengan satu kaki!'][Math.floor((60 - s) / 15) % 4]
  useEffect(() => { speak('Masa untuk berehat! Jom regangkan badan.'); const id = setInterval(() => setS((x) => Math.max(0, x - 1)), 1000); return () => clearInterval(id) }, [])
  return <div className="fixed inset-0 z-50 grid place-items-center bg-[#e4dcff]/95 p-4" role="dialog" aria-label="Masa rehat" data-rest><div className="panel max-w-[520px] space-y-4 p-7 text-center"><div className="flex justify-center"><Siti size={130} /></div><h2 className="text-4xl">{t('Masa untuk berehat!', 'Time for a break!')}</h2><p className="text-2xl">{act}</p><p className="display text-5xl tabular-nums">{s}</p><button type="button" className={`b3 ${s ? '' : 'leaf'}`} onClick={done}>{s ? t('Sambung sekarang', 'Continue now') : t('Saya dah segar!', 'I feel fresh!')}</button></div></div>
}
function Limit() {
  const p = useProfile()!, [pin, setPin] = useState(false)
  return <div className="fixed inset-0 z-50 grid place-items-center overflow-auto bg-[#e4dcff] p-4" role="dialog" aria-label="Had masa" data-limit>{pin ? <PinGate onCancel={() => setPin(false)} onOk={() => { const k = dayKey(); saveProfile({ ...p, extraMin: { ...p.extraMin, [k]: (p.extraMin[k] ?? 0) + 15 } }) }} /> : <div className="panel max-w-[520px] space-y-4 p-7 text-center"><p className="text-7xl">🌙</p><h2 className="text-3xl">Cukup untuk hari ini, {p.name}!</h2><p className="text-xl">Hebatnya belajar hari ini. Kemajuan sudah disimpan. Jumpa esok!</p><button type="button" className="b3" onClick={() => setPin(true)}>🔒 Ibu bapa: tambah 15 minit</button></div>}</div>
}
function Welcome() {
  const [name, setName] = useState('Amna'), [tudung, setTudung] = useState(true)
  return (
    <form className="grid min-h-dvh place-items-center p-4" onSubmit={(e) => { e.preventDefault(); addProfile(name, tudung) }}>
      <div className="panel w-full max-w-[560px] space-y-4 p-6 text-center"><h1 className="text-[clamp(2rem,6vw,3rem)] text-graped">Amna Genius Academy</h1><div className="flex justify-center"><Amna size={180} tudung={tudung} wave /></div>
        <label className="block text-xl">Siapa nama awak?<input id="nama" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} className="mt-2 h-16 w-full rounded-3xl border-4 border-grape/60 px-4 text-center text-3xl font-bold" /></label>
        <div className="flex justify-center gap-3"><button type="button" aria-pressed={tudung} className={`b3 ${tudung ? 'sun' : ''}`} onClick={() => setTudung(true)}>Bertudung</button><button type="button" aria-pressed={!tudung} className={`b3 ${tudung ? '' : 'sun'}`} onClick={() => setTudung(false)}>Berambut</button></div>
        <button data-start className="b3 leaf w-full !text-2xl" disabled={!name.trim()}>Mula bermain! →</button><p className="text-base text-soft">Semua kemajuan disimpan pada peranti ini sahaja.</p></div>
    </form>
  )
}
const NAV: [View['s'], string, string, string][] = [['home', '🏠', 'Rumah', 'Home'], ['worlds', '🗺️', 'Dunia', 'Worlds'], ['daily', '🏆', 'Harian', 'Daily'], ['room', '🧸', 'Bilik', 'My room'], ['awards', '🏅', 'Hadiah', 'Awards']]

export function App() {
  const st = useStore(), p = useProfile(), [v, setV] = useState<View>({ s: 'home' }), [run, setRun] = useState<Run | null>(null), [k, setK] = useState(0)
  useEffect(() => { void boot() }, [])
  useEffect(() => { if (st.ready && p) ensureDaily() }, [st.ready, p?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { window.scrollTo(0, 0) }, [v, run, p?.id])
  useEffect(() => { if (import.meta.env.DEV) Object.assign(window, { __aga: { play: (id: string) => { setRun(startActivity(active()!, ACTIVITY[id])); setK((x) => x + 1) }, mission: (w: string, i: number) => { setRun(startMission(active()!, w, i)); setK((x) => x + 1) }, get: active, set: saveProfile, settings: setSettings } }) }, [])
  const clock = useClock(!p || v.s === 'parent'), go: Go = (x) => { stopSpeak(); setV(x) }, play = (r: Run) => { setRun(r); setK(k + 1) }
  if (!st.ready) return <><Scenery /><div className="grid min-h-dvh place-items-center"><div className="animate-bob"><Siti size={140} /></div></div></>
  const again = run && (run.kind === 'activity' ? () => play(startActivity(active()!, ACTIVITY[run.ref])) : run.kind === 'mission' ? () => { const [w, i] = run.ref.split(':'); play(startMission(active()!, w, +i)) } : undefined)
  return (
    <div className={st.settings.motion ? '' : 'calm'}><Scenery />
      <Guard onReset={() => { setRun(null); go({ s: 'home' }) }}>
        {!p ? (v.s === 'parent' ? <Parent onExit={() => go({ s: 'home' })} /> : <Welcome />)
          : run ? <Player key={k} run={run} onExit={() => setRun(null)} onAgain={again ?? undefined} />
          : v.s === 'home' ? <Home go={go} play={play} /> : v.s === 'module' ? <ModuleScreen id={v.id} go={go} play={play} /> : v.s === 'game' ? <GameScreen id={v.id} go={go} play={play} /> : v.s === 'worlds' ? <Worlds go={go} /> : v.s === 'world' ? <WorldMap id={v.id} go={go} play={play} />
          : v.s === 'daily' ? <DailyScreen go={go} play={play} /> : v.s === 'room' ? <Room go={go} /> : v.s === 'awards' ? <Awards go={go} /> : v.s === 'siti' ? <Chat go={go} play={play} /> : <Parent onExit={() => go({ s: 'home' })} />}
        {p && !run && !['parent', 'siti'].includes(v.s) && <nav className="fixed inset-x-0 bottom-0 z-20 pb-[max(10px,env(safe-area-inset-bottom))]" aria-label="Menu"><div className="panel mx-auto flex w-[min(96vw,560px)] justify-between p-1.5">{NAV.map(([s, e, a, b]) => <button key={s} type="button" data-nav={s} aria-current={v.s === s ? 'page' : undefined} className={`flex min-h-[60px] flex-1 flex-col items-center justify-center rounded-[22px] font-bold ${v.s === s ? 'bg-sun' : ''}`} onClick={() => go({ s } as View)}><span className="text-[1.7rem] leading-none">{e}</span><span className="text-[.9rem]">{t(a, b)}</span></button>)}</div></nav>}
        {p && v.s !== 'parent' && (clock.over ? <Limit /> : clock.rest ? <Rest done={clock.endRest} /> : null)}
      </Guard>
    </div>
  )
}
