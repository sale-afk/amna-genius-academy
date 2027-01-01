import { useMemo, useRef, useState } from 'react'
import type { Memory } from '../content/types'
import { makeRng, shuffle } from '../lib/rng'
import { sfx, speak } from '../lib/audio'
import { Label, hasText, split, type GP } from './shared'

export function MemoryGame({ q, api }: GP<Memory>) {
  const cards = useMemo(() => shuffle(makeRng(q.id + q.pairs.length), q.pairs.flatMap((p, i) => [{ p: i, s: p[0], side: 0 }, { p: i, s: p[1], side: 1 }])), [q])
  const [open, setOpen] = useState<number[]>([]), [won, setWon] = useState<number[]>([]), miss = useRef(0), busy = useRef(false)
  const tap = (i: number) => {
    if (busy.current || api.done || open.includes(i) || won.includes(cards[i].p)) return
    sfx('flip'); const c = cards[i], [, text] = split(c.s)
    if (hasText(text) || text.length) speak(c.s, api.lang === 'en' && q.topic.startsWith('en') && !(q.id.startsWith('memBmEn') && c.side === 0) ? 'en' : 'ms')
    if (!open.length) return setOpen([i])
    setOpen([open[0], i])
    if (cards[open[0]].p === c.p) {
      const w = [...won, c.p]; busy.current = true
      setTimeout(() => { sfx('pop'); setWon(w); setOpen([]); busy.current = false; if (w.length === q.pairs.length) api.win({ mistakes: miss.current > q.pairs.length * 1.5 ? 1 : 0 }) }, 450)
    } else { miss.current++; busy.current = true; setTimeout(() => { setOpen([]); busy.current = false }, 1150) }
  }
  const n = cards.length, cols = n <= 4 ? 'grid-cols-2 max-w-[440px]' : n <= 8 ? 'grid-cols-4 max-w-[640px]' : n <= 12 ? 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 max-w-[860px]' : 'grid-cols-4 lg:grid-cols-8 max-w-[1020px]'
  return (
    <div className={`mx-auto grid w-full gap-2.5 sm:gap-3 ${cols}`}>
      {cards.map((c, i) => {
        const up = open.includes(i) || won.includes(c.p), plain = !split(c.s)[1]
        return (
          <button key={i} type="button" data-card={c.p} aria-label={up ? c.s : `Kad ${i + 1}`} onClick={() => tap(i)} className={`flip aspect-[3/4] w-full ${up ? 'open' : ''} ${won.includes(c.p) ? 'opacity-75' : ''}`}>
            <div>
              <span className="face border-4 border-white text-4xl shadow-md" style={{ background: 'repeating-linear-gradient(45deg,#b794f6 0 14px,#a77bf3 14px 28px)' }}>⭐</span>
              <span className={`face front border-4 p-1 text-center font-bold shadow-md ${won.includes(c.p) ? 'border-leaf bg-[#e2fbee]' : 'border-sun bg-white'}`} style={{ fontSize: n > 8 ? 'clamp(13px,2.3vw,19px)' : 'clamp(15px,3.4vw,24px)', lineHeight: 1.15 }}><Label s={c.s} big={plain ? ([...c.s].length > 4 ? 20 : n > 8 ? 34 : 48) : n > 8 ? 30 : 42} style={plain ? { wordBreak: 'break-all' } : { overflowWrap: 'anywhere' }} /></span>
            </div>
          </button>
        )
      })}
    </div>
  )
}
