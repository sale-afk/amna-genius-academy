import { useState, type ReactNode } from 'react'
import type { Activity, Game } from '../content/types'
import { ACTIVITIES, GAME, GAMES, MODULE, MODULES, TOPIC, WORLDS, moduleOf } from '../content'
import { LEVELS, mastery } from '../lib/adaptive'
import { missionOpen, openGift, openWorld, startActivity, startDaily, startMission, type Run } from '../lib/game'
import { sfx, speak } from '../lib/audio'
import { saveProfile, t, useProfile } from '../lib/store'
import { ModuleIcon, Siti } from '../ui/Art'
import { Bar } from './Home'
import type { Go } from '../App'

export function Page({ title, back, icon, children }: { title: string; back: () => void; icon?: ReactNode; children: ReactNode }) {
  return <div className="mx-auto max-w-[1120px] space-y-5 px-4 pb-32 pt-[max(14px,env(safe-area-inset-top))]"><header className="flex items-center gap-3"><button type="button" data-back className="b3 round flex-none" aria-label={t('Kembali', 'Back')} onClick={back}>←</button>{icon}<h1 className="text-[clamp(1.7rem,4.5vw,2.6rem)]">{title}</h1></header>{children}</div>
}
function Card({ a, play, showModule }: { a: Activity; play: (r: Run) => void; showModule?: boolean }) {
  const p = useProfile()!, g = GAME[a.game]
  return <button type="button" data-activity={a.id} className="b3 h-full w-full !justify-start gap-3 !rounded-[24px] !px-3 !text-left" style={{ '--c': `color-mix(in srgb, ${g.color} 26%, white)`, '--d': `color-mix(in srgb, ${g.color} 80%, #43306b)` } as React.CSSProperties} onClick={() => { sfx('pop'); play(startActivity(p, a)) }}><span className="text-4xl">{a.auto ? TOPIC[a.topic].icon : g.icon}</span><span className="flex-1"><span className="block text-[1.15rem]">{a.title}</span><span className="text-[.95rem] font-normal" style={{ fontFamily: 'var(--font-sans)' }}>{showModule ? moduleOf(a.topic).name : a.auto ? g.name : `${g.name} · ${TOPIC[a.topic].name}`}</span></span></button>
}
export function ModuleScreen({ id, go, play }: { id: string; go: Go; play: (r: Run) => void }) {
  const p = useProfile()!, m = MODULE[id]
  return (
    <Page title={m.name} back={() => go({ s: 'home' })} icon={<ModuleIcon id={m.icon} size={64} />}>
      <section><h2 className="mb-3 text-2xl">🎮 {t('Permainan', 'Games')}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{m.activities.filter((a) => !a.auto).map((a) => <Card key={a.id} a={a} play={play} />)}</div></section>
      <section><h2 className="mb-3 text-2xl">📚 {t('Topik', 'Topics')}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{m.topics.map((x) => { const s = p.skills[x.id], v = mastery(s); return <button key={x.id} type="button" data-topic={x.id} className="b3 w-full !justify-start gap-3 !rounded-[24px] !px-3 !text-left" onClick={() => play(startActivity(p, m.activities.find((a) => a.id === `${x.id}-misi`)!))}><span className="text-4xl">{x.icon}</span><span className="flex-1 space-y-1"><span className="block text-[1.15rem]">{x.name}</span><span className="block text-sm font-normal" style={{ fontFamily: 'var(--font-sans)' }}>{t('Tahap', 'Level')} {s?.level ?? 1} · {LEVELS[(s?.level ?? 1) - 1]}</span><Bar v={v} /></span></button> })}</div></section>
    </Page>
  )
}
export function GameScreen({ id, go, play }: { id: Game; go: Go; play: (r: Run) => void }) {
  const g = GAMES.find((x) => x.id === id)!
  return <Page title={g.name} back={() => go({ s: 'home' })} icon={<span className="text-5xl">{g.icon}</span>}><p className="text-xl">{g.about}.</p>{MODULES.map((m) => { const as = ACTIVITIES.filter((a) => a.game === id && a.module === m.id); return as.length ? <section key={m.id}><h2 className="mb-2 flex items-center gap-2 text-xl"><ModuleIcon id={m.icon} size={34} />{m.name}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{as.map((a) => <Card key={a.id} a={a} play={play} />)}</div></section> : null })}</Page>
}

export function Worlds({ go }: { go: Go }) {
  const p = useProfile()!, [ask, setAsk] = useState('')
  return (
    <Page title={t('Enam Dunia', 'Six Worlds')} back={() => go({ s: 'home' })} icon={<span className="text-5xl">🗺️</span>}>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{WORLDS.map((w) => {
        const open = p.worlds.includes(w.id), n = w.missions.filter((_, i) => p.missions[`${w.id}:${i}`]).length, free = openWorld({ ...p, stars: 0 }, w.id), can = openWorld(p, w.id)
        return (
          <div key={w.id} className="tilt"><div className="relative overflow-hidden rounded-[32px] border-[6px] border-white p-5 text-center shadow-xl" style={{ background: `radial-gradient(circle at 50% 30%, #fff, ${w.color} 78%)` }}>
            <p className={`lift text-8xl leading-[1.25] ${open ? 'animate-bob' : 'opacity-45 grayscale'}`}>{w.icon}</p><h2 className="mt-2 text-2xl">{w.no}. {w.name}</h2><p className="text-lg">{w.ms}</p>
            {open ? <><p className="my-2 font-bold">{p.trophies.includes(w.id) ? '🏆' : '🎯'} {n}/10 {t('misi', 'missions')}</p><button type="button" data-world={w.id} className="b3 grape w-full" onClick={() => go({ s: 'world', id: w.id })}>{t('Masuk', 'Enter')} →</button></>
              : ask === w.id ? <div className="mt-3 flex justify-center gap-2"><button type="button" data-confirm-world className="b3 leaf" onClick={() => { const r = openWorld(p, w.id); if (r) { saveProfile(r); sfx('win') } setAsk('') }}>{t('Ya, buka!', 'Yes, open!')}</button><button type="button" className="b3" onClick={() => setAsk('')}>{t('Tidak', 'No')}</button></div>
              : <><button type="button" data-open-world={w.id} className="b3 sun mt-3 w-full" disabled={!can} onClick={() => setAsk(w.id)}>🔓 {free ? t('Buka percuma!', 'Open for free!') : `${w.cost} ⭐`}</button>{!can && <p className="mt-2">{t('Atau siapkan dunia sebelum ini', 'Or finish the world before this')}</p>}</>}
          </div></div>) })}</div>
    </Page>
  )
}
export function WorldMap({ id, go, play }: { id: string; go: Go; play: (r: Run) => void }) {
  const p = useProfile()!, w = WORLDS.find((x) => x.id === id)!
  const pos = (i: number): [number, number] => [[12, 32, 52, 72, 88, 76, 56, 36, 16, 50][i], [82, 72, 82, 74, 58, 42, 46, 38, 26, 12][i]]
  return (
    <Page title={w.name} back={() => go({ s: 'worlds' })} icon={<span className="text-5xl">{w.icon}</span>}>
      <div className="relative w-full overflow-hidden rounded-[32px] border-[6px] border-white shadow-xl" style={{ background: `linear-gradient(#d9efff, ${w.color})`, height: 'max(600px, 68vh)' }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full"><path d="M0 100V60Q30 48 55 62T100 52V100Z" fill="#fff" opacity=".35" /><path d="M0 100V84Q30 72 60 86T100 80V100Z" fill="#fff" opacity=".4" /><polyline points={w.missions.map((_, i) => pos(i).join(',')).join(' ')} fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /><polyline points={w.missions.map((_, i) => pos(i).join(',')).join(' ')} fill="none" stroke="#d9467f" strokeWidth="4" strokeDasharray="4 12" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
        {w.missions.map((m, i) => { const open = missionOpen(p, id, i), s = p.missions[`${id}:${i}`] ?? 0, [x, y] = pos(i), next = open && !s; return (
          <div key={m.name} className="absolute flex w-[104px] -translate-x-1/2 -translate-y-9 flex-col items-center text-center" style={{ left: `${x}%`, top: `${y}%` }}>
            <button type="button" data-mission={i} disabled={!open} aria-label={`Misi ${i + 1}: ${m.name}`} className={`b3 round !h-[68px] !w-[68px] !text-3xl ${s ? 'leaf' : next ? 'sun animate-glow' : ''}`} onClick={() => play(startMission(p, id, i))}>{open ? (i === 9 ? '👑' : i + 1) : '🔒'}</button>
            <span className="mt-2 rounded-xl bg-white/90 px-2 text-sm font-bold leading-tight">{m.name}{s > 0 && <span className="block">{'⭐'.repeat(s)}</span>}</span>
          </div>) })}
      </div>
    </Page>
  )
}
export function DailyScreen({ go, play }: { go: Go; play: (r: Run) => void }) {
  const p = useProfile()!, d = p.daily, [gift, setGift] = useState('')
  if (!d) return null
  const all = d.done.length === d.segs.length, resumable = p.resume?.kind === 'daily' ? p.resume : null
  return (
    <Page title={t('Cabaran Harian', 'Daily Challenge')} back={() => go({ s: 'home' })} icon={<span className="text-5xl">🏆</span>}>
      <p className="text-xl">{t('Buat satu-satu. Boleh berhenti dan sambung bila-bila masa hari ini.', 'One at a time. You can stop and continue any time today.')}</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{d.segs.map((s) => { const done = d.done.includes(s.id), r = resumable?.ref === `${d.date}:${s.id}` ? resumable : null; return <button key={s.id} type="button" data-seg={s.id} disabled={done} className="b3 h-full min-h-[150px] flex-col !rounded-[28px] !p-4 disabled:!opacity-100" style={done ? ({ '--c': '#c9f5dd', '--d': '#5cc191' } as React.CSSProperties) : undefined} onClick={() => play(r ?? startDaily(p, s.id))}><span className="text-5xl">{done ? '✅' : s.icon}</span><span>{s.label}</span><span className="text-base font-normal" style={{ fontFamily: 'var(--font-sans)' }}>{done ? t('Siap!', 'Done!') : r ? `${t('Sambung', 'Continue')} ${r.idx + 1}/${r.rounds.length}` : s.n > 1 ? `${s.n} ${t('soalan', 'questions')}` : t('1 tugasan', '1 task')}</span></button> })}</div>
      <div className="panel flex flex-wrap items-center justify-center gap-5 p-5 text-center">
        <span className={`text-8xl ${all && !d.gift ? 'animate-bob' : all ? '' : 'opacity-40 grayscale'}`}>{gift || (d.gift ? '🎉' : '🎁')}</span>
        <div><p className="display text-2xl">{gift ? t('Pelekat baharu!', 'A new sticker!') : d.gift ? t('Hadiah hari ini sudah dibuka', "Today's gift is open") : all ? t('Hadiah sudah sedia!', 'Your gift is ready!') : `${d.segs.length - d.done.length} ${t('lagi untuk membuka hadiah', 'more to open the gift')}`}</p>{all && !d.gift && <button type="button" data-gift className="b3 pink mt-3" onClick={() => { const g = openGift(p); if (g) { saveProfile(g.profile); setGift(g.sticker); sfx('win'); speak('Tahniah! Pelekat baharu!') } }}>🎁 {t('Buka hadiah', 'Open gift')}</button>}{all && <button type="button" className="b3 mt-3" onClick={() => go({ s: 'awards' })}>📜 {t('Lihat sijil', 'See certificate')}</button>}</div>
        <Siti size={90} />
      </div>
    </Page>
  )
}
