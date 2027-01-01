import type { Round } from '../content/types'

export const LEVELS = ['Beginner', 'Explorer', 'Thinker', 'Problem Solver', 'Genius'] as const
export const REVIEW_DAYS = [1, 3, 7, 14] as const
export const DAY = 86400000
export const WINDOW = 10
const SESSION_MIN = 5

export interface SkillSession { id: string; n: number; ok: number; l: number }
export interface Skill {
  level: number
  /** Jawapan terkini pada tahap semasa: 1 = betul pada cubaan pertama. */
  recent: number[]
  sessions: SkillSession[]
  attempts: number
  correct: number
  review?: { stage: number; due: number }
  last: number
}
export type Band = 'baru' | 'asas' | 'pengukuhan' | 'cabaran' | 'mahir'
export const newSkill = (): Skill => ({ level: 1, recent: [], sessions: [], attempts: 0, correct: 0, last: 0 })
export const accuracy = (s: Skill): number | null => (s.recent.length ? s.recent.slice(-WINDOW).reduce((a, b) => a + b, 0) / Math.min(WINDOW, s.recent.length) : null)

/** Kategori latihan. Hanya dinilai selepas sekurang-kurangnya 10 soalan pada tahap semasa. */
export function band(s: Skill): Band {
  if (s.recent.length < WINDOW) return 'baru'
  const a = accuracy(s)!
  return a < 0.6 ? 'asas' : a < 0.8 ? 'pengukuhan' : a < 0.9 ? 'cabaran' : 'mahir'
}
/** Tahap soalan yang dihidangkan: asas turun satu tahap, cabaran naik satu tahap untuk sebahagian soalan. */
export const serveLevel = (s: Skill | undefined): number => (!s ? 1 : band(s) === 'asas' ? Math.max(1, s.level - 1) : s.level)
export const wantsChallenge = (s: Skill | undefined) => !!s && (band(s) === 'cabaran' || band(s) === 'mahir') && s.level < 5
export const wantsGuide = (s: Skill | undefined) => !!s && band(s) === 'asas'

export function record(s: Skill, ok: boolean, sessionId: string, now: number): Skill {
  const sessions = s.sessions.map((x) => ({ ...x }))
  let cur = sessions.find((x) => x.id === sessionId && x.l === s.level)
  if (!cur) { cur = { id: sessionId, n: 0, ok: 0, l: s.level }; sessions.push(cur) }
  cur.n++; if (ok) cur.ok++
  return { ...s, recent: [...s.recent, ok ? 1 : 0].slice(-20), sessions: sessions.slice(-8), attempts: s.attempts + 1, correct: s.correct + (ok ? 1 : 0), last: now }
}
/** 90% ke atas bagi 10 soalan terkini DAN dalam dua sesi berbeza → buka tahap seterusnya. */
export function canLevelUp(s: Skill): boolean {
  if (s.level >= 5 || band(s) !== 'mahir') return false
  const last2 = s.sessions.filter((x) => x.l === s.level && x.n >= SESSION_MIN).slice(-2)
  return last2.length === 2 && last2.every((x) => x.ok / x.n >= 0.9)
}
export function settle(s: Skill, runOk: number, runN: number, now: number): { skill: Skill; levelUp: boolean } {
  let skill = s
  if (runN > 0) {
    const pass = runOk / runN >= 0.8, r = s.review
    if (r && now >= r.due) {
      const stage = pass ? r.stage + 1 : 0
      skill = { ...s, review: stage >= REVIEW_DAYS.length ? undefined : { stage, due: now + REVIEW_DAYS[stage] * DAY } }
    } else if (!r && !pass) skill = { ...s, review: { stage: 0, due: now + REVIEW_DAYS[0] * DAY } }
  }
  if (canLevelUp(skill)) return { skill: { ...skill, level: skill.level + 1, recent: [] }, levelUp: true }
  return { skill, levelUp: false }
}
export const dueReviews = (skills: Record<string, Skill>, now: number) => Object.entries(skills).filter(([, s]) => s.review && s.review.due <= now).sort((a, b) => a[1].review!.due - b[1].review!.due).map(([t]) => t)
/** Penguasaan keseluruhan satu topik 0-100: tahap yang sudah lepas + prestasi pada tahap semasa. */
export function mastery(s: Skill | undefined): number {
  if (!s || !s.attempts) return 0
  const a = accuracy(s) ?? 0, conf = Math.min(1, s.recent.length / WINDOW)
  return Math.min(100, Math.round(((s.level - 1 + a * conf) / 5) * 100))
}
/** Tahap keseluruhan: purata tahap topik yang pernah dicuba. */
export function overallLevel(skills: Record<string, Skill>): number {
  const v = Object.values(skills).filter((s) => s.attempts > 0)
  return v.length ? Math.max(1, Math.floor(v.reduce((a, s) => a + s.level, 0) / v.length)) : 1
}

// ---------- Ganjaran ----------
export interface Outcome { mistakes: number; hints: number; guided: boolean }
export const STAR = { first: 3, hinted: 2, guided: 1, mission: 10 } as const
export const starsFor = (o: Outcome) => (o.guided ? STAR.guided : o.mistakes === 0 && o.hints === 0 ? STAR.first : STAR.hinted)
/** Betul pada cubaan pertama tanpa petunjuk. */
export const firstTry = (o: Outcome) => !o.guided && o.mistakes === 0
export interface Ledger { session: string; keys: string[] }
/** Halang ganjaran berganda bagi aktiviti yang sama dalam sesi yang sama. */
export function claim(led: Ledger, session: string, key: string): { ledger: Ledger; fresh: boolean } {
  const base = led.session === session ? led : { session, keys: [] }
  return base.keys.includes(key) ? { ledger: base, fresh: false } : { ledger: { session, keys: [...base.keys, key] }, fresh: true }
}
export const isScored = (q: Round) => !['story', 'draw', 'task'].includes(q.kind)
