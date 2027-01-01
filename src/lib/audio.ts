import type { Lang } from '../content/types'

/** Tukar teks kepada bentuk yang sesuai dibaca oleh suara. */
export function speakable(text: string, lang: Lang): string {
  const ms = lang === 'ms'
  return text
    .replace(/RM(\d+)(\.\d+)?/g, (_, a, b) => (ms ? `${a}${b ?? ''} ringgit` : `${a}${b ?? ''} ringgit`))
    .replace(/(\d+):00\b/g, (_, h) => (ms ? `pukul ${h}` : `${h} o'clock`))
    .replace(/(\d+):(\d\d)\b/g, (_, h, m) => (ms ? `pukul ${h} ${+m} minit` : `${h} ${m}`))
    .replace(/\s*=\s*\?/g, ms ? ' sama dengan berapa?' : ' equals what?')
    .replace(/\s*=\s*/g, ms ? ' sama dengan ' : ' equals ')
    .replace(/\s\+\s/g, ms ? ' tambah ' : ' and ')
    .replace(/\s?−\s?/g, ms ? ' tolak ' : ' minus ')
    .replace(/\s?×\s?/g, ms ? ' darab ' : ' times ')
    .replace(/\s?÷\s?/g, ms ? ' bahagi ' : ' divided by ')
    .replace(/(\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u200d\ufe0f\u20e3➕→]|[“”])/gu, ' ')
    .replace(/…/g, ', ').replace(/\s+/g, ' ').trim()
}

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
let enabled = true
export const setVoiceOn = (b: boolean) => { enabled = b; if (!b) stopSpeak() }
export function voiceFor(lang: Lang): SpeechSynthesisVoice | undefined {
  const v = synth?.getVoices() ?? [], want = lang === 'ms' ? ['ms', 'id'] : ['en-GB', 'en-US', 'en']
  for (const w of want) { const f = v.filter((x) => x.lang.replace('_', '-').toLowerCase().startsWith(w.toLowerCase())); if (f.length) return f.find((x) => x.localService) ?? f[0] }
}
synth?.getVoices()
export const canSpeak = () => !!synth
export function stopSpeak() { synth?.cancel() }
export function speak(text: string, lang: Lang = 'ms', rate = 0.88, queue = false): void {
  if (!synth || !enabled) return
  const t = speakable(text, lang)
  if (!t) return
  if (!queue) synth.cancel()
  const u = new SpeechSynthesisUtterance(t), v = voiceFor(lang)
  u.lang = lang === 'ms' ? 'ms-MY' : 'en-GB'
  if (v) { u.voice = v; u.lang = v.lang }
  u.rate = rate; u.pitch = 1.15
  synth.speak(u)
}

// ---------- Kesan bunyi (dijana, tiada fail audio) ----------
let ctx: AudioContext | null = null
let sfxOn = true
export const setSfxOn = (b: boolean) => { sfxOn = b }
function tone(f: number, at: number, d: number, type: OscillatorType = 'sine', g = 0.13) {
  if (!ctx) return
  const o = ctx.createOscillator(), a = ctx.createGain(), t = ctx.currentTime + at
  o.type = type; o.frequency.value = f
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.015); a.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + d + 0.02)
}
export function sfx(name: 'tap' | 'good' | 'soft' | 'win' | 'pop' | 'flip') {
  if (!sfxOn) return
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    if (name === 'tap') tone(520, 0, 0.08, 'triangle', 0.07)
    if (name === 'pop') { tone(420, 0, 0.07); tone(760, 0.05, 0.1) }
    if (name === 'flip') tone(340, 0, 0.07, 'triangle', 0.08)
    if (name === 'soft') { tone(330, 0, 0.16, 'sine', 0.09); tone(294, 0.12, 0.2, 'sine', 0.08) }
    if (name === 'good') [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle'))
    if (name === 'win') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle'))
  } catch { /* audio tidak tersedia */ }
}

// ---------- Pengecaman suara ----------
/* eslint-disable @typescript-eslint/no-explicit-any */
const SR: any = typeof window !== 'undefined' ? (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition : undefined
export const canListen = () => !!SR
export type ListenError = 'denied' | 'silent' | 'failed'
/** Mendengar sekali. Aplikasi hanya menerima teks; tiada rakaman disimpan. */
export function listen(lang: Lang, done: (heard: string[], err?: ListenError) => void): () => void {
  stopSpeak()
  const r = new SR()
  let finished = false
  const end = (h: string[], e?: ListenError) => { if (!finished) { finished = true; clearTimeout(timer); done(h, e) } }
  r.lang = lang === 'ms' ? 'ms-MY' : 'en-US'; r.maxAlternatives = 5; r.interimResults = false; r.continuous = false
  r.onresult = (ev: any) => end([...ev.results[0]].map((x: any) => x.transcript as string))
  r.onerror = (ev: any) => end([], ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? 'denied' : ev.error === 'no-speech' ? 'silent' : 'failed')
  r.onend = () => end([], 'silent')
  const timer = setTimeout(() => { try { r.abort() } catch { /* */ } end([], 'silent') }, 9000)
  try { r.start() } catch { end([], 'failed') }
  return () => { finished = true; clearTimeout(timer); try { r.abort() } catch { /* */ } }
}
