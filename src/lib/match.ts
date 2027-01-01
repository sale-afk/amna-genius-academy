/** Padanan jawapan suara yang bertolak ansur dengan sebutan kanak-kanak. */
export const clean = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
export function distance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}
export const similarity = (a: string, b: string) => (a || b ? 1 - distance(a, b) / Math.max(a.length, b.length) : 0)
export type Verdict = 'betul' | 'hampir' | 'salah'
export function judge(heard: string[], answers: string[], wrong: string[] = []): { verdict: Verdict; heard: string } {
  let best = 0, text = heard[0] ?? ''
  const bad = wrong.map(clean)
  for (const h of heard.map(clean)) {
    const words = h.split(' ')
    for (const a of answers.map(clean)) {
      const n = a.split(' ').length
      const parts = [h, ...words.map((_, i) => words.slice(i, i + n).join(' '))]
      for (const p of parts) {
        // Jangan terima jawapan salah yang kebetulan berbunyi serupa (contoh: "dua" dan "dua belas").
        if (bad.includes(h) && !answers.map(clean).includes(h)) continue
        const s = similarity(p, a)
        if (s > best) { best = s; text = p }
      }
    }
  }
  return { verdict: best >= 0.8 ? 'betul' : best >= 0.5 ? 'hampir' : 'salah', heard: text }
}
