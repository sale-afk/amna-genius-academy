import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Lang, Round } from '../content/types'
import { GAME, TOPIC, moduleOf } from '../content'
import { LEVELS, wantsGuide, type Outcome } from '../lib/adaptive'
import { answer, finish, type Finish, type Run } from '../lib/game'
import { phrase } from '../lib/siti'
import { sfx, speak, stopSpeak } from '../lib/audio'
import { active, saveLogs, saveProfile, t, useProfile } from '../lib/store'
import { Confetti, Siti } from '../ui/Art'
import { Visual } from '../ui/Visual'
import type { Api } from '../games/shared'
import { ClueGame, QuizGame, WordsGame } from '../games/Quiz'
import { ArrangeGame } from '../games/Arrange'
import { SortGame } from '../games/Sort'
import { DiffGame, SpotGame } from '../games/Detective'
import { VoiceGame } from '../games/Voice'
import { MemoryGame } from '../games/Memory'
import { StoryGame } from '../games/Story'
import { ExperimentGame } from '../games/Experiment'
import { AssembleGame, BridgeGame, TowerGame } from '../games/Build'
import { DrawGame, TaskGame } from '../games/Draw'

/** Guna nama profil dalam soalan dan cerita. Soalan ejaan nama dibiarkan seperti asal. */
function personal(q: Round, name: string): Round {
  if (name === 'Amna' || q.topic === 'bm.tatabahasa' || q.kind === 'words') return q
  return JSON.parse(JSON.stringify(q).replace(/\bAmna\b/g, name.replace(/["\\]/g, ''))) as Round
}
function Game({ q, api }: { q: Round; api: Api }) {
  switch (q.kind) {
    case 'mcq': return <QuizGame q={q} api={api} />
    case 'arrange': return <ArrangeGame q={q} api={api} />
    case 'sort': return <SortGame q={q} api={api} />
    case 'voice': return <VoiceGame q={q} api={api} />
    case 'words': return <WordsGame q={q} api={api} />
    case 'clue': return <ClueGame q={q} api={api} />
    case 'spot': return <SpotGame q={q} api={api} />
    case 'diff': return <DiffGame q={q} api={api} />
    case 'memory': return <MemoryGame q={q} api={api} />
    case 'story': return <StoryGame q={q} api={api} />
    case 'experiment': return <ExperimentGame q={q} api={api} />
    case 'build': return q.sim === 'bridge' ? <BridgeGame q={q} api={api} /> : q.sim === 'tower' ? <TowerGame q={q} api={api} /> : <AssembleGame q={q} api={api} />
    case 'draw': return <DrawGame q={q} api={api} />
    case 'task': return <TaskGame q={q} api={api} />
  }
}

export function Player({ run: first, onExit, onAgain }: { run: Run; onExit: () => void; onAgain?: () => void }) {
  const [run, setRun] = useState(first), [end, setEnd] = useState<Finish | null>(null), [total, setTotal] = useState(() => first.results.reduce((a, r) => a + r.stars, 0))
  const fin = useRef(false)
  const complete = (r: Run) => {
    if (fin.current) return
    fin.current = true
    const f = finish(active()!, r, Date.now()); saveProfile(f.profile); saveLogs(f.profile, r, f.bonus); setEnd(f); setTotal((x) => x + f.bonus); stopSpeak(); sfx('win')
  }
  const onAnswer = useCallback((o: Outcome, secs: number) => {
    const s = answer(active()!, run, o, secs, Date.now())
    saveProfile(s.profile); saveLogs(s.profile, s.run); setTotal((x) => x + s.stars)
    return s
  }, [run])
  if (end) return <Done f={end} run={run} total={total} onExit={onExit} onAgain={onAgain} />
  const q = run.rounds[run.idx]
  return <RoundView key={run.idx + q.id} q={q} run={run} total={total} onExit={() => { stopSpeak(); onExit() }} onAnswer={onAnswer} onNext={(r) => { if (r.idx >= r.rounds.length) complete(r); setRun(r) }} />
}

function RoundView({ q: raw, run, total, onAnswer, onNext, onExit }: { q: Round; run: Run; total: number; onAnswer: (o: Outcome, s: number) => { run: Run; stars: number }; onNext: (r: Run) => void; onExit: () => void }) {
  const p = useProfile()!, q = useMemo(() => personal(raw, p.name), [raw, p.name])
  const guide = wantsGuide(p.skills[q.topic]), lang: Lang = q.lang ?? 'ms', en = lang === 'en'
  const [misses, setMisses] = useState(0), [hint, setHint] = useState(false), [msg, setMsg] = useState(''), [won, setWon] = useState<{ stars: number; next: Run; praise: string; extra?: string } | null>(null)
  const began = useRef(Date.now()), lock = useRef(false), missRef = useRef(0)
  const said = q.say ?? q.q
  useEffect(() => { const id = setTimeout(() => speak(said, lang), 250); return () => clearTimeout(id) }, [said, lang])
  useEffect(() => { if (import.meta.env.DEV) (window as unknown as { __q?: Round }).__q = q }, [q])
  const guided = misses >= 3
  const api: Api = {
    lang, level: q.l, name: p.name, misses, hint, guided, done: !!won,
    miss: (m, last) => {
      if (lock.current) return
      const n = missRef.current = last ? Math.max(3, missRef.current + 1) : missRef.current + 1; setMisses(n); sfx('soft')
      if (n >= 2) setHint(true)
      const text = m ?? phrase('miss', p.name, lang); setMsg(text)
      if (!m) speak(n === 2 && q.h ? `${text} ${q.h}` : n >= 3 && q.w ? q.w : text, lang)
    },
    win: (o, extra) => {
      if (lock.current) return
      lock.current = true
      const out: Outcome = { mistakes: missRef.current, hints: hint ? 1 : 0, guided: missRef.current >= 3, ...o }
      const r = onAnswer(out, Math.min(600, (Date.now() - began.current) / 1000))
      const praise = phrase(out.guided ? 'guided' : q.kind === 'build' ? 'build' : out.mistakes || out.hints ? 'hinted' : 'first', p.name, lang)
      sfx('good'); setWon({ stars: r.stars, next: r.run, praise, extra }); setTimeout(() => speak(praise, lang, 0.95, q.kind === 'arrange' || q.kind === 'sort'), 250)
    },
  }
  const scored = run.rounds.length, visual = q.kind === 'build' || q.kind === 'draw' || q.kind === 'story' || q.kind === 'experiment'
  return (
    <div className="flex min-h-dvh flex-col" data-kind={q.kind} data-round={run.idx}>
      <header className="flex items-center gap-3 px-4 pt-[max(12px,env(safe-area-inset-top))]">
        <button type="button" data-exit className="b3 round" aria-label={t('Keluar. Permainan disimpan.', 'Exit. Your game is saved.')} onClick={onExit}>✕</button>
        <div className="flex h-5 flex-1 gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={scored} aria-valuenow={run.idx} aria-label={t('Kemajuan', 'Progress')}>{run.rounds.map((r, i) => <i key={i} className={`h-full flex-1 rounded-full transition-colors ${i < run.idx || (i === run.idx && won) ? 'bg-leaf' : i === run.idx ? 'bg-sun' : 'bg-white/80'} ${r.extra ? 'ring-2 ring-grape' : ''}`} />)}</div>
        <div className="b3 pointer-events-none !min-h-[48px] !px-4 tabular-nums" data-total={total}>⭐ {total}</div>
      </header>
      <main className={`mx-auto flex w-full max-w-[1080px] flex-1 flex-col justify-center gap-5 px-4 py-4 ${won ? 'pb-56' : 'pb-28'}`}>
        {q.extra && <p className="mx-auto rounded-full bg-[#efe5ff] px-4 py-1 font-bold">🔁 {en ? 'Practice question' : 'Soalan pengukuhan'}</p>}
        <div className="mx-auto flex max-w-[860px] items-center gap-3">
          <button type="button" className="b3 sky round flex-none" aria-label={en ? 'Listen to the question' : 'Dengar soalan'} onClick={() => speak(said, lang)}>🔊</button>
          <h1 className="text-[clamp(1.45rem,3.4vw,2.2rem)]" style={{ fontFamily: 'var(--font-sans)', fontWeight: 700, lineHeight: 1.25 }}>{q.q}</h1>
        </div>
        {!visual && (q.v || (q.e && q.kind !== 'task')) && <div className="flex flex-col items-center">{q.v ? <Visual v={q.v} /> : <span className="animate-bob leading-none" style={{ fontSize: 'clamp(72px,15vh,130px)' }}>{q.e}</span>}</div>}
        {(hint || guide) && !won && q.h && <p className="mx-auto max-w-[700px] animate-rise rounded-2xl bg-[#fff3cf] px-5 py-2 text-xl" data-hint>💡 {q.h}</p>}
        {guided && !won && q.w && <p className="mx-auto max-w-[700px] animate-rise rounded-2xl border-4 border-grape bg-white px-5 py-3 text-xl" data-steps><b>{en ? 'Here is how: ' : 'Begini caranya: '}</b>{q.w}</p>}
        <div className="w-full"><Game q={q} api={api} /></div>
      </main>
      {!won ? (
        <footer className="pointer-events-none fixed inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 pb-[max(14px,env(safe-area-inset-bottom))]">
          <div className="flex items-end gap-2"><span className={msg ? '' : 'hidden sm:block'}><Siti size={72} talking={!!msg} /></span>{msg && <p key={misses} role="status" className="panel mb-3 max-w-[56vw] animate-pop px-4 py-2 text-lg font-bold">{msg}</p>}</div>
          {q.h && !hint && !guide && !['memory', 'draw', 'task', 'story'].includes(q.kind) && <button type="button" data-hint-btn className="b3 sun pointer-events-auto" onClick={() => { setHint(true); sfx('pop'); speak(q.h!, lang) }}>💡 {en ? 'Clue' : 'Petunjuk'}</button>}
        </footer>
      ) : (
        <footer className="fixed inset-x-0 bottom-0 z-30 animate-rise rounded-t-[32px] bg-white px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-4 shadow-[0_-16px_40px_-16px_rgba(67,48,107,.5)]">
          <div className="mx-auto flex max-w-[980px] flex-wrap items-center gap-4">
            <Siti size={88} talking />
            <div className="min-w-[200px] flex-1" role="status"><p className="display text-2xl">{won.praise}</p>{(won.extra || q.w) && <p className="text-lg">{won.extra ?? q.w}{won.extra && q.w && q.kind === 'build' ? ' ' + q.w : ''}</p>}</div>
            <div className="display flex text-4xl" aria-label={`${won.stars} bintang`} data-won={won.stars}>{won.stars ? Array.from({ length: won.stars }, (_, i) => <span key={i} className="animate-pop" style={{ animationDelay: `${i * 0.14}s` }}>⭐</span>) : <span className="text-base">{t('Ulangan', 'Replay')}</span>}</div>
            <button type="button" data-next-round autoFocus className="b3 leaf !min-h-[68px] !px-8 !text-2xl" onClick={() => { stopSpeak(); onNext(won.next) }}>{en ? 'Next' : 'Seterusnya'} →</button>
          </div>
        </footer>
      )}
    </div>
  )
}

function Done({ f, run, total, onExit, onAgain }: { f: Finish; run: Run; total: number; onExit: () => void; onAgain?: () => void }) {
  const p = useProfile()!, sc = run.results.filter((r) => r.scored), ok = sc.filter((r) => r.o.mistakes === 0 && !r.o.guided).length
  const line = f.trophy ? `Tahniah ${p.name}! Satu dunia sudah selesai!` : f.gem ? `Hebat ${p.name}! Cabaran harian selesai!` : total ? `Bagus! ${p.name} dapat ${total} bintang!` : `Syabas ${p.name}! Ulang kaji membuat kita lebih mahir.`
  useEffect(() => { const id = setTimeout(() => speak(line), 700); return () => clearTimeout(id) }, [line])
  return (
    <div className="grid min-h-dvh place-items-center p-4" data-done>
      <Confetti />
      <div className="panel w-full max-w-[600px] animate-pop space-y-4 p-6 text-center">
        <div className="-mt-20 flex justify-center"><Siti size={140} talking /></div>
        <h1 className="text-4xl">{line}</h1>
        <p className="display text-6xl">⭐ {total}</p>
        {f.bonus > 0 && <p className="display text-xl">🎮 {t('Bonus misi', 'Mission bonus')} +{f.bonus}</p>}
        {f.gem && <p className="display text-2xl">💎 +1 {t('berlian', 'diamond')}</p>}
        {f.trophy && <p className="display text-2xl">🏆 +1 {t('trofi', 'trophy')}</p>}
        {f.levelUps.map((u) => <p key={u.topic} className="display rounded-2xl bg-[#efe5ff] p-3 text-xl">🚀 {TOPIC[u.topic].name}: {t('Tahap', 'Level')} {u.level} {LEVELS[u.level - 1]}!</p>)}
        {sc.length > 0 && <p className="text-lg text-soft">{ok} {t('daripada', 'of')} {sc.length} {t('betul pada cubaan pertama', 'right on the first try')} · {GAME[run.game].name} · {moduleOf(run.results[0].topic).name}</p>}
        <div className="flex flex-wrap justify-center gap-3">{onAgain && <button type="button" className="b3" onClick={onAgain}>🔄 {t('Main lagi', 'Play again')}</button>}<button type="button" data-finish className="b3 leaf !text-2xl" onClick={onExit}>{t('Teruskan', 'Continue')} →</button></div>
      </div>
    </div>
  )
}
