import { useEffect, type ReactNode } from 'react'
import { ACTIVITY, GAMES, MODULES, SHOP, TOPIC } from '../content'
import { LEVELS, overallLevel } from '../lib/adaptive'
import { moduleMastery, startActivity, suggestions, totalMastery, BADGES, type Run } from '../lib/game'
import { greeting } from '../lib/time'
import { speak } from '../lib/audio'
import { t, useProfile, useStore } from '../lib/store'
import { Amna, ModuleIcon, Siti } from '../ui/Art'
import type { Go } from '../App'

const Stat = ({ e, n, label }: { e: string; n: ReactNode; label: string }) => <div className="flex min-w-0 flex-col items-center rounded-2xl bg-white/85 px-1 py-1.5"><span className="display whitespace-nowrap text-xl tabular-nums sm:text-2xl">{e} {n}</span><span className="text-sm">{label}</span></div>
export const Bar = ({ v, c = '#3fae7a' }: { v: number; c?: string }) => <div className="h-3.5 overflow-hidden rounded-full bg-black/10" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full transition-[width]" style={{ width: `${v}%`, background: c }} /></div>

export function Home({ go, play }: { go: Go; play: (r: Run) => void }) {
  const p = useProfile()!, { settings } = useStore(), g = greeting(new Date().getHours()), lv = overallLevel(p.skills), pct = totalMastery(p)
  const ms = `Assalamualaikum ${p.name}! ${g.ms}. Cik Siti dah bersedia. Jom belajar sambil bermain!`, line = settings.ui === 'en' ? `Assalamualaikum ${p.name}! ${g.en}. Cik Siti is ready. Let's learn and play!` : ms
  useEffect(() => { const k = 'aga-hi'; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1') } catch { /* */ } speak(line, settings.ui) }, [line, settings.ui])
  const d = p.daily, left = d ? d.segs.length - d.done.length : 0, tip = suggestions(p, Date.now(), 1)[0], pet = SHOP.find((s) => s.id === p.pet)?.e
  const tipRun = () => { const a = ACTIVITY[`${tip.topic}-misi`]; play(startActivity(p, a)) }
  return (
    <div className="mx-auto max-w-[1180px] space-y-6 px-4 pb-32 pt-[max(14px,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-[clamp(1.35rem,3.6vw,2.1rem)] text-graped">Amna Genius Academy</h1>
        <button type="button" data-parent className="b3 !min-h-[48px] !px-4 !text-base" onClick={() => go({ s: 'parent' })}>🔒 {t('Ibu Bapa', 'Parents')}</button>
      </header>
      <section className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="relative overflow-hidden rounded-[34px] border-[6px] border-white p-4 shadow-xl" style={{ background: 'linear-gradient(#a9dcff,#e6dcff 62%,#ffbcd6 62%)' }}>
          <div className="flex flex-col-reverse items-center gap-1 sm:flex-row sm:items-end sm:gap-4">
            <button type="button" aria-label={`Avatar ${p.name}`} className="relative -mb-2 flex-none animate-bob" onClick={() => go({ s: 'room' })}><Amna outfit={p.outfit} hat={p.hat} tudung={p.tudung} size={170} wave />{pet && <span className="absolute -right-3 bottom-3 text-5xl">{pet}</span>}</button>
            <div className="w-full flex-1 space-y-3 self-start">
              <div className="panel relative flex items-center gap-2 p-3"><Siti size={66} /><p className="text-[1.12rem] leading-snug"><b className="display text-xl">Assalamualaikum {p.name}!</b><br />{g.e} {settings.ui === 'en' ? `${g.en}. Cik Siti is ready. Let's learn and play!` : `${g.ms}. Cik Siti dah bersedia. Jom belajar sambil bermain!`}</p></div>
              <button type="button" className="b3 sky !min-h-[48px] !text-base" onClick={() => speak(line, settings.ui)}>🔊 {t('Dengar', 'Listen')}</button>
            </div>
          </div>
          <div className="relative mt-3 grid grid-cols-4 gap-2"><Stat e="🎓" n={lv} label={LEVELS[lv - 1]} /><Stat e="⭐" n={p.stars} label={t('Bintang', 'Stars')} /><Stat e="🏆" n={p.trophies.length} label={t('Trofi', 'Trophies')} /><Stat e="💎" n={p.gems} label={t('Berlian', 'Diamonds')} /></div>
          <div className="relative mt-3 rounded-2xl bg-white/85 px-4 py-2"><p className="flex justify-between font-bold"><span>{t('Kemajuan belajar', 'Learning progress')}</span><span>{pct}%</span></p><Bar v={pct} /></div>
        </div>
        <div className="grid content-stretch gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <button type="button" data-daily className="b3 sun w-full !justify-start gap-4 !rounded-[28px] !p-4 !text-left" onClick={() => go({ s: 'daily' })}><span className="animate-bob text-6xl">{left ? '🏆' : '🎁'}</span><span className="flex-1"><span className="block text-2xl">{t('Misi Harian', 'Daily Mission')}</span><span className="font-sans text-lg font-normal" style={{ fontFamily: 'var(--font-sans)' }}>{left ? `${left} ${t('cabaran lagi untuk 💎', 'more to win 💎')}` : d?.gift ? t('Siap! Jumpa esok.', 'All done! See you tomorrow.') : t('Buka hadiah Amna!', 'Open your gift!')}</span></span></button>
          {p.resume
            ? <button type="button" data-resume className="b3 w-full !justify-start gap-4 !rounded-[28px] !p-4 !text-left" onClick={() => play(p.resume!)}><span className="text-6xl">▶️</span><span><span className="block text-2xl">{t('Sambung main', 'Continue')}</span><span className="text-lg font-normal" style={{ fontFamily: 'var(--font-sans)' }}>{p.resume.title} · {p.resume.idx + 1}/{p.resume.rounds.length}</span></span></button>
            : <button type="button" data-tip className="b3 w-full !justify-start gap-4 !rounded-[28px] !p-4 !text-left" onClick={tipRun}><span className="text-6xl">{TOPIC[tip.topic].icon}</span><span><span className="block text-2xl">{t('Jom mula!', "Let's start!")}</span><span className="text-lg font-normal" style={{ fontFamily: 'var(--font-sans)' }}>{TOPIC[tip.topic].name} · {tip.why}</span></span></button>}
          <div className="flex gap-4 sm:col-span-2 lg:col-span-1"><button type="button" data-siti className="b3 flex-1 !justify-start !rounded-[28px]" onClick={() => go({ s: 'siti' })}><Siti size={58} />{t('Tanya Cik Siti', 'Ask Cik Siti')}</button><button type="button" className="b3 flex-1 !rounded-[28px]" onClick={() => go({ s: 'awards' })}><span className="text-4xl">🏅</span>{BADGES.filter((b) => b.got(p)).length}/{BADGES.length} {t('Lencana', 'Badges')}</button></div>
        </div>
      </section>
      <section><h2 className="mb-3 text-3xl">{t('Pilih pelajaran', 'Choose a subject')}</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{MODULES.map((m) => { const v = moduleMastery(p, m.id); return (
          <div key={m.id} className="tilt"><button type="button" data-module={m.id} onClick={() => go({ s: 'module', id: m.id })} className="flex h-full w-full flex-col items-center gap-1 rounded-[30px] border-[5px] border-white/80 p-3 pb-4" style={{ background: `linear-gradient(160deg, color-mix(in srgb, ${m.color} 55%, white), ${m.color})`, boxShadow: `0 9px 0 color-mix(in srgb, ${m.color} 72%, #43306b), 0 20px 24px -14px rgba(67,48,107,.5)` }}>
            <span className="lift animate-bob" style={{ animationDelay: `${m.no * -0.4}s` }}><ModuleIcon id={m.icon} size={88} /></span><span className="display lift flex min-h-[2.3em] items-center text-[1.3rem]">{settings.ui === 'en' ? m.nameEn : m.name}</span><span className="w-full rounded-full bg-white/50 p-1"><Bar v={v} c="#43306b" /></span>
          </button></div>) })}</div>
      </section>
      <section><h2 className="mb-3 text-3xl">{t('10 jenis permainan', '10 kinds of games')}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{GAMES.map((x) => <button key={x.id} type="button" data-game={x.id} className="b3 flex-col !rounded-[26px] !p-3" style={{ '--c': `color-mix(in srgb, ${x.color} 45%, white)`, '--d': x.color } as React.CSSProperties} onClick={() => go(x.id === 'daily' ? { s: 'daily' } : x.id === 'mission' ? { s: 'worlds' } : { s: 'game', id: x.id })}><span className="text-5xl">{x.icon}</span>{settings.ui === 'en' ? x.en : x.name}</button>)}</div>
      </section>
    </div>
  )
}
