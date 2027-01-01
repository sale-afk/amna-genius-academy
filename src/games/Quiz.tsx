import { useMemo, useState } from 'react'
import type { Clue, Mcq, Words } from '../content/types'
import { makeRng, shuffle } from '../lib/rng'
import { sfx, speak } from '../lib/audio'
import { Ear, Label, hasText, split, type Api, type GP } from './shared'

export function Choices({ a, x, seed, api, sound = true }: { a: string; x: string[]; seed: string; api: Api; sound?: boolean }) {
  const opts = useMemo(() => shuffle(makeRng(seed + 'x'), [a, ...x]), [a, x, seed])
  const [bad, setBad] = useState<string[]>([])
  // Petunjuk visual: selepas cubaan kedua, satu pilihan salah lagi dimalapkan.
  const faded = api.hint && opts.length - bad.length > 2 ? opts.filter((o) => o !== a && !bad.includes(o)).slice(0, 1) : []
  const long = opts.some((o) => split(o)[1].length > 16), pics = opts.every((o) => !split(o)[1])
  return (
    <div className={`mx-auto grid w-full gap-4 ${long ? 'max-w-[760px] grid-cols-1' : opts.length === 3 ? 'max-w-[820px] grid-cols-1 sm:grid-cols-3' : 'max-w-[820px] grid-cols-2'} ${!long && opts.length === 3 && opts.every((o) => o.length < 9) ? '!grid-cols-3' : ''}`}>
      {opts.map((o) => {
        const isBad = bad.includes(o), right = o === a && (api.done || api.guided)
        return (
          <div key={o} className={`relative ${isBad ? 'animate-shake' : ''}`}>
            <button type="button" data-choice={o} disabled={api.done || isBad || faded.includes(o)} className={`b3 min-h-[76px] w-full !px-3 ${long ? '!text-[1.3rem]' : '!text-[1.6rem]'} ${sound && hasText(o) ? (long ? '!pl-16' : '!pb-3') : ''}`}
              style={{ fontFamily: 'var(--font-sans)', ...(right ? { '--c': '#c9f5dd', '--d': '#5cc191' } : isBad ? { '--c': '#f3eef9' } : {}), ...(api.guided && !api.done && right ? { animation: 'glow 1.1s infinite' } : {}) } as React.CSSProperties}
              onClick={() => { if (o === a) api.win(); else { setBad([...bad, o]); api.miss(undefined, bad.length + 2 >= opts.length) } }}>
              <Label s={o} big={pics ? 62 : 44} style={long ? { flexDirection: 'row', gap: 12 } : undefined} />{right && <span aria-hidden="true">✅</span>}
            </button>
            {sound && hasText(split(o)[1]) && <span className={`absolute ${long ? 'left-2 top-1/2 -translate-y-1/2' : 'left-1 top-1'}`}><Ear s={o} lang={api.lang} /></span>}
          </div>
        )
      })}
    </div>
  )
}
export const QuizGame = ({ q, api }: GP<Mcq>) => <Choices a={q.a} x={q.x} seed={q.id} api={api} sound={q.topic !== 'bm.baca' || api.misses > 0} />

export function ClueGame({ q, api }: GP<Clue>) {
  const [n, setN] = useState(1)
  return (
    <div className="space-y-5">
      <ol className="mx-auto max-w-[640px] space-y-2">{q.clues.slice(0, n).map((c) => <li key={c} className="panel flex animate-rise items-center gap-3 px-4 py-2 text-xl"><span className="text-3xl">🔎</span><span className="flex-1">{c}</span><Ear s={c} lang={api.lang} /></li>)}</ol>
      {n < q.clues.length && <div className="text-center"><button type="button" data-next-clue className="b3 sun" onClick={() => { sfx('pop'); speak(q.clues[n], api.lang); setN(n + 1) }}>👣 Petunjuk seterusnya</button></div>}
      <Choices a={q.a} x={q.x} seed={q.id} api={api} />
    </div>
  )
}
export function WordsGame({ q, api }: GP<Words>) {
  const [bad, setBad] = useState<number[]>([])
  return (
    <div className="flex flex-wrap justify-center gap-3">
      {q.tokens.map((t, i) => {
        const hit = i === q.wrong
        return <button key={i} type="button" data-token={i} disabled={api.done || bad.includes(i)} className={`b3 !text-[1.7rem] ${bad.includes(i) ? 'animate-shake' : ''}`} style={{ fontFamily: 'var(--font-sans)', ...(hit && api.done ? { '--c': '#c9f5dd', '--d': '#5cc191' } : hit && api.guided ? { animation: 'glow 1.1s infinite' } : {}) } as React.CSSProperties}
          onClick={() => { if (hit) api.win(); else { setBad([...bad, i]); api.miss() } }}>{hit && api.done ? <span><s className="opacity-50">{t}</s> {q.fix}</span> : t}</button>
      })}
    </div>
  )
}
