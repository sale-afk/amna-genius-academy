import { useState } from 'react'
import type { Sort } from '../content/types'
import { sfx, speak } from '../lib/audio'
import { Label, split, useDrag, type GP } from './shared'

export function SortGame({ q, api }: GP<Sort>) {
  const [done, setDone] = useState<number[]>([]), [sel, setSel] = useState<number | null>(null), [bad, setBad] = useState<number | null>(null)
  const match = q.bins.length === q.items.length
  const drop = (i: number, b: number) => {
    if (api.done || done.includes(i)) return
    setSel(null)
    if (q.items[i][1] === b) { const d = [...done, i]; setDone(d); sfx('pop'); speak(q.items[i][0], api.lang); if (d.length === q.items.length) api.win() }
    else { setBad(i); setTimeout(() => setBad(null), 450); api.miss() }
  }
  const drag = useDrag((id, d) => drop(+id, +d), (id) => { sfx('tap'); speak(q.items[+id][0], api.lang); setSel(sel === +id ? null : +id) })
  const show = sel != null ? sel : q.items.findIndex((_, i) => !done.includes(i))
  const glow = (b: number) => !api.done && show >= 0 && q.items[show][1] === b && (api.guided || (api.hint && sel != null))
  return (
    <div className="space-y-6">
      <div className={`mx-auto grid max-w-[920px] gap-3 ${q.bins.length === 2 ? 'grid-cols-2' : q.bins.length === 3 ? 'grid-cols-3' : q.bins.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3 sm:grid-cols-5'}`}>
        {q.bins.map((b, k) => (
          <div key={k} role="button" tabIndex={0} data-drop={k} data-bin={k} onClick={() => sel != null && drop(sel, k)} onKeyDown={(e) => { if (e.key === 'Enter' && sel != null) drop(sel, k) }}
            className={`flex min-h-[150px] flex-col items-center gap-2 rounded-[26px] border-4 bg-white/85 p-2 text-center transition-colors data-over:border-sun data-over:bg-[#fff6dc] ${sel != null ? 'border-grape' : 'border-white'} ${glow(k) ? 'animate-glow' : ''}`}>
            <span className="display text-[1.15rem]" style={match && (!split(b)[1] || !split(b)[0]) ? { fontSize: [...b].length > 6 ? 24 : [...b].length > 3 ? 30 : 48, lineHeight: 1.15, wordBreak: 'break-all' } : undefined}><Label s={b} big={40} /></span>
            <div className="flex flex-wrap justify-center gap-1">{done.filter((i) => q.items[i][1] === k).map((i) => <span key={i} className="animate-pop rounded-xl bg-[#c9f5dd] px-2 py-1 text-base font-bold"><Label s={q.items[i][0]} big={30} /></span>)}</div>
          </div>
        ))}
      </div>
      <div className="flex min-h-[90px] flex-wrap justify-center gap-3">
        {q.items.map((it, i) => done.includes(i) ? null : (
          <div key={i} role="button" tabIndex={0} aria-pressed={sel === i} data-item={i} className={`b3 drag !min-w-[64px] !px-4 !text-[1.5rem] ${bad === i ? 'animate-shake' : ''}`} style={{ fontFamily: 'var(--font-sans)', ...(sel === i || (api.guided && show === i) ? { '--c': '#ffd166', '--d': '#dba52c' } : {}) } as React.CSSProperties} {...drag(String(i))}><Label s={it[0]} /></div>
        ))}
      </div>
    </div>
  )
}
