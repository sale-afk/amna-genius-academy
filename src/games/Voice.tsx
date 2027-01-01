import { useEffect, useRef, useState } from 'react'
import type { Voice } from '../content/types'
import { canListen, listen, speak, stopSpeak } from '../lib/audio'
import { judge } from '../lib/match'
import { useStore } from '../lib/store'
import { Choices } from './Quiz'
import type { GP } from './shared'

export function VoiceGame({ q, api }: GP<Voice>) {
  const { settings } = useStore(), able = settings.mic && canListen()
  const [on, setOn] = useState(false), [msg, setMsg] = useState(''), [touch, setTouch] = useState(!able), [broken, setBroken] = useState(false)
  const stop = useRef<(() => void) | null>(null), en = api.lang === 'en'
  useEffect(() => () => stop.current?.(), [])
  const model = (rate = 0.6) => speak(q.a, api.lang, rate)
  const start = () => {
    stopSpeak(); setMsg(''); setOn(true)
    stop.current = listen(api.lang, (heard, err) => {
      setOn(false)
      if (err === 'denied' || err === 'failed') { setBroken(true); setTouch(true); setMsg(en ? 'The microphone is not ready. Tap your answer.' : 'Mikrofon tidak tersedia. Tekan jawapan, ya.'); return }
      if (err) { setTouch(true); setMsg(en ? 'I did not hear you. Say it louder, or tap your answer.' : 'Cik Siti tak dengar. Sebut lebih kuat, atau tekan jawapan.'); return }
      const r = judge(heard, [q.a, ...(q.alt ?? [])], q.x)
      if (r.verdict === 'betul') { api.win(); return }
      setTouch(true)
      setMsg(r.verdict === 'hampir' ? (en ? `So close! I heard “${r.heard}”. Listen, then say it again.` : `Hampir! Cik Siti dengar “${r.heard}”. Dengar, kemudian sebut lagi.`) : en ? `I heard “${heard[0]}”. Listen and try again.` : `Cik Siti dengar “${heard[0]}”. Cuba lagi.`)
      api.miss()
      if (r.verdict === 'hampir') setTimeout(() => model(), 1800)
    })
  }
  return (
    <div className="space-y-6 text-center">
      {able && !broken && (
        <div className="flex flex-wrap items-center justify-center gap-4">
          <button type="button" data-mic className={`b3 pink !h-28 !w-28 !rounded-full !text-5xl ${on ? 'animate-glow' : ''}`} aria-label={en ? 'Speak' : 'Mula bercakap'} disabled={api.done || on} onClick={start}>🎤</button>
          <div className="text-left"><p className="display text-2xl">{on ? (en ? 'I am listening…' : 'Cik Siti sedang mendengar…') : en ? 'Tap and say it!' : 'Tekan dan sebut!'}</p>{!touch && <button type="button" className="mt-2 min-h-11 text-lg font-bold underline" onClick={() => setTouch(true)}>{en ? 'I want to tap instead' : 'Saya mahu tekan jawapan'}</button>}</div>
        </div>
      )}
      {msg && <p className="animate-rise text-xl font-bold" role="status">{msg}</p>}
      {(touch || api.misses > 0 || api.done) && <>
        {!able && <p className="text-lg">🗣️ {en ? 'Say it out loud, then tap your answer.' : 'Sebut kuat-kuat, kemudian tekan jawapan.'}</p>}
        <Choices a={q.a} x={q.x} seed={q.id} api={api} />
      </>}
      {(api.misses > 0 || api.done) && <button type="button" className="b3 sky" onClick={() => model()}>🔊 {en ? 'Hear it slowly' : 'Dengar sebutan perlahan'}</button>}
    </div>
  )
}
