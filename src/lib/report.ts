import { HARI, BULAN, addDays, dayKey, startOfDay } from './time'

/** Satu rekod bagi setiap aktiviti dan modul. `ok` + `wrong` = `q`. */
export interface Log {
  id: string; profile: string; name: string; start: number; dur: number
  module: string; topic: string; game: string; activity: string; title: string
  q: number; ok: number; wrong: number; hints: number; stars: number; level: number; done: boolean
}
export type Period = 'day' | 'week' | 'month' | 'year'
export interface Totals { q: number; ok: number; wrong: number; hints: number; stars: number; dur: number; plays: number; pct: number | null }
export function totals(logs: Log[]): Totals {
  const t = { q: 0, ok: 0, wrong: 0, hints: 0, stars: 0, dur: 0, plays: new Set(logs.map((l) => l.id.split('|')[0])).size }
  for (const l of logs) { t.q += l.q; t.ok += l.ok; t.wrong += l.wrong; t.hints += l.hints; t.stars += l.stars; t.dur += l.dur }
  return { ...t, pct: t.q ? Math.round((t.ok / t.q) * 100) : null }
}
/** Julat [mula, akhir) bagi tempoh yang mengandungi `at`. Minggu bermula Isnin. */
export function range(period: Period, at: number): { from: number; to: number; buckets: { label: string; from: number; to: number }[] } {
  const d = new Date(at), day = startOfDay(at)
  if (period === 'day') {
    const H = 3600000
    return { from: day, to: addDays(day, 1), buckets: Array.from({ length: 8 }, (_, i) => ({ label: `${i * 3}:00`, from: day + i * 3 * H, to: i === 7 ? addDays(day, 1) : day + (i + 1) * 3 * H })) }
  }
  if (period === 'week') {
    const from = addDays(day, -((d.getDay() + 6) % 7))
    return { from, to: addDays(from, 7), buckets: Array.from({ length: 7 }, (_, i) => { const f = addDays(from, i); return { label: HARI[new Date(f).getDay()].slice(0, 3), from: f, to: addDays(f, 1) } }) }
  }
  if (period === 'month') {
    const from = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), to = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(), n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
    return { from, to, buckets: Array.from({ length: n }, (_, i) => { const f = addDays(from, i); return { label: String(i + 1), from: f, to: addDays(f, 1) } }) }
  }
  const y = d.getFullYear()
  return { from: new Date(y, 0, 1).getTime(), to: new Date(y + 1, 0, 1).getTime(), buckets: BULAN.map((label, i) => ({ label, from: new Date(y, i, 1).getTime(), to: new Date(y, i + 1, 1).getTime() })) }
}
export const shift = (period: Period, at: number, n: number) => {
  const d = new Date(at)
  if (period === 'day') return addDays(at, n)
  if (period === 'week') return addDays(at, 7 * n)
  return period === 'month' ? new Date(d.getFullYear(), d.getMonth() + n, 1).getTime() : new Date(d.getFullYear() + n, 0, 1).getTime()
}
export const within = (logs: Log[], from: number, to: number) => logs.filter((l) => l.start >= from && l.start < to)
export const byKey = (logs: Log[], k: 'module' | 'topic' | 'game') => logs.reduce<Record<string, Log[]>>((m, l) => { (m[l[k]] ??= []).push(l); return m }, {})
export { dayKey }
