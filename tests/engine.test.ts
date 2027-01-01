import { describe, expect, it } from 'vitest'
import { ACTIVITIES, EXTRA, GAMES, MODULES, SHOP, TOPIC, TOPICS, WORLDS, ACTIVITY, activityRounds, allRounds, missionRounds, topicRounds, withAsk } from '../src/content'
import { GENS, cardsFor, generate, malay } from '../src/content/generators'
import type { Round } from '../src/content/types'
import { DAY, canLevelUp, band, dueReviews, newSkill, record, settle, starsFor, type Skill } from '../src/lib/adaptive'
import { answer, buildDaily, buy, finish, logsFor, newProfile, openGift, openWorld, startActivity, startDaily, startMission, touch, missionOpen } from '../src/lib/game'
import { judge } from '../src/lib/match'
import { makeRng } from '../src/lib/rng'
import { MATERIALS, testAssembly, testBridge, testTower, type Block, type Mat } from '../src/lib/sim'
import { range, totals, within, type Log } from '../src/lib/report'
import { reply } from '../src/lib/siti'
import { speakable } from '../src/lib/audio'

const ok = { mistakes: 0, hints: 0, guided: false }, NOW = new Date(2027, 0, 4, 9).getTime()

function check(q: Round) {
  const id = q.id
  expect(q.q, id).toBeTruthy(); expect(TOPIC[q.topic], id).toBeTruthy(); expect(q.l, id).toBeGreaterThanOrEqual(1); expect(q.l, id).toBeLessThanOrEqual(5)
  if (!['memory', 'draw', 'task', 'story', 'experiment', 'diff'].includes(q.kind)) expect(q.h, `${id} petunjuk`).toBeTruthy()
  if (!['story', 'experiment'].includes(q.kind)) expect(q.w, `${id} penerangan`).toBeTruthy()
  if (q.kind === 'mcq' || q.kind === 'clue' || q.kind === 'voice') { expect(q.a, id).toBeTruthy(); expect(q.x.length, id).toBeGreaterThanOrEqual(2); expect(new Set([q.a, ...q.x]).size, `${id} ${q.a} ${q.x}`).toBe(q.x.length + 1) }
  if (q.kind === 'sort') { for (const [, b] of q.items) expect(q.bins[b], id).toBeTruthy(); expect(new Set(q.items.map((i) => i[1])).size, id).toBe(q.bins.length) }
  if (q.kind === 'words') expect(q.tokens[q.wrong], id).not.toBe(q.fix)
  if (q.kind === 'spot') expect(q.scene.filter((s) => s[4]).length, id).toBeGreaterThanOrEqual(3)
  if (q.kind === 'diff') for (const [i, e] of q.changes) expect(q.scene[i][0], id).not.toBe(e)
  if (q.kind === 'experiment') for (const it of q.items) expect(q.outcomes.some((o) => o[0] === it[2]), id).toBe(true)
  if (q.kind === 'arrange' && q.decoy) for (const d of q.decoy) expect(q.tiles.includes(d), `${id} decoy ${d}`).toBe(false)
  if (q.kind === 'memory') expect(new Set(q.pairs.flat()).size, `${id} ${JSON.stringify(q.pairs)}`).toBe(q.pairs.length * 2)
  if (q.kind === 'story') {
    const seen = new Set<string>(), go = (k: string) => { if (seen.has(k)) return; seen.add(k); const n = q.nodes[k]; expect(n, `${id}:${k}`).toBeTruthy(); expect(!!n.c !== !!n.end, `${id}:${k}`).toBe(true); n.c?.forEach((c) => go(c[1])) }
    go(q.start); expect(seen.size, id).toBe(Object.keys(q.nodes).length)
  }
}

describe('kandungan', () => {
  it('8 modul, 10 jenis permainan, 5 tahap, sekurang-kurangnya 10 aktiviti setiap modul', () => {
    expect(MODULES.length).toBe(8); expect(GAMES.length).toBe(10)
    for (const m of MODULES) expect(m.activities.length, m.name).toBeGreaterThanOrEqual(10)
  })
  it('mengikut jadual permainan × subjek', () => {
    const no: Record<string, string[]> = { bm: ['build', 'experiment'], en: ['build', 'experiment'], sk: ['voice', 'story'], ks: ['build'] }
    for (const m of MODULES) for (const g of GAMES) {
      if (g.id === 'daily') continue
      expect(m.activities.some((a) => a.game === g.id), `${m.name} × ${g.name}`).toBe(!no[m.id]?.includes(g.id))
    }
  })
  it('ID unik', () => {
    const ids = [...ACTIVITIES.map((a) => a.id), ...TOPICS.map((t) => t.id), ...SHOP.map((s) => s.id), ...allRounds().map((r) => r.id)]
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('setiap soalan bertulis adalah sah', () => { for (const q of withAsk(allRounds())) { if (q.id.includes('?')) { q.w ??= 'x' } check(q) } })
  it('setiap penjana menghasilkan soalan sah pada semua tahap', () => {
    for (const g of Object.keys(GENS)) for (let l = 1; l <= 5; l++) for (let s = 0; s < 12; s++) for (const q of generate(g, 'mt.kira', makeRng(`${g}${l}${s}`), l, 3)) check(q)
  })
  it('setiap aktiviti dan topik boleh dimainkan pada setiap tahap', () => {
    for (let l = 1; l <= 5; l++) { for (const a of ACTIVITIES) expect(activityRounds(a, l, makeRng(a.id + l)).length, a.id).toBeGreaterThan(0); for (const t of TOPICS) expect(topicRounds(t.id, l, 5, makeRng(l)).length, t.id).toBeGreaterThanOrEqual(t.gen.length ? 5 : 2) }
  })
  it('6 dunia × 10 misi, 5 hingga 10 cabaran', () => {
    expect(WORLDS.length).toBe(6)
    for (const w of WORLDS) { expect(w.missions.length).toBe(10); w.missions.forEach((m, i) => { m.topics.forEach((t) => expect(TOPIC[t], t).toBeTruthy()); const n = missionRounds(w.id, i, () => 2, makeRng(w.id + i)).length; expect(n, `${w.id}:${i}`).toBeGreaterThanOrEqual(5); expect(n, `${w.id}:${i}`).toBeLessThanOrEqual(10) }) }
    expect(EXTRA.length).toBe(1)
  })
  it('kad memori 4, 8, 12, 16', () => { expect([1, 2, 3, 4].map(cardsFor)).toEqual([4, 8, 12, 16]); for (let l = 1; l <= 4; l++) for (const a of ACTIVITIES.filter((a) => a.game === 'memory')) { const q = activityRounds(a, l, makeRng(l))[0]; expect(q.kind === 'memory' && q.pairs.length * 2, `${a.id} L${l}`).toBe(cardsFor(l)) } })
  it('jawapan matematik betul', () => {
    for (let s = 0; s < 400; s++) { const q = generate('addsub', 'mt.tambahtolak', makeRng(s), (s % 5) + 1, 1)[0]; const m = q.q.match(/(\d+) ([+−]) (\d+)/)!; if (q.kind === 'mcq') expect(+q.a).toBe(m[2] === '+' ? +m[1] + +m[3] : +m[1] - +m[3]) }
    expect([0, 11, 15, 20, 47, 100].map(malay)).toEqual(['kosong', 'sebelas', 'lima belas', 'dua puluh', 'empat puluh tujuh', 'seratus'])
  })
})

describe('pembelajaran adaptif', () => {
  const play = (s: Skill, pattern: string, sess: string, t = NOW) => [...pattern].reduce((a, c) => record(a, c === '1', sess, t), s)
  it('tiada penilaian sebelum 10 soalan', () => { expect(band(play(newSkill(), '111111111', 'a'))).toBe('baru') })
  it('jalur 60 / 80 / 90', () => {
    expect(band(play(newSkill(), '1111100000', 'a'))).toBe('asas'); expect(band(play(newSkill(), '1111110000', 'a'))).toBe('pengukuhan'); expect(band(play(newSkill(), '1111111100', 'a'))).toBe('cabaran'); expect(band(play(newSkill(), '1111111110', 'a'))).toBe('mahir')
  })
  it('naik tahap hanya selepas 90% dalam dua sesi berbeza', () => {
    const one = play(newSkill(), '1111111111', 'a'); expect(canLevelUp(one)).toBe(false)
    const two = play(one, '11111', 'b'); expect(canLevelUp(two)).toBe(true)
    const up = settle(two, 5, 5, NOW); expect(up.levelUp).toBe(true); expect(up.skill.level).toBe(2); expect(up.skill.recent).toEqual([]); expect(canLevelUp(up.skill)).toBe(false)
  })
  it('ulang kaji 1, 3, 7, 14 hari kemudian tamat; gagal kembali ke hari 1', () => {
    let s = settle(play(newSkill(), '00111', 'a'), 3, 5, NOW).skill, t = NOW
    for (const d of [1, 3, 7, 14]) { expect(s.review!.due - t).toBe(d * DAY); t = s.review!.due; expect(dueReviews({ x: s }, t)).toEqual(['x']); expect(dueReviews({ x: s }, t - 1)).toEqual([]); s = settle(s, 5, 5, t).skill }
    expect(s.review).toBeUndefined()
    s = settle(settle(newSkill(), 1, 5, NOW).skill, 2, 5, NOW + DAY).skill; expect(s.review).toEqual({ stage: 0, due: NOW + 2 * DAY })
  })
})

describe('ganjaran', () => {
  const P = () => touch({ ...newProfile('Amna', NOW), daily: null }, NOW)
  it('3, 2, 1 bintang', () => { expect(starsFor(ok)).toBe(3); expect(starsFor({ mistakes: 2, hints: 1, guided: false })).toBe(2); expect(starsFor({ mistakes: 0, hints: 1, guided: false })).toBe(2); expect(starsFor({ mistakes: 3, hints: 1, guided: true })).toBe(1) })
  const playAll = (p0: ReturnType<typeof P>, run0: ReturnType<typeof startActivity>, t = NOW, o = ok) => { let p = p0, run = run0, n = 0; while (run.idx < run.rounds.length) { const s = answer(p, run, o, 5, t); p = s.profile; run = s.run; n += s.stars } return { ...finish(p, run, t), run, n } }
  it('tiada ganjaran berganda dalam sesi sama, ada semula pada sesi baharu', () => {
    const a = ACTIVITY['mt-puzzle-nombor'], f = playAll(P(), startActivity(P(), a, NOW)); expect(f.n).toBe(15)
    const again = playAll(f.profile, startActivity(f.profile, a, NOW + 1000), NOW + 1000); expect(again.n).toBe(0)
    const later = NOW + 3 * 3600000, p3 = touch(f.profile, later); expect(playAll(p3, startActivity(p3, a, later), later).n).toBe(15)
  })
  it('misi: +10 bonus sekali, buka misi seterusnya, trofi selepas 10 misi', () => {
    let p = P(); expect(missionOpen(p, 'w1', 1)).toBe(false)
    for (let i = 0; i < 10; i++) { expect(missionOpen(p, 'w1', i)).toBe(true); const f = playAll(p, startMission(p, 'w1', i, NOW)); expect(f.bonus).toBe(10); p = f.profile; expect(f.trophy).toBe(i === 9 ? 'w1' : undefined) }
    expect(p.trophies).toEqual(['w1']); const re = playAll(p, startMission(p, 'w1', 0, NOW)); expect(re.bonus + re.n).toBe(0)
  })
  it('cabaran harian: 5+5+5+5, satu berlian sahaja, satu hadiah', () => {
    let p = P(); p = { ...p, daily: buildDaily(p, NOW) }
    expect(p.daily!.segs.slice(0, 4).map((s) => s.n)).toEqual([5, 5, 5, 5]); expect(openGift(p)).toBeNull()
    for (const s of p.daily!.segs) { const run = startDaily(p, s.id, NOW); expect(run.rounds.length, s.id).toBeGreaterThanOrEqual(s.n); p = playAll(p, run).profile }
    expect(p.gems).toBe(1); p = playAll(p, startDaily(p, 'bm', NOW)).profile; expect(p.gems).toBe(1)
    const g = openGift(p)!; expect(g.profile.stickers.length).toBe(1); expect(openGift(g.profile)).toBeNull()
  })
  it('cabaran harian tidak pernah kosong (200 hari)', () => {
    for (let i = 0; i < 200; i++) { let p = P(); const t = NOW + i * DAY; p = { ...p, daily: buildDaily(p, t) }; for (const s of p.daily!.segs) expect(startDaily(p, s.id, t).rounds.length, `${s.id} ${s.activity}`).toBeGreaterThanOrEqual(s.n) }
  })
  it('salah tidak mengurangkan bintang; latihan berpandu menambah soalan serupa', () => {
    const p = P(), run = startActivity(p, ACTIVITY['mt.tambahtolak-misi'], NOW), n = run.rounds.length, s = answer(p, run, { mistakes: 3, hints: 1, guided: true }, 5, NOW)
    expect(s.profile.stars).toBe(1); expect(s.run.rounds.length).toBe(n + 1); expect(s.run.rounds[1].extra).toBe(true); expect(s.run.rounds[1].topic).toBe('mt.tambahtolak')
  })
  it('kedai dan dunia', () => { const p = { ...P(), stars: 50 }; expect(buy(p, 'p-cat', 40)!.stars).toBe(10); expect(buy(p, 'h-crown', 100)).toBeNull(); expect(openWorld(p, 'w4')!.stars).toBe(10); expect(openWorld({ ...p, stars: 0, trophies: ['w3'] }, 'w4')!.worlds).toContain('w4'); expect(openWorld({ ...p, stars: 0 }, 'w4')).toBeNull() })
  it('log: betul + salah = soalan, dipecah mengikut modul', () => {
    const p = P(), f = playAll(p, startMission(p, 'w1', 0, NOW)), l = logsFor(f.profile, f.run, f.bonus); expect(l.map((x) => x.module).sort()).toEqual(['bm', 'en'])
    const t = totals(l); expect(t.ok + t.wrong).toBe(t.q); expect(t.plays).toBe(1); expect(t.stars).toBe(f.n + 10); expect(t.stars).toBe(f.profile.stars)
  })
})

describe('simulasi binaan', () => {
  const deck = (m: Mat, n: number) => Array(n).fill(m) as Mat[]
  it('jambatan: bahan, tiang dan berat', () => {
    expect(testBridge([...deck('kayu', 3), null], [2], 1).code).toBe('hole'); expect(testBridge(deck('kertas', 4), [2], 2).code).toBe('weak')
    expect(testBridge(deck('kayu', 4), [2], 2).ok).toBe(true); expect(testBridge(deck('kayu', 5), [], 5).code).toBe('span'); expect(testBridge(deck('kayu', 5), [2, 4], 5).ok).toBe(true); expect(testBridge(deck('besi', 6), [2, 4], 9).ok).toBe(true); expect(testBridge(deck('kayu', 6), [2, 4], 9).ok).toBe(false)
  })
  it('menambah tiang tidak pernah melemahkan jambatan', () => { for (const m of Object.keys(MATERIALS) as Mat[]) for (let load = 1; load < 10; load++) if (testBridge(deck(m, 6), [3], load).ok) expect(testBridge(deck(m, 6), [2, 3], load).ok).toBe(true) })
  it('setiap tugasan binaan boleh diselesaikan dan boleh gagal', () => {
    for (const q of allRounds()) {
      if (q.kind !== 'build') continue
      if (q.sim === 'bridge') { const ps = q.pillars === 1 ? [2] : q.gap === 5 ? [2, 4] : [2, 4]; expect(testBridge(deck('besi', q.gap), ps, q.load[2]).ok, q.id).toBe(true); expect(testBridge(deck('kertas', q.gap), ps, q.load[2]).ok, q.id).toBe(false) }
      if (q.sim === 'tower') { const b: Block[] = Array.from({ length: q.goal }, (_, i) => ({ w: i === 0 ? 3 : i === 1 ? 2 : 1, m: i < 2 ? 'batu' : 'kayu' })); expect(testTower(b, q.goal, q.wind).ok, q.id).toBe(true); expect(testTower(b.map((x) => ({ ...x, m: 'kertas' })), q.goal, q.wind).ok).toBe(false) }
      if (q.sim === 'assemble') {
        const combos = q.slots.reduce<Record<string, number>[][]>((a, s) => a.flatMap((c) => s.options.map((o) => [...c, o[2]])), [[]]), r = combos.map((c) => testAssembly(c, q.need, q.msgs))
        expect(r.some((x) => x.ok), q.id).toBe(true); expect(r.some((x) => !x.ok), q.id).toBe(true); expect(r.every((x) => x.reason), q.id).toBe(true)
      }
    }
  })
  it('menara: lebar, penyek, angin', () => { expect(testTower([{ w: 1, m: 'kayu' }, { w: 3, m: 'kayu' }, { w: 1, m: 'kayu' }], 3, 2).code).toBe('wide'); expect(testTower([{ w: 3, m: 'kertas' }, { w: 3, m: 'batu' }, { w: 1, m: 'batu' }], 3, 2).code).toBe('crush'); expect(testTower([{ w: 1, m: 'kayu' }, { w: 1, m: 'kayu' }, { w: 1, m: 'kayu' }], 3, 2).code).toBe('wind') })
})

describe('suara, laporan, Cik Siti', () => {
  it('menilai sebutan', () => {
    expect(judge(['elephant'], ['elephant']).verdict).toBe('betul'); expect(judge(["it's an elephant"], ['elephant']).verdict).toBe('betul'); expect(judge(['elepant'], ['elephant']).verdict).toBe('betul'); expect(judge(['elfin'], ['elephant']).verdict).not.toBe('betul')
    expect(judge(['cow'], ['elephant']).verdict).toBe('salah'); expect(judge(['dua belas'], ['dua'], ['dua belas']).verdict).toBe('salah'); expect(judge(['5'], ['lima', '5']).verdict).toBe('betul'); expect(judge([], ['x']).verdict).toBe('salah')
  })
  it('teks untuk suara', () => { expect(speakable('🐱 RM5 − RM3 = RM2', 'ms')).toBe('5 ringgit tolak 3 ringgit sama dengan 2 ringgit'); expect(speakable('4 + 3 = ?', 'ms')).toBe('4 tambah 3 sama dengan berapa?'); expect(speakable('3:00', 'ms')).toBe('pukul 3') })
  it('julat laporan', () => {
    const at = new Date(2027, 1, 10, 15).getTime(), w = range('week', at); expect(new Date(w.from).getDay()).toBe(1); expect(w.buckets.length).toBe(7); expect(range('month', at).buckets.length).toBe(28); expect(range('year', at).buckets.length).toBe(12); expect(range('day', at).buckets.length).toBe(8)
    for (const k of ['day', 'week', 'month', 'year'] as const) { const r = range(k, at); expect(r.buckets[0].from).toBe(r.from); expect(r.buckets.at(-1)!.to).toBe(r.to); expect(within([{ start: at } as Log], r.from, r.to).length).toBe(1) }
  })
  it('Cik Siti menjawab dalam skop', () => {
    const p = newProfile('Amna', NOW), T = (s: string) => reply(s, p, NOW).parts.map((x) => x.text).join(' ')
    expect(T('eja gajah')).toContain('G - A - J - A - H'); expect(T('7 + 5')).toContain('12'); expect(T('6 x 3')).toContain('18'); expect(T('12 bahagi 5')).toContain('baki 2'); expect(T('apa maksud butterfly?')).toContain('rama-rama')
    expect(T('kenapa kita tidur')).toMatch(/rehat/); expect(T('dia pukul saya')).toContain('15999'); expect(T('apa alamat awak')).toContain('peribadi'); expect(T('zzzz qqqq')).toContain('ibu, ayah'); expect(T('kenapa batu tenggelam')).toContain('padat')
  })
})
