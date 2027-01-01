import type { Activity, Game, Round } from '../content/types'
import { ACTIVITY, MODULE, MODULES, TASKS, TOPIC, WORLDS, activityRounds, missionRounds, moduleOf, topicRounds } from '../content'
import { makeRng, pick, shuffle } from './rng'
import { STAR, claim, dueReviews, firstTry, isScored, mastery, newSkill, overallLevel, record, serveLevel, settle, starsFor, wantsChallenge, type Ledger, type Outcome, type Skill } from './adaptive'
import { dayKey } from './time'
import type { Log } from './report'

export const SESSION_GAP = 30 * 60000
export interface Result { round: string; topic: string; o: Outcome; stars: number; scored: boolean; secs: number }
export interface Run {
  id: string; kind: 'activity' | 'mission' | 'daily'
  /** activity: id; mission: "w1:3"; daily: "2027-01-02:bm" */
  ref: string; title: string; game: Game; rounds: Round[]; idx: number; results: Result[]; started: number; extras: number; replay: boolean
}
export interface DailySeg { id: string; label: string; icon: string; topics: string[]; n: number; activity?: string; task?: number }
export interface Daily { date: string; segs: DailySeg[]; done: string[]; gift: boolean }
export interface Cert { id: string; date: number; title: string }
export interface Profile {
  id: string; name: string; created: number; tudung: boolean
  outfit: string; hat: string; pet: string
  stars: number; starsTotal: number; gems: number; trophies: string[]; owned: string[]
  skills: Record<string, Skill>; missions: Record<string, number>; worlds: string[]
  daily: Daily | null; dailyCount: number; resume: Run | null; seen: string[]; gallery: string[]; certs: Cert[]; stickers: string[]
  usage: Record<string, number>; extraMin: Record<string, number>
  session: { id: string; last: number }; ledger: Ledger
  games: Partial<Record<Game, number>>
}
export const newProfile = (name: string, now = Date.now()): Profile => ({
  id: `p${now.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`, name, created: now, tudung: true, outfit: 'o-pink', hat: 'h-none', pet: '',
  stars: 0, starsTotal: 0, gems: 0, trophies: [], owned: ['o-pink', 'h-none'], skills: {}, missions: {}, worlds: ['w1', 'w2', 'w3'],
  daily: null, dailyCount: 0, resume: null, seen: [], gallery: [], certs: [], stickers: [], usage: {}, extraMin: {}, session: { id: '', last: 0 }, ledger: { session: '', keys: [] }, games: {},
})
/** Satu sesi pembelajaran berakhir selepas 30 minit tanpa aktiviti. */
export function touch(p: Profile, now: number): Profile {
  const same = p.session.id && now - p.session.last < SESSION_GAP
  return { ...p, session: { id: same ? p.session.id : `s${now}`, last: now } }
}
const levelOf = (p: Profile) => (t: string) => serveLevel(p.skills[t])
const seenSet = (p: Profile) => new Set(p.seen)
const base = (kind: Run['kind'], ref: string, title: string, game: Game, rounds: Round[], now: number): Run => ({ id: `r${now}-${Math.floor(Math.random() * 1e4)}`, kind, ref, title, game, rounds, idx: 0, results: [], started: now, extras: 0, replay: false })

export function startActivity(p: Profile, a: Activity, now = Date.now()): Run {
  const r = makeRng(`${p.id}${a.id}${now}`), sk = p.skills[a.topic], lvl = serveLevel(sk)
  let rounds = activityRounds(a, lvl, r, seenSet(p))
  // Kategori 80-89%: dua soalan terakhir daripada tahap seterusnya.
  if (wantsChallenge(sk) && rounds.length >= 4 && (a.gen || a.auto)) {
    const have = new Set(rounds.map((q) => q.id)), hard = activityRounds(a, lvl + 1, r, seenSet(p)).filter((q) => !have.has(q.id)).slice(0, 2)
    rounds = [...rounds.slice(0, rounds.length - hard.length), ...hard]
  }
  const run = base('activity', a.id, a.title, a.game, rounds, now)
  return { ...run, replay: p.ledger.session === p.session.id && p.ledger.keys.includes(a.id) }
}
export function startMission(p: Profile, w: string, i: number, now = Date.now()): Run {
  const world = WORLDS.find((x) => x.id === w)!, run = base('mission', `${w}:${i}`, world.missions[i].name, 'mission', missionRounds(w, i, levelOf(p), makeRng(`${p.id}${w}${i}${now}`), seenSet(p)), now)
  return { ...run, replay: p.ledger.session === p.session.id && p.ledger.keys.includes(run.ref) }
}

// ---------- Cabaran harian ----------
/** Pilih topik: ulang kaji yang tiba masanya, kemudian topik paling lemah, kemudian topik baharu. */
export function pickTopics(p: Profile, module: string, n: number, now: number, seed: string): string[] {
  const r = makeRng(seed), due = new Set(dueReviews(p.skills, now))
  return shuffle(r, MODULE[module].topics).map((t) => {
    const s = p.skills[t.id]
    return { id: t.id, k: due.has(t.id) ? 0 : s?.attempts ? 1 + mastery(s) / 100 : 1.35 }
  }).sort((a, b) => a.k - b.k).slice(0, n).map((x) => x.id)
}
export function buildDaily(p: Profile, now: number): Daily {
  const date = dayKey(now), seed = `${p.id}${date}`, r = makeRng(seed)
  const core = (['bm', 'en', 'mt', 'sn'] as const).map((m) => ({ id: m, label: MODULE[m].name, icon: { bm: '📚', en: '🔤', mt: '🔢', sn: '🔬' }[m], topics: pickTopics(p, m, 2, now, seed + m), n: 5 }))
  const other = pick(r, ['as', 'ks', 'sk'])
  const logic = pick(r, ['mt-det-misteri', 'mt-det-hilang', 'sn-det-ganjil', 'sk-puzzle-corak', 'as-det-beza', 'kh-det-bahaya'])
  const art = pick(r, ['sk-draw-bebas', 'sk-draw-keluarga', 'sk-color-1'])
  return {
    date, done: [], gift: false,
    segs: [
      ...core,
      { id: 'plus', label: MODULE[other].name, icon: '🌈', topics: pickTopics(p, other, 2, now, seed + other), n: 3 },
      { id: 'logik', label: 'Permainan logik', icon: '🧠', topics: [ACTIVITY[logic].topic], n: 1, activity: logic },
      { id: 'kreatif', label: 'Tugasan kreatif', icon: '🎨', topics: [ACTIVITY[art].topic], n: 1, activity: art },
      { id: 'hidup', label: 'Tugasan kemahiran hidup', icon: '🏡', topics: ['kh.bantu'], n: 1, task: Math.floor(r() * TASKS.length) },
    ],
  }
}
export function startDaily(p: Profile, segId: string, now = Date.now()): Run {
  const d = p.daily!, seg = d.segs.find((s) => s.id === segId)!, r = makeRng(`${p.id}${d.date}${segId}`), lv = levelOf(p)
  let rounds: Round[]
  if (seg.task != null) rounds = [{ kind: 'task', id: `tugasan#${seg.task}`, topic: seg.topics[0], l: 1, q: TASKS[seg.task].q, e: TASKS[seg.task].e, w: 'Amna membantu keluarga hari ini. Terima kasih!' }]
  else if (seg.activity) rounds = activityRounds(ACTIVITY[seg.activity], lv(seg.topics[0]), r).filter((q, i, all) => i === 0 || q.id.startsWith(all[0].id + '?'))
  else {
    const a = Math.ceil(seg.n / 2)
    rounds = [...topicRounds(seg.topics[0], lv(seg.topics[0]), a, r, seenSet(p)), ...topicRounds(seg.topics[1], lv(seg.topics[1]), seg.n - a, r, seenSet(p))]
  }
  return base('daily', `${d.date}:${segId}`, seg.label, 'daily', rounds, now)
}

// ---------- Aliran permainan ----------
/** Soalan pengukuhan serupa selepas Amna memerlukan latihan berpandu (maksimum 3 setiap aktiviti). */
function similar(run: Run, q: Round, p: Profile, now: number): Round | null {
  if (run.extras >= 3 || q.extra || !['mcq', 'arrange', 'voice', 'words', 'clue'].includes(q.kind)) return null
  const avoid = new Set([...run.rounds.map((x) => x.id), ...p.seen]), r = makeRng(`${run.id}${run.idx}${now}`), lv = Math.max(1, q.l)
  const src = run.kind === 'activity' ? ACTIVITY[run.ref] : undefined
  const fromActivity = src && (src.gen || src.rounds) ? activityRounds(src, lv, r, avoid).filter((x) => x.kind === q.kind && !/\?\d+$/.test(x.id)) : []
  const pool = [...fromActivity, ...topicRounds(q.topic, lv, 4, r, avoid)].filter((x) => !run.rounds.some((y) => y.id === x.id))
  return pool.length ? { ...pool[0], id: pool[0].id, extra: true, ask: undefined } : null
}
export interface Step { profile: Profile; run: Run; stars: number }
export function answer(p0: Profile, run0: Run, o: Outcome, secs: number, now: number): Step {
  let p = touch(p0, now)
  const q = run0.rounds[run0.idx], scored = isScored(q)
  const { ledger, fresh } = run0.replay ? { ledger: p.ledger, fresh: false } : claim(p.ledger, p.session.id, `${run0.ref}/${q.id}`)
  const stars = fresh ? (scored ? starsFor(o) : STAR.first) : 0
  const skills = scored ? { ...p.skills, [q.topic]: record(p.skills[q.topic] ?? newSkill(), firstTry(o), p.session.id, now) } : p.skills
  const extra = o.guided ? similar(run0, q, p, now) : null
  const rounds = extra ? [...run0.rounds.slice(0, run0.idx + 1), ...insertAfterAsk(run0.rounds.slice(run0.idx + 1), q.id, extra)] : run0.rounds
  const run: Run = { ...run0, rounds, extras: run0.extras + (extra ? 1 : 0), idx: run0.idx + 1, results: [...run0.results, { round: q.id, topic: q.topic, o, stars, scored, secs }] }
  p = { ...p, ledger, skills, stars: p.stars + stars, starsTotal: p.starsTotal + stars, seen: [...p.seen.filter((x) => x !== q.id), q.id].slice(-300), resume: run.idx < run.rounds.length ? run : null }
  return { profile: p, run, stars }
}
/** Jangan letak soalan pengukuhan di antara soalan dan susulan "kenapa". */
const insertAfterAsk = (rest: Round[], id: string, x: Round) => { const k = rest.findIndex((r) => !r.id.startsWith(id + '?')); return k < 0 ? [...rest, x] : [...rest.slice(0, k), x, ...rest.slice(k)] }

export interface Finish { profile: Profile; bonus: number; gem: boolean; trophy?: string; levelUps: { topic: string; level: number }[]; allDaily: boolean }
export function finish(p0: Profile, run: Run, now: number): Finish {
  let p = touch(p0, now), bonus = 0, gem = false, allDaily = false, trophy: string | undefined
  const levelUps: Finish['levelUps'] = [], skills = { ...p.skills }
  for (const t of new Set(run.results.filter((r) => r.scored).map((r) => r.topic))) {
    const rs = run.results.filter((r) => r.scored && r.topic === t), s = settle(skills[t], rs.filter((r) => firstTry(r.o)).length, rs.length, now)
    skills[t] = s.skill; if (s.levelUp) levelUps.push({ topic: t, level: s.skill.level })
  }
  const c = claim(p.ledger, p.session.id, run.ref)
  p = { ...p, skills, ledger: c.ledger, resume: null, games: { ...p.games, [run.game]: (p.games[run.game] ?? 0) + 1 } }
  const certs = [...p.certs]
  for (const u of levelUps) certs.push({ id: `c${now}${u.topic}`, date: now, title: `${TOPIC[u.topic].name}: Tahap ${u.level}` })
  if (run.kind === 'mission') {
    const [w, i] = run.ref.split(':'), got = run.results.reduce((a, r) => a + (r.scored ? starsFor(r.o) : 3), 0), max = run.results.length * 3
    const rate = got / max >= 0.9 ? 3 : got / max >= 0.65 ? 2 : 1
    if (c.fresh) { bonus = STAR.mission; p = { ...p, stars: p.stars + bonus, starsTotal: p.starsTotal + bonus } }
    p = { ...p, missions: { ...p.missions, [run.ref]: Math.max(rate, p.missions[run.ref] ?? 0) } }
    const wd = WORLDS.find((x) => x.id === w)!
    if (+i === 9 || wd.missions.every((_, k) => p.missions[`${w}:${k}`])) {
      if (wd.missions.every((_, k) => p.missions[`${w}:${k}`]) && !p.trophies.includes(w)) {
        trophy = w; p = { ...p, trophies: [...p.trophies, w] }
        certs.push({ id: `c${now}${w}`, date: now, title: `Juara ${wd.name}` })
      }
    }
  }
  if (run.kind === 'daily' && p.daily && run.ref.startsWith(p.daily.date)) {
    const seg = run.ref.split(':')[1], done = [...new Set([...p.daily.done, seg])], was = p.daily.done.length === p.daily.segs.length
    allDaily = done.length === p.daily.segs.length
    gem = allDaily && !was
    if (gem) certs.push({ id: `c${now}harian`, date: now, title: 'Cabaran Harian Selesai' })
    p = { ...p, daily: { ...p.daily, done }, gems: p.gems + (gem ? 1 : 0), dailyCount: p.dailyCount + (gem ? 1 : 0) }
  }
  return { profile: { ...p, certs: certs.slice(-60) }, bonus, gem, trophy, levelUps, allDaily }
}
export const STICKERS = ['🦄', '🌈', '🍭', '🐬', '🎠', '🪁', '🧁', '🦚', '🌟', '🐼', '🎈', '🪐', '🐳', '🍓', '🎨', '🏰', '🦩', '🧸', '🎡', '🚀']
/** Hadiah harian: satu pelekat baharu, sekali sehari, selepas cabaran harian siap. */
export function openGift(p: Profile): { profile: Profile; sticker: string } | null {
  if (!p.daily || p.daily.gift || p.daily.done.length < p.daily.segs.length) return null
  const left = STICKERS.filter((s) => !p.stickers.includes(s)), sticker = pick(makeRng(p.daily.date + p.id), left.length ? left : STICKERS)
  return { sticker, profile: { ...p, stickers: [...p.stickers, sticker], daily: { ...p.daily, gift: true } } }
}

/** Satu log bagi setiap modul dalam larian. Dipanggil semula selepas setiap soalan (autosimpan), ID yang sama ditulis ganti. */
export function logsFor(p: Profile, run: Run, bonus = 0): Log[] {
  const groups: Record<string, Result[]> = {}
  for (const r of run.results) (groups[moduleOf(r.topic).id] ??= []).push(r)
  return Object.entries(groups).map(([module, rs], i) => {
    const sc = rs.filter((r) => r.scored), ok = sc.filter((r) => firstTry(r.o)).length
    return {
      id: `${run.id}|${module}`, profile: p.id, name: p.name, start: run.started, dur: Math.round(rs.reduce((a, r) => a + r.secs, 0)), module, topic: rs[0].topic, game: run.game, activity: run.ref, title: run.title,
      q: sc.length, ok, wrong: sc.length - ok, hints: rs.reduce((a, r) => a + r.o.hints, 0), stars: rs.reduce((a, r) => a + r.stars, 0) + (i === 0 ? bonus : 0), level: p.skills[rs[0].topic]?.level ?? 1, done: run.idx >= run.rounds.length,
    }
  })
}

// ---------- Kedai, dunia, pencapaian ----------
export const buy = (p: Profile, id: string, cost: number): Profile | null => (p.owned.includes(id) || p.stars < cost ? null : { ...p, stars: p.stars - cost, owned: [...p.owned, id] })
export function openWorld(p: Profile, w: string): Profile | null {
  const wd = WORLDS.find((x) => x.id === w)!, prev = WORLDS.find((x) => x.no === wd.no - 1)
  if (p.worlds.includes(w)) return null
  if (prev && p.trophies.includes(prev.id)) return { ...p, worlds: [...p.worlds, w] }
  return p.stars < wd.cost ? null : { ...p, stars: p.stars - wd.cost, worlds: [...p.worlds, w] }
}
export const missionOpen = (p: Profile, w: string, i: number) => p.worlds.includes(w) && (i === 0 || !!p.missions[`${w}:${i - 1}`])
export const moduleMastery = (p: Profile, m: string) => { const t = MODULE[m].topics; return Math.round(t.reduce((a, x) => a + mastery(p.skills[x.id]), 0) / t.length) }
export const totalMastery = (p: Profile) => Math.round(MODULES.reduce((a, m) => a + moduleMastery(p, m.id), 0) / MODULES.length)
export const BADGES: { id: string; e: string; name: string; how: string; got: (p: Profile) => boolean }[] = [
  { id: 'mula', e: '🌱', name: 'Langkah Pertama', how: 'Siapkan 1 aktiviti', got: (p) => plays(p) >= 1 },
  { id: 'rajin', e: '🐝', name: 'Lebah Rajin', how: 'Siapkan 25 aktiviti', got: (p) => plays(p) >= 25 },
  { id: 'bintang', e: '🌟', name: 'Pengumpul Bintang', how: 'Kumpul 100 bintang', got: (p) => p.starsTotal >= 100 },
  { id: 'detektif', e: '🕵️‍♀️', name: 'Detektif Kecil', how: 'Main Detektif 5 kali', got: (p) => (p.games.detective ?? 0) >= 5 },
  { id: 'jurutera', e: '👷‍♀️', name: 'Jurutera Kecil', how: 'Bina 5 kali', got: (p) => (p.games.build ?? 0) >= 5 },
  { id: 'saintis', e: '👩‍🔬', name: 'Saintis Kecil', how: 'Buat 5 eksperimen', got: (p) => (p.games.experiment ?? 0) >= 5 },
  { id: 'pencerita', e: '📖', name: 'Pencerita', how: 'Habiskan 3 cerita', got: (p) => (p.games.story ?? 0) >= 3 },
  { id: 'serba', e: '🎯', name: 'Serba Boleh', how: 'Cuba kesemua 10 jenis permainan', got: (p) => Object.keys(p.games).length >= 10 },
  { id: 'harian', e: '💎', name: 'Juara Harian', how: 'Siapkan 7 cabaran harian', got: (p) => p.dailyCount >= 7 },
  { id: 'dunia', e: '🏆', name: 'Juara Dunia', how: 'Habiskan satu dunia', got: (p) => p.trophies.length >= 1 },
  { id: 'genius', e: '🧠', name: 'Genius', how: 'Capai Tahap 5 dalam satu topik', got: (p) => Object.values(p.skills).some((s) => s.level >= 5) },
  { id: 'ulang', e: '🔁', name: 'Teguh Ilmu', how: 'Tahap keseluruhan 3', got: (p) => overallLevel(p.skills) >= 3 },
]
const plays = (p: Profile) => Object.values(p.games).reduce((a, b) => a + (b ?? 0), 0)

/** Cadangan latihan: ulang kaji tertunggak, topik lemah, kemudian topik baharu. */
export function suggestions(p: Profile, now: number, n = 4): { topic: string; why: string }[] {
  const due = dueReviews(p.skills, now).map((t) => ({ topic: t, why: 'Masa untuk ulang kaji' }))
  const weak = Object.entries(p.skills).filter(([t, s]) => s.recent.length >= 5 && s.recent.slice(-10).reduce((a, b) => a + b, 0) / Math.min(10, s.recent.length) < 0.8 && !due.some((d) => d.topic === t)).sort((a, b) => mastery(a[1]) - mastery(b[1])).map(([t]) => ({ topic: t, why: 'Perlu pengukuhan' }))
  const fresh = MODULES.flatMap((m) => m.topics).filter((t) => !p.skills[t.id]).sort((a, b) => moduleMastery(p, a.module) - moduleMastery(p, b.module)).map((t) => ({ topic: t.id, why: 'Topik baharu' }))
  const seen = new Set<string>(), freshVaried = fresh.filter((f) => { const m = moduleOf(f.topic).id; if (seen.has(m)) return false; seen.add(m); return true })
  return [...due, ...weak, ...freshVaried].slice(0, n)
}
