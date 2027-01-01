import { useEffect, useRef, type CSSProperties } from 'react'
import type { Lang } from '../content/types'
import type { Outcome } from '../lib/adaptive'
import { speak } from '../lib/audio'

/** Kawalan bersama: percubaan 1 galakan, percubaan 2 petunjuk, percubaan 3 langkah penyelesaian. */
export interface Api {
  lang: Lang; level: number; name: string
  misses: number; hint: boolean; guided: boolean; done: boolean
  /** last: tiada lagi pilihan salah, jadi terus tunjukkan langkah penyelesaian. */
  miss: (msg?: string, last?: boolean) => void
  win: (o?: Partial<Outcome>, msg?: string) => void
}
export interface GP<T> { q: T; api: Api }

/** Seret dengan jari ATAU tekan objek kemudian tekan destinasi. Destinasi ialah elemen dengan data-drop. */
export function useDrag(onDrop: (item: string, drop: string) => void, onTap: (item: string) => void) {
  const st = useRef<{ id: string; x: number; y: number; el: HTMLElement; moved: boolean } | null>(null)
  const over = useRef<Element | null>(null)
  const clear = () => { over.current?.removeAttribute('data-over'); over.current = null }
  useEffect(() => clear, [])
  return (id: string, disabled = false) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => { if (disabled || e.button > 0) return; e.currentTarget.setPointerCapture(e.pointerId); st.current = { id, x: e.clientX, y: e.clientY, el: e.currentTarget, moved: false } },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const s = st.current; if (!s) return
      const dx = e.clientX - s.x, dy = e.clientY - s.y
      if (!s.moved && Math.hypot(dx, dy) < 9) return
      s.moved = true; s.el.style.transform = `translate(${dx}px,${dy}px) scale(1.08) rotate(-2deg)`; s.el.style.zIndex = '40'; s.el.style.pointerEvents = 'none'
      const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]') ?? null
      if (t !== over.current) { clear(); over.current = t; t?.setAttribute('data-over', '1') }
    },
    onPointerUp: () => {
      const s = st.current; st.current = null; if (!s) return
      s.el.style.transform = ''; s.el.style.zIndex = ''; s.el.style.pointerEvents = ''
      const t = over.current; clear()
      if (s.moved) { if (t) onDrop(s.id, t.getAttribute('data-drop')!) } else onTap(s.id)
    },
    onPointerCancel: () => { const s = st.current; st.current = null; clear(); if (s) { s.el.style.transform = ''; s.el.style.zIndex = ''; s.el.style.pointerEvents = '' } },
    onKeyDown: (e: React.KeyboardEvent) => { if (!disabled && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onTap(id) } },
  })
}
export const hasText = (s: string) => /[a-z]{2,}/i.test(s)
/** Pisahkan emoji di hadapan daripada teks supaya gambar boleh dipaparkan lebih besar. */
export function split(s: string): [string, string] { const m = s.match(/^((?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|[\u200d\ufe0f\u20e3]|[\u{1F1E6}-\u{1F1FF}])+)\s*(.*)$/u); return m ? [m[1], m[2]] : ['', s] }
export function Label({ s, big = 40, style }: { s: string; big?: number; style?: CSSProperties }) { const [e, t] = split(s); return <span className="flex flex-col items-center justify-center gap-0.5" style={style}>{e && <span style={{ fontSize: big, lineHeight: 1.1 }}>{e}</span>}{t && <span>{t}</span>}</span> }
export const Ear = ({ s, lang }: { s: string; lang: Lang }) => <button type="button" aria-label={lang === 'en' ? 'Listen' : 'Dengar'} className="grid h-11 w-11 flex-none place-items-center rounded-full bg-[#eef6ff] text-xl active:scale-90" onClick={(e) => { e.stopPropagation(); speak(s, lang) }}>🔈</button>
