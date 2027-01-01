import { useEffect, useRef, useState } from 'react'
import { ACTIVITY, TOPIC } from '../content'
import { CHIPS, reply, type Reply } from '../lib/siti'
import { canListen, listen, speak, stopSpeak } from '../lib/audio'
import { startActivity, type Run } from '../lib/game'
import { t, useProfile, useStore } from '../lib/store'
import { Siti } from '../ui/Art'
import { Page } from './Lists'
import type { Go } from '../App'

export function Chat({ go, play }: { go: Go; play: (r: Run) => void }) {
  const p = useProfile()!, { settings } = useStore(), [log, setLog] = useState<{ me?: string; r?: Reply }[]>([{ r: { parts: [{ text: `Hai ${p.name}! Nak belajar apa dengan Cik Siti?` }], chips: CHIPS } }]), [text, setText] = useState(''), [on, setOn] = useState(false), [note, setNote] = useState('')
  const end = useRef<HTMLDivElement>(null), stop = useRef<(() => void) | null>(null), chips = [...log].reverse().find((l) => l.r?.chips)?.r?.chips ?? CHIPS
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [log])
  useEffect(() => () => { stop.current?.(); stopSpeak() }, [])
  const say = (r: Reply) => r.parts.forEach((x, i) => speak(x.text, x.lang ?? 'ms', 0.86, i > 0))
  const send = (m: string) => { const s = m.trim().slice(0, 160); if (!s) return; const r = reply(s, p, Date.now()); setLog((l) => [...l, { me: s }, { r }].slice(-40)); setText(''); say(r) }
  if (!settings.siti) return <Page title="Cik Siti" back={() => go({ s: 'home' })}><div className="panel p-6 text-center"><Siti size={120} /><p className="display text-2xl">Cik Siti sedang berehat.</p><p>Ibu atau ayah boleh membukanya dalam Tetapan.</p></div></Page>
  return (
    <Page title="Cik Siti" back={() => go({ s: 'home' })} icon={<Siti size={64} />}>
      <div className="space-y-3 pb-44" aria-live="polite">{log.map((l, i) => l.me ? <p key={i} className="ml-auto w-fit max-w-[80%] rounded-[24px] rounded-br-md bg-graped px-4 py-2 text-xl text-white">{l.me}</p> : (
        <div key={i} className="flex items-end gap-2"><Siti size={50} /><div className="panel max-w-[84%] animate-pop space-y-1 rounded-bl-md px-4 py-3 text-xl" data-reply>{l.r!.parts.map((x, k) => <p key={k} className={x.lang === 'en' ? 'font-bold text-skyd' : ''}>{x.text}</p>)}<div className="flex flex-wrap gap-2 pt-1"><button type="button" className="grid h-11 w-11 place-items-center rounded-full bg-[#eef6ff]" aria-label="Dengar semula" onClick={() => say(l.r!)}>🔊</button>{l.r!.topic && <button type="button" className="b3 leaf !min-h-11 !text-base" onClick={() => play(startActivity(p, ACTIVITY[`${l.r!.topic}-misi`]))}>▶ {TOPIC[l.r!.topic].name}</button>}</div></div></div>))}<div ref={end} /></div>
      <div className="fixed inset-x-0 bottom-0 z-20 bg-white/95 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 shadow-[0_-12px_30px_-14px_rgba(67,48,107,.45)]"><div className="mx-auto max-w-[1000px] space-y-3 px-4">
        <div className="scrollx flex gap-2 pb-2">{chips.map((c) => <button key={c} type="button" data-chip className="b3 sky !min-h-[46px] !px-4 !text-base" onClick={() => send(c)}>{c}</button>)}</div>
        {note && <p role="status">{note}</p>}
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text) }}>
          {settings.mic && canListen() && <button type="button" aria-label={t('Bercakap', 'Speak')} disabled={on} className={`b3 pink round flex-none ${on ? 'animate-glow' : ''}`} onClick={() => { setOn(true); setNote('Cik Siti mendengar…'); stop.current = listen('ms', (h, e) => { setOn(false); setNote(e ? 'Cik Siti tak dengar. Cuba taip atau pilih soalan.' : ''); if (h[0]) send(h[0]) }) }}>🎤</button>}
          <label className="flex-1"><span className="sr-only">Tanya Cik Siti</span><input id="tanya" value={text} onChange={(e) => setText(e.target.value)} maxLength={160} autoComplete="off" placeholder={t('Taip soalan di sini', 'Type here')} className="h-14 w-full rounded-full border-4 border-grape/50 bg-white px-5 text-xl" /></label>
          <button type="submit" className="b3 leaf round flex-none" aria-label={t('Hantar', 'Send')}>➤</button>
        </form></div></div>
    </Page>
  )
}
