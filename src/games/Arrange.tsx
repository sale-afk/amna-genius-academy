import { useMemo, useState } from 'react'
import type { Arrange } from '../content/types'
import { makeRng, scramble } from '../lib/rng'
import { sfx, speak } from '../lib/audio'
import { Label, split, useDrag, type GP } from './shared'

export function ArrangeGame({ q, api }: GP<Arrange>) {
  const pool = useMemo(() => scramble(makeRng(q.id), [...q.tiles, ...(q.decoy ?? [])]), [q])
  const [at, setAt] = useState<(number | null)[]>(() => q.tiles.map(() => null))
  const [shake, setShake] = useState(0)
  const row = q.fixed ?? q.tiles.map(() => '')
  const word = q.mode === 'word', small = word && q.tiles.length > 7
  const place = (i: number, slot: number) => {
    if (api.done) return
    const next = at.map((x) => (x === i ? null : x)); next[slot] = i; sfx('tap'); setAt(next)
    if (next.some((x) => x == null)) return
    const good = next.map((x, k) => pool[x!] === q.tiles[k])
    if (good.every(Boolean)) { speak(q.say ?? (word ? q.tiles.join('').toLowerCase() : q.tiles.map((t) => split(t)[1] || t).join(q.mode === 'list' ? ', ' : ' ')), api.lang); api.win() }
    else { setShake((s) => s + 1); api.miss(); setTimeout(() => setAt(next.map((x, k) => (good[k] ? x : null))), 450) }
  }
  const tap = (id: string) => { const i = +id; if (at.includes(i)) { sfx('tap'); setAt(at.map((x) => (x === i ? null : x))) } else { const s = at.indexOf(null); if (s >= 0) place(i, s) } }
  const drag = useDrag((id, d) => place(+id, +d), tap)
  const cls = `b3 drag select-none ${word ? (small ? '!min-h-[58px] !px-4 !text-3xl' : '!min-h-[68px] !min-w-[64px] !px-4 !text-[2.1rem]') : '!px-4 !text-[1.35rem]'}`
  const tile = (i: number, inSlot = false) => <div key={`t${i}`} role="button" tabIndex={0} data-tile={pool[i]} data-i={i} className={cls} style={{ fontFamily: 'var(--font-sans)', ...(api.done ? { '--c': '#c9f5dd', '--d': '#5cc191' } : inSlot ? { '--c': '#efe5ff', '--d': '#c3a8f0' } : {}) } as React.CSSProperties} {...drag(String(i), api.done)}><Label s={pool[i]} /></div>
  const firstOpen = at.indexOf(null)
  let k = -1
  return (
    <div className="space-y-7">
      <div key={shake} className={`flex flex-wrap items-end justify-center gap-2.5 ${shake ? 'animate-shake' : ''}`}>
        {row.map((f, c) => {
          if (f) return <div key={c} className="grid min-h-[60px] min-w-[52px] place-items-center rounded-2xl bg-white/80 px-3 text-3xl font-bold">{f}</div>
          k++; const s = k, t = at[s], ghost = api.guided || (api.hint && s === firstOpen)
          return <div key={c} data-drop={s} className={`grid place-items-center rounded-[22px] border-4 border-dashed border-grape/60 bg-white/50 p-1 data-over:bg-sun/60 ${word ? 'min-h-[80px] min-w-[72px]' : 'min-h-[76px] min-w-[104px]'}`}>{t != null ? tile(t, true) : ghost ? <span className="px-3 text-center text-2xl font-bold text-graped/45"><Label s={q.tiles[s]} big={30} /></span> : q.mode === 'list' && !q.fixed ? <span className="display text-2xl text-grape/50">{s + 1}</span> : null}</div>
        })}
      </div>
      <div className="flex min-h-[76px] flex-wrap justify-center gap-3">{pool.map((_, i) => (at.includes(i) ? null : tile(i)))}</div>
    </div>
  )
}
