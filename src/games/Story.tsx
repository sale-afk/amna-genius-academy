import { useEffect, useState } from 'react'
import type { Story } from '../content/types'
import { sfx, speak } from '../lib/audio'
import { SceneBg } from '../ui/Art'
import { Ear, type GP } from './shared'

export function StoryGame({ q, api }: GP<Story>) {
  const [at, setAt] = useState(q.start), [path, setPath] = useState([q.start]), n = q.nodes[at], en = api.lang === 'en'
  useEffect(() => { if (at !== q.start) speak(n.t, api.lang) }, [at]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="mx-auto grid max-w-[980px] items-center gap-4 lg:grid-cols-[1.1fr_1fr]">
      <div key={at} className="relative aspect-[16/10] w-full animate-rise overflow-hidden rounded-[28px] border-[6px] border-white shadow-lg" style={{ containerType: 'inline-size' }}>
        <SceneBg bg={n.bg} />
        {n.e.map((e, i) => <span key={i} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${22 + i * 28}%`, top: `${i === 1 ? 52 : 62}%`, fontSize: '19cqw', lineHeight: 1 }}><span className="block animate-bob" style={{ animationDelay: `${i * 0.5}s` }}>{e}</span></span>)}
      </div>
      <div className="space-y-3">
        <div className="panel flex gap-2 p-4 text-[1.3rem]"><p className="flex-1">{n.t}</p><Ear s={n.t} lang={api.lang} /></div>
        {n.c?.map(([label, to], i) => (
          <div key={to + label} className="flex items-center gap-2">
            <button type="button" data-story={i} className="b3 w-full !justify-start !text-left !text-[1.15rem]" onClick={() => { sfx('tap'); setPath([...path, to]); setAt(to) }}><span className="display grid h-10 w-10 flex-none place-items-center rounded-full bg-[#efe5ff]">{'ABC'[i]}</span>{label}</button><Ear s={label} lang={api.lang} />
          </div>
        ))}
        {n.end && !api.done && <><p className="rounded-2xl bg-[#fff3cf] p-3 text-lg">💛 {n.end}</p><div className="flex flex-wrap gap-3"><button type="button" data-story-end className="b3 leaf" onClick={() => api.win()}>{en ? 'I know the story!' : 'Saya faham cerita ini!'} →</button><button type="button" className="b3" onClick={() => { setAt(q.start); setPath([q.start]); speak(q.nodes[q.start].t, api.lang) }}>🔄 {en ? 'Try another path' : 'Cuba jalan lain'}</button></div></>}
        {path.length > 1 && !n.end && <button type="button" className="min-h-11 px-2 font-bold underline" onClick={() => { const p = path.slice(0, -1); setPath(p); setAt(p[p.length - 1]) }}>← {en ? 'Go back' : 'Undur'}</button>}
      </div>
    </div>
  )
}
