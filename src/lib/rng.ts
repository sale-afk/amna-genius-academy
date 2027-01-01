export type Rng = () => number
export function makeRng(seed: string | number): Rng {
  let h = 1779033703
  for (const c of String(seed)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19) }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const int = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1))
export const pick = <T,>(r: Rng, a: readonly T[]): T => a[Math.floor(r() * a.length)]
export function shuffle<T>(r: Rng, a: readonly T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
/** Kocok dan pastikan hasilnya tidak sama dengan susunan asal. */
export function scramble<T>(r: Rng, a: readonly T[]): T[] {
  if (new Set(a).size < 2) return [...a]
  for (let i = 0; i < 20; i++) { const b = shuffle(r, a); if (b.some((x, k) => x !== a[k])) return b }
  return [...a].reverse()
}
