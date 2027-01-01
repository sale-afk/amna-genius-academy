import type { Activity, Game, Mcq, Module, Round, ShopItem, Topic, World } from './types'
import { GENS, cardsFor, generate } from './generators'
import { makeRng, shuffle, type Rng } from '../lib/rng'
import missions from '../../content/missions.json'
import shop from '../../content/shop.json'
import extra from '../../content/extra.json'

/* eslint-disable @typescript-eslint/no-explicit-any */
// Setiap fail content/NN-nama.json dimuat secara automatik. Tambah fail atau soalan baharu tanpa mengubah kod.
const files = import.meta.glob('../../content/[0-9]*.json', { eager: true, import: 'default' }) as Record<string, any>

const norm = (raw: any, id: string, topic: string, lang?: 'ms' | 'en'): Round => ({ lang, ...raw, kind: raw.kind ?? 'mcq', l: raw.l ?? 1, id, topic })

function loadModule(j: any): Module {
  const topics: Topic[] = j.topics.map((t: any) => ({ id: t.id, name: t.name, icon: t.icon, module: j.id, gen: t.gen ?? [], bank: (t.bank ?? []).map((q: any, i: number) => norm(q, `${t.id}#${i + 1}`, t.id, j.lang)) }))
  const acts: Activity[] = j.activities.map((a: any) => loadActivity(a, j.id, j.lang))
  const auto: Activity[] = topics.map((t) => ({ id: `${t.id}-misi`, topic: t.id, module: j.id, game: 'mission' as Game, title: `Misi: ${t.name}`, auto: true }))
  return { id: j.id, no: j.no, name: j.name, nameEn: j.nameEn, color: j.color, icon: j.icon, lang: j.lang ?? 'ms', topics, activities: [...acts, ...auto] }
}
const loadActivity = (a: any, module: string, lang?: 'ms' | 'en'): Activity => ({ ...a, module, rounds: a.rounds?.map((q: any, i: number) => norm(q, `${a.id}#${i + 1}`, a.topic, lang)) })

export const MODULES: Module[] = Object.values(files).map(loadModule).sort((a, b) => a.no - b.no)
export const MODULE: Record<string, Module> = Object.fromEntries(MODULES.map((m) => [m.id, m]))
export const TOPICS: Topic[] = MODULES.flatMap((m) => m.topics)
export const TOPIC: Record<string, Topic> = Object.fromEntries(TOPICS.map((t) => [t.id, t]))
export const EXTRA: Activity[] = (extra as any).activities.map((a: any) => loadActivity(a, a.topic.split('.')[0]))
export const ACTIVITIES: Activity[] = [...MODULES.flatMap((m) => m.activities), ...EXTRA]
export const ACTIVITY: Record<string, Activity> = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]))
export const WORLDS = missions as unknown as World[]
export const SHOP = shop as unknown as ShopItem[]
export const TASKS: { q: string; e: string }[] = Object.values(files).flatMap((f: any) => f.tasks ?? [])
export const moduleOf = (topic: string) => MODULE[TOPIC[topic]?.module ?? topic.split('.')[0]]

export const GAMES: { id: Game; name: string; en: string; icon: string; color: string; about: string }[] = [
  { id: 'puzzle', name: 'Puzzle', en: 'Puzzle', icon: '🧩', color: '#7ad39b', about: 'Susun huruf, nombor dan gambar' },
  { id: 'voice', name: 'Belajar Bersuara', en: 'Voice', icon: '🎙️', color: '#ff9ec7', about: 'Sebut jawapan dengan kuat' },
  { id: 'drag', name: 'Seret & Letak', en: 'Drag & Drop', icon: '🖐️', color: '#ffc15e', about: 'Letak objek di tempatnya' },
  { id: 'detective', name: 'Detektif', en: 'Detective', icon: '🔍', color: '#7cc4ff', about: 'Cari petunjuk dan kesalahan' },
  { id: 'build', name: 'Bina & Cipta', en: 'Build It', icon: '🏗️', color: '#ffa07a', about: 'Bina, uji dan baiki' },
  { id: 'mission', name: 'Misi', en: 'Mission', icon: '🎮', color: '#b794f6', about: 'Kembara enam dunia' },
  { id: 'story', name: 'Cerita', en: 'Story', icon: '📖', color: '#ff8fa3', about: 'Pilih jalan cerita' },
  { id: 'experiment', name: 'Makmal', en: 'Experiment', icon: '🧪', color: '#5fd6b4', about: 'Ramal, uji dan faham' },
  { id: 'memory', name: 'Memori', en: 'Memory', icon: '🧠', color: '#f5a3d7', about: 'Cari kad yang sepadan' },
  { id: 'daily', name: 'Cabaran Harian', en: 'Daily Challenge', icon: '🏆', color: '#ffd166', about: 'Cabaran baharu setiap hari' },
]
export const GAME = Object.fromEntries(GAMES.map((g) => [g.id, g])) as Record<Game, (typeof GAMES)[number]>

const closest = (r: Rng, rounds: readonly Round[], level: number, n: number, avoid: ReadonlySet<string>) =>
  shuffle(r, rounds)
    .map((q) => ({ q, s: Math.abs(q.l - level) + (q.l > level ? 0.5 : 0) + (avoid.has(q.id) ? 1.2 : 0) + r() * 0.8 }))
    .sort((a, b) => a.s - b.s).slice(0, n).map((x) => x.q).sort((a, b) => a.l - b.l)

/** Ambil n soalan pendek bagi satu topik, mengutamakan soalan yang belum dilihat. */
export function topicRounds(topicId: string, level: number, n: number, r: Rng, avoid: ReadonlySet<string> = new Set()): Round[] {
  const t = TOPIC[topicId]
  if (!t) throw new Error(`Topik tidak dikenali: ${topicId}`)
  if (!t.gen.length) return closest(r, t.bank, level, n, avoid)
  const per = Math.ceil(n / t.gen.length)
  return shuffle(r, t.gen.flatMap((g) => generate(g, topicId, r, level, per, avoid))).slice(0, n)
}

/** Kembangkan soalan "kenapa" menjadi pusingan susulan. */
export function withAsk(rounds: Round[]): Round[] {
  return rounds.flatMap((q) => {
    const ask = q.ask ? (Array.isArray(q.ask) ? q.ask : [q.ask]) : []
    return [q, ...ask.map((a, i) => ({ kind: 'mcq', id: `${q.id}?${i + 1}`, topic: q.topic, l: q.l, lang: q.lang, h: q.lang === 'en' ? 'Think about what you just saw.' : 'Ingat semula apa yang Amna nampak tadi.', ...a }) as Mcq)]
  })
}

/** Kad memori mengikut tahap: 4, 8, 12, 16. */
const fitMemory = (q: Round, level: number, r: Rng): Round => (q.kind === 'memory' ? { ...q, pairs: shuffle(r, q.pairs).slice(0, cardsFor(level) / 2) } : q)

const SIZE: Partial<Record<Round['kind'], number>> = { memory: 1, story: 1, experiment: 1, build: 1, draw: 1, sort: 3, spot: 2, diff: 1 }
export function activityRounds(a: Activity, level: number, r: Rng, avoid: ReadonlySet<string> = new Set()): Round[] {
  if (a.gen) {
    const probe = GENS[a.gen](makeRng(1), 1).kind
    return withAsk(generate(a.gen, a.topic, r, level, SIZE[probe] ?? 5, avoid))
  }
  if (a.from) return withAsk(closest(r, TOPIC[a.from].bank, level, 5, avoid))
  if (a.rounds) {
    const n = SIZE[a.rounds[0].kind] ?? 5
    return withAsk(closest(r, a.rounds, level, n, avoid).map((q) => fitMemory(q, level, r)))
  }
  return withAsk(topicRounds(a.topic, level, 6, r, avoid))
}

/** Misi dunia: 5 hingga 8 cabaran pendek. Misi lebih jauh lebih panjang. */
export function missionRounds(worldId: string, index: number, levelOf: (t: string) => number, r: Rng, avoid: ReadonlySet<string> = new Set()): Round[] {
  const w = WORLDS.find((x) => x.id === worldId)!, m = w.missions[index], n = 5 + Math.floor(index / 3)
  const special = (m.rounds ?? []).flatMap((id) => { const a = ACTIVITY[id]; return activityRounds(a, levelOf(a.topic), r, avoid).slice(0, 2) })
  const need = Math.max(n - special.length, 0), per = Math.ceil(need / m.topics.length)
  const quiz = m.topics.flatMap((t) => topicRounds(t, levelOf(t), per, r, avoid)).slice(0, need)
  return [...quiz, ...special]
}
export const allRounds = (): Round[] => [...TOPICS.flatMap((t) => t.bank), ...ACTIVITIES.flatMap((a) => a.rounds ?? [])]
