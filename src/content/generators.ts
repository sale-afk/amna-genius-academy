import words from '../../content/words.json'
import type { Lang, Round, ShapeName, Word } from './types'
import { int, pick, shuffle, type Rng } from '../lib/rng'

const W = words as Word[]
type G = (r: Rng, l: number) => Round
let topicNow = ''
const mk = (o: Record<string, unknown>) => ({ topic: topicNow, id: '', l: 1, ...o }) as unknown as Round
const wordsFor = (l: number, spell = false) => W.filter((w) => w.l <= Math.max(1, l) + (l < 2 ? 0 : 1) && w.l >= l - 2 && !(spell && w.nospell))
const others = <T,>(r: Rng, pool: readonly T[], not: readonly T[], n: number) => shuffle(r, [...new Set(pool)].filter((x) => !not.includes(x))).slice(0, n)
const nx = (l: number) => (l >= 4 ? 3 : 2)

/** Nombor salah yang munasabah. */
function near(r: Rng, a: number, n: number, step = 1, min = 0, max = Infinity): string[] {
  const s = new Set<number>()
  for (let i = 0; s.size < n && i < 200; i++) { const d = a + step * pick(r, [-3, -2, -1, 1, 2, 3]); if (d >= min && d <= max && d !== a) s.add(d) }
  return [...s].map(String)
}
const ONES = ['kosong', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'lapan', 'sembilan']
export function malay(n: number): string {
  if (n < 10) return ONES[n]
  if (n === 10) return 'sepuluh'
  if (n === 11) return 'sebelas'
  if (n < 20) return ONES[n - 10] + ' belas'
  if (n < 100) return ONES[Math.floor(n / 10)] + ' puluh' + (n % 10 ? ' ' + ONES[n % 10] : '')
  return n === 100 ? 'seratus' : String(n)
}
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
const LOOK: Record<string, string> = { b: 'dpq', d: 'bpq', p: 'qbd', q: 'pgd', m: 'nwh', n: 'mhu', u: 'nvw', i: 'ljt', l: 'itj', g: 'qyj', h: 'nbk' }

function letterCase(lang: Lang): G {
  return (r, l) => {
    const up = pick(r, ABC), lo = up.toLowerCase(), rev = l >= 2 && r() < 0.5
    const near = l >= 3 && LOOK[lo] ? LOOK[lo].split('') : []
    const x = [...near, ...others(r, ABC.map((c) => c.toLowerCase()), [lo, ...near], 4)].slice(0, nx(l))
    const en = lang === 'en'
    return mk({
      kind: 'mcq', l, lang, v: { t: 'letter', s: rev ? lo : up }, a: rev ? up : lo, x: rev ? x.map((c) => c.toUpperCase()) : x,
      q: en ? (rev ? 'Find the big letter.' : 'Find the small letter.') : rev ? 'Cari huruf besar yang sama.' : 'Cari huruf kecil yang sama.',
      h: en ? `Say the letter name: ${up}.` : `Sebut nama huruf ini: ${up}.`, w: en ? `Big ${up} and small ${lo} are a pair.` : `Huruf besar ${up} berpasangan dengan huruf kecil ${lo}.`,
    })
  }
}
function firstLetter(lang: Lang): G {
  return (r, l) => {
    const pool = W.filter((w) => w.l <= l + 2), w = pick(r, pool), word = w[lang], a = word[0]
    const en = lang === 'en'
    return mk({
      kind: 'mcq', l, lang, e: w.e, a, x: others(r, ABC.map((c) => c.toLowerCase()).filter((c) => !(en && 'cksxz'.includes(c) && 'cksxz'.includes(a))), [a], nx(l)),
      q: en ? 'What is the first letter?' : 'Perkataan ini bermula dengan huruf apa?', say: en ? `${word}. What is the first letter of ${word}?` : `${word}. Perkataan ${word} bermula dengan huruf apa?`,
      h: en ? `Say it slowly: ${word}.` : `Sebut perlahan-lahan: ${w.syl.join(' - ')}.`, w: en ? `${word} starts with ${a}.` : `${word} bermula dengan huruf ${a}.`,
    })
  }
}
function pictureWord(lang: Lang): G {
  return (r, l) => {
    const pool = wordsFor(l), w = pick(r, pool), same = W.filter((o) => o.cat === w.cat), en = lang === 'en'
    return mk({
      kind: 'mcq', l, lang, e: w.e, a: w[lang], x: others(r, (l >= 3 ? same : W.filter((o) => o.l <= l + 1)).map((o) => o[lang]), [w[lang]], nx(l)),
      q: en ? 'What is this?' : 'Apa nama gambar ini?', h: en ? `It starts with “${w.en[0]}”.` : `Ia bermula dengan “${w.syl[0]}”.`,
      w: en ? `This is: ${w.en}.` : `Ini ${w.ms}. ${w.syl.join(' + ')}.`,
    })
  }
}
function spell(lang: Lang): G {
  return (r, l) => {
    const pool = wordsFor(l, true).filter((w) => w[lang].length <= 3 + l * 1.5 && !/[^a-z]/.test(w[lang])), w = pick(r, pool.length ? pool : W.filter((w) => w.l === 1 && !w.nospell))
    const t = w[lang].toUpperCase().split(''), en = lang === 'en'
    return mk({
      kind: 'arrange', mode: 'word', l, lang, e: w.e, tiles: t, decoy: l >= 3 ? others(r, ABC, t, l - 2) : [], say: undefined,
      q: en ? 'Spell the word.' : 'Susun huruf menjadi perkataan.', h: en ? `The word is “${w.en}”.` : `Perkataannya “${w.ms}”. ${w.syl.join(' - ')}.`, w: `${t.join('-')}, ${w[lang]}!`,
    })
  }
}
const syllable: G = (r, l) => {
  const pool = W.filter((w) => w.syl.length >= 2 && w.syl.length <= (l >= 3 ? 4 : 2) && w.l <= l + 1), w = pick(r, pool)
  return mk({ kind: 'arrange', mode: 'word', l, e: w.e, tiles: w.syl, decoy: l >= 2 ? others(r, W.flatMap((o) => o.syl), w.syl, Math.min(3, l - 1)) : [], q: 'Cantumkan suku kata.', h: `Sebut: ${w.ms}. Bunyi pertama “${w.syl[0]}”.`, w: `${w.syl.join(' + ')} = ${w.ms}.` })
}
const syllableCount: G = (r, l) => {
  const w = pick(r, W.filter((o) => o.l <= l + 2 && !o.ms.includes('-')))
  return mk({ kind: 'mcq', l, e: w.e, q: `“${w.ms}” ada berapa suku kata?`, a: String(w.syl.length), x: ['1', '2', '3', '4'].filter((n) => n !== String(w.syl.length)).slice(0, nx(l)), h: 'Tepuk tangan untuk setiap suku kata.', w: `${w.syl.join(' - ')}: ${w.syl.length} tepukan.` })
}
const listenEn: G = (r, l) => {
  const pool = wordsFor(l), w = pick(r, pool)
  return mk({ kind: 'mcq', l, lang: 'en', listen: true, q: 'Listen. Which picture?', say: w.en, a: w.e, x: others(r, W.filter((o) => o.l <= l + 1).map((o) => o.e), [w.e], nx(l)), h: `In Malay, it is “${w.ms}”.`, w: `${w.en} = ${w.ms}.` })
}
function voice(lang: Lang, cat?: string): G {
  return (r, l) => {
    const pool = (cat ? W.filter((w) => w.cat === cat && w.l <= l + 1) : wordsFor(l)), w = pick(r, pool), en = lang === 'en'
    return mk({
      kind: 'voice', l, lang, e: w.e, a: w[lang], x: others(r, W.filter((o) => o.l <= l + 1).map((o) => o[lang]), [w[lang]], 2),
      q: en ? (w.cat === 'haiwan' ? 'What animal is this?' : 'What is this?') : w.cat === 'haiwan' ? 'Haiwan apakah ini?' : 'Apa nama benda ini?',
      h: en ? `It starts with “${w.en.slice(0, 2)}”.` : `Ia bermula dengan “${w.syl[0]}”.`, w: en ? `Say it with me: ${w.en}.` : `Sebut bersama: ${w.syl.join(' - ')}. ${w.ms}.`,
    })
  }
}
function dragWord(lang: Lang): G {
  return (r, l) => {
    const ws = others(r, wordsFor(l), [], Math.min(5, 2 + l)), en = lang === 'en'
    return mk({ kind: 'sort', l, lang, q: en ? 'Put each word on its picture.' : 'Letak perkataan pada gambarnya.', bins: ws.map((w) => w.e), items: shuffle(r, ws.map((w, i) => [w[lang], i])), h: en ? 'Say the picture name first.' : 'Sebut nama gambar dahulu.', w: ws.map((w) => `${w.e} ${w[lang]}`).join(', ') + '.' })
  }
}
const dragCase: G = (r, l) => {
  const c = others(r, ABC, [], Math.min(5, 2 + l))
  return mk({ kind: 'sort', l, q: 'Padankan huruf kecil dengan huruf besar.', bins: c, items: shuffle(r, c.map((x, i) => [x.toLowerCase(), i])), h: 'Sebut nama setiap huruf.', w: c.map((x) => `${x} ${x.toLowerCase()}`).join(', ') + '.' })
}

// ---------- Matematik ----------
const MAXN = [0, 10, 20, 50, 100, 100]
const OBJ = ['🍓', '⭐', '🐥', '🍪', '🌸', '🐟', '🎈', '🍎']
const number: G = (r, l) => {
  const n = int(r, l > 1 ? 10 : 0, MAXN[l]), rev = r() < 0.5, d = near(r, n, nx(l), l >= 3 && n > 20 && r() < 0.5 ? 10 : 1, 0, 100)
  return rev
    ? mk({ kind: 'mcq', l, q: `Nombor mana “${malay(n)}”?`, a: String(n), x: d, h: n >= 20 ? 'Tengok angka puluh dahulu.' : 'Kira dari 1 perlahan-lahan.', w: `${malay(n)} ditulis ${n}.` })
    : mk({ kind: 'mcq', l, v: { t: 'letter', s: String(n) }, q: 'Nombor apakah ini?', a: malay(n), x: d.map((x) => malay(+x)), h: n >= 20 ? 'Tengok angka puluh dahulu.' : 'Kira dari 1 perlahan-lahan.', w: `${n} disebut “${malay(n)}”.` })
}
const count: G = (r, l) => {
  const n = int(r, l === 1 ? 2 : l * 4, [0, 9, 14, 20, 25, 30][l]), e = pick(r, OBJ)
  return mk({ kind: 'mcq', l, v: { t: 'count', e, n }, q: 'Ada berapa semuanya?', a: String(n), x: near(r, n, nx(l), 1, 1), h: 'Kira satu baris penuh dahulu. Satu baris ada lima.', w: n > 5 ? `${Math.floor(n / 5)} baris lima${n % 5 ? ` dan ${n % 5} lagi` : ''}. Jumlah ${n}.` : `Kira satu-satu: ${Array.from({ length: n }, (_, i) => i + 1).join(', ')}.` })
}
function seqOf(r: Rng, l: number) {
  const step = l === 1 ? 1 : l === 2 ? pick(r, [1, 2]) : l === 3 ? pick(r, [2, 5, 10]) : pick(r, [3, 4, 5, 10, -1, -2])
  const len = 5, start = step > 0 ? (step >= 5 ? step * int(r, 1, 4) : int(r, 1, Math.max(5, MAXN[l] - step * len))) : int(r, 15, 50)
  return { step, s: Array.from({ length: len }, (_, i) => start + i * step) }
}
const sequence: G = (r, l) => {
  const { step, s } = seqOf(r, l), k = int(r, 1, 4)
  return mk({ kind: 'mcq', l, q: 'Nombor apa yang hilang?', say: 'Nombor apa yang hilang dalam susunan ini?', v: { t: 'letter', s: s.map((n, i) => (i === k ? '?' : n)).join('  ') }, a: String(s[k]), x: near(r, s[k], nx(l)), h: `Setiap langkah ${step > 0 ? 'tambah' : 'tolak'} ${Math.abs(step)}.`, w: `${s[k - 1]} ${step > 0 ? '+' : '−'} ${Math.abs(step)} = ${s[k]}.` })
}
const missing: G = (r, l) => {
  const { step, s } = seqOf(r, l), k = int(r, 1, 3)
  return mk({ kind: 'arrange', mode: 'list', l, q: 'Detektif! Nombor mana yang hilang?', tiles: [String(s[k])], fixed: s.map((n, i) => (i === k ? '' : String(n))), decoy: near(r, s[k], 3), h: `Tengok beza dua nombor: ${Math.abs(step)}.`, w: `Polanya ${step > 0 ? 'tambah' : 'tolak'} ${Math.abs(step)}. Jadi nombor hilang ialah ${s[k]}.`, ask: { q: `Bagaimana Amna tahu jawapannya ${s[k]}?`, a: `Setiap kali ${step > 0 ? 'tambah' : 'tolak'} ${Math.abs(step)}`, x: [`Setiap kali ${step > 0 ? 'tambah' : 'tolak'} ${Math.abs(step) + 1}`, 'Saya teka sahaja'], w: `Pola nombor itu ${step > 0 ? 'bertambah' : 'berkurang'} ${Math.abs(step)} setiap kali.` } })
}
const arrangeNumbers: G = (r, l) => {
  const n = Math.min(6, 3 + Math.ceil(l / 2)), s = new Set<number>()
  while (s.size < n) s.add(int(r, 1, MAXN[l]))
  const desc = l >= 2 && r() < 0.4, t = [...s].sort((a, b) => (desc ? b - a : a - b))
  return mk({ kind: 'arrange', mode: 'list', l, q: desc ? 'Susun dari besar ke kecil.' : 'Susun dari kecil ke besar.', tiles: t.map(String), h: `Nombor paling ${desc ? 'besar' : 'kecil'} ialah ${t[0]}.`, w: t.join(desc ? ' > ' : ' < ') + '.' })
}
const compare: G = (r, l) => {
  const a = int(r, 1, MAXN[l]); let b = a
  while (b === a) b = Math.min(100, Math.max(0, a + int(r, -12, 12)))
  const big = r() < 0.5, c = new Set([a, b]); while (c.size < 3) c.add(int(r, 0, MAXN[l]))
  const s = [...c], ans = big ? Math.max(...s) : Math.min(...s)
  return mk({ kind: 'mcq', l, q: big ? 'Nombor mana paling besar?' : 'Nombor mana paling kecil?', a: String(ans), x: s.filter((n) => n !== ans).map(String), h: 'Banding angka puluh dahulu, kemudian angka sa.', w: `Dalam kumpulan ini, ${ans} paling ${big ? 'besar' : 'kecil'}.` })
}
function sumPair(r: Rng, l: number) {
  const max = [0, 10, 18, 30, 50, 100][l], plus = r() < 0.5
  if (plus) { const c = int(r, l === 1 ? 3 : 8, max), a = int(r, 1, c - 1); return { a, b: c - a, op: '+' as const, c } }
  const a = int(r, l === 1 ? 3 : 8, max), b = int(r, 1, a - 1)
  return { a, b, op: '−' as const, c: a - b }
}
function steps(a: number, b: number, op: string, c: number): string {
  if (op === '+') {
    if (a < 10 && a + b > 10 && b < 10) { const k = 10 - a; return `${a} + ${k} = 10. Kemudian 10 + ${b - k} = ${c}.` }
    if (b >= 10) return `${a} + ${Math.floor(b / 10) * 10} = ${a + Math.floor(b / 10) * 10}.${b % 10 ? ` Tambah ${b % 10} lagi = ${c}.` : ''}`
    return `Mula dari ${a}, kira ke depan ${b} langkah: ${c}.`
  }
  if (b >= 10) return `${a} − ${Math.floor(b / 10) * 10} = ${a - Math.floor(b / 10) * 10}.${b % 10 ? ` Tolak ${b % 10} lagi = ${c}.` : ''}`
  return `Mula dari ${a}, kira ke belakang ${b} langkah: ${c}.`
}
const addsub: G = (r, l) => {
  const { a, b, op, c } = sumPair(r, l)
  return mk({ kind: 'mcq', l, q: `${a} ${op} ${b} = ?`, v: a + b <= 20 ? { t: 'op', a, b, op, e: pick(r, OBJ) } : undefined, a: String(c), x: near(r, c, nx(l)), h: op === '+' ? `Simpan ${Math.max(a, b)} dalam kepala, kemudian tambah ${Math.min(a, b)}.` : `Simpan ${a} dalam kepala, kemudian kira ke belakang ${b}.`, w: steps(a, b, op, c) })
}
const muldiv: G = (r, l) => {
  const g = int(r, 2, Math.min(5, l + 2)), k = int(r, 2, [0, 3, 4, 5, 6, 9][l]), e = pick(r, OBJ), t = g * k
  return r() < 0.5
    ? mk({ kind: 'mcq', l, v: t <= 30 ? { t: 'count', e, n: t, group: k } : undefined, q: `${g} kumpulan, setiap satu ada ${k}. Jumlahnya?`, a: String(t), x: near(r, t, nx(l), 1, 1), h: Array(g).fill(k).join(' + '), w: `${Array(g).fill(k).join(' + ')} = ${t}. Kita tulis ${g} × ${k} = ${t}.` })
    : mk({ kind: 'mcq', l, v: t <= 30 ? { t: 'count', e, n: t } : undefined, q: `${t} ${e} dibahagi sama kepada ${g} orang. Seorang dapat berapa?`, a: String(k), x: near(r, k, nx(l), 1, 1), h: 'Beri satu-satu kepada setiap orang sampai habis.', w: `${t} ÷ ${g} = ${k}, sebab ${g} × ${k} = ${t}.` })
}
const table: G = (r, l) => {
  const t = pick(r, [[2], [2, 10], [2, 5, 10], [2, 3, 4, 5, 10], [3, 4, 6, 7, 8, 9]][l - 1]), n = int(r, 1, 9), c = t * n
  return mk({ kind: 'mcq', l, q: `${n} × ${t} = ?`, v: c <= 30 ? { t: 'count', e: '⭐', n: c, group: t } : undefined, a: String(c), x: near(r, n, nx(l), 1, 1).map((x) => String(+x * t)), h: `Kira lompat ${t}: ${Array.from({ length: Math.min(n, 4) }, (_, i) => t * (i + 1)).join(', ')}…`, w: `${n} kumpulan ${t}: ${Array.from({ length: n }, (_, i) => t * (i + 1)).join(', ')}.` })
}
const money: G = (r, l) => {
  if (l <= 2 || r() < 0.4) {
    const pool = l === 1 ? ['RM1', 'RM5'] : l === 2 ? ['RM1', 'RM5', 'RM10'] : l === 3 ? ['10 sen', '20 sen', '50 sen'] : ['RM1', 'RM5', 'RM10', 'RM20']
    const items = Array.from({ length: int(r, 2, Math.min(4, l + 2)) }, () => pick(r, pool)), sen = pool[0].includes('sen')
    const vals = items.map((i) => parseInt(i.replace('RM', ''))), t = vals.reduce((a, b) => a + b), f = (n: number) => (!sen ? `RM${n}` : n >= 100 ? `RM${(n / 100).toFixed(2)}` : `${n} sen`)
    return mk({ kind: 'mcq', l, v: { t: 'money', items }, q: 'Berapa jumlah wang ini?', a: f(t), x: near(r, t, nx(l), sen ? 10 : 1, 1).map((n) => f(+n)), h: 'Mula dengan nilai yang paling besar.', w: `${items.join(' + ')} = ${f(t)}.` })
  }
  const pay = pick(r, l === 3 ? [5, 10] : [10, 20, 50]), cost = int(r, 1, pay - 1), e = pick(r, ['🧸', '📖', '🎂', '🎒'])
  return mk({ kind: 'mcq', l, e, q: `Harga RM${cost}. Amna bayar RM${pay}. Baki berapa?`, a: `RM${pay - cost}`, x: near(r, pay - cost, nx(l), 1, 0).map((n) => 'RM' + n), h: `${pay} tolak ${cost}.`, w: `RM${pay} − RM${cost} = RM${pay - cost}.` })
}
export const clockText = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`
const clock: G = (r, l) => {
  const mins = l === 1 ? [0] : l === 2 ? [0, 30] : l === 3 ? [0, 15, 30, 45] : Array.from({ length: 12 }, (_, i) => i * 5)
  const h = int(r, 1, 12), m = pick(r, mins), a = clockText(h, m), x = new Set<string>([clockText((h % 12) + 1, m), m ? clockText(h, 0) : clockText(((h + 10) % 12) + 1, 0)])
  while (x.size < nx(l)) { const t = clockText(int(r, 1, 12), pick(r, mins)); if (t !== a) x.add(t) }
  return mk({ kind: 'mcq', l, v: { t: 'clock', h, m }, q: 'Pukul berapa sekarang?', a, x: [...x].filter((t) => t !== a).slice(0, nx(l)), h: 'Jarum pendek tunjuk jam. Jarum panjang tunjuk minit.', w: m === 0 ? `Jarum pendek di ${h}, jarum panjang di 12. Pukul ${h}.` : `Jarum pendek sudah melepasi ${h}. Jarum panjang di ${m / 5}, iaitu ${m} minit.` })
}
const measure: G = (r, l) => {
  const names = shuffle(r, [['✏️', 'pensel'], ['🐍', 'ular'], ['🪱', 'cacing'], ['🎀', 'reben']]).slice(0, 3), v = new Set<number>()
  while (v.size < 3) v.add(int(r, 2, 4 + l * 2))
  const items = names.map((n, i) => [n[0], [...v][i]] as [string, number]), nm = (e: string) => e + ' ' + names.find((n) => n[0] === e)![1], s = [...items].sort((a, b) => a[1] - b[1])
  if (l >= 3) { const d = s[2][1] - s[0][1]; return mk({ kind: 'mcq', l, v: { t: 'bars', items }, q: `${nm(s[2][0])} lebih panjang daripada ${nm(s[0][0])}. Berapa petak lebih?`, a: String(d), x: near(r, d, nx(l), 1, 1), h: 'Kira petak yang lebih sahaja.', w: `${s[2][1]} − ${s[0][1]} = ${d} petak.` }) }
  const long = r() < 0.5, a = long ? s[2][0] : s[0][0]
  return mk({ kind: 'mcq', l, v: { t: 'bars', items }, q: long ? 'Mana paling panjang?' : 'Mana paling pendek?', a: nm(a), x: items.filter((i) => i[0] !== a).map((i) => nm(i[0])), h: 'Kira petak setiap satu.', w: items.map((i) => `${nm(i[0])}: ${i[1]} petak`).join(', ') + '.' })
}
const SHAPES: [ShapeName, number, number][] = [['bulatan', 0, 1], ['segi tiga', 3, 1], ['segi empat sama', 4, 1], ['segi empat tepat', 4, 2], ['bujur', 0, 2], ['bintang', 10, 2], ['pentagon', 5, 3], ['heksagon', 6, 4]]
const shape: G = (r, l) => {
  const pool = SHAPES.filter((s) => s[2] <= l + 1), s = pick(r, pool)
  if (l >= 2 && r() < 0.5 && s[0] !== 'bintang') return mk({ kind: 'mcq', l, v: { t: 'shape', name: s[0] }, q: 'Bentuk ini ada berapa sisi lurus?', a: String(s[1]), x: near(r, s[1], nx(l)), h: 'Sentuh setiap garisan lurus sambil mengira.', w: s[1] ? `${s[0]} ada ${s[1]} sisi lurus.` : `${s[0]} melengkung. Tiada sisi lurus.` })
  return mk({ kind: 'mcq', l, v: { t: 'shape', name: s[0] }, q: 'Apa nama bentuk ini?', a: s[0], x: others(r, pool.map((p) => p[0]), [s[0]], nx(l)), h: s[1] ? 'Kira bucunya.' : 'Bentuk ini tiada bucu.', w: `Ini ${s[0]}.` })
}
const problem: G = (r, l) => {
  const { a, b, op, c } = sumPair(r, l), n = pick(r, ['Amna', 'Ali', 'Mei Ling', 'Devi']), [e, o] = pick(r, [['🍎', 'epal'], ['🍪', 'biskut'], ['⭐', 'pelekat'], ['🎈', 'belon']])
  const q = op === '+' ? pick(r, [`${n} ada ${a} ${o}. Ibu beri ${b} lagi. Berapa semuanya?`, `Ada ${a} ${o} merah dan ${b} ${o} biru. Berapa jumlahnya?`]) : pick(r, [`${n} ada ${a} ${o}. ${b} diberi kepada kawan. Tinggal berapa?`, `Ada ${a} ${o} di meja. ${b} sudah diambil. Berapa lagi?`])
  return mk({ kind: 'mcq', l, e, q, v: a + b <= 20 ? { t: 'op', a, b, op, e } : undefined, a: String(c), x: near(r, c, nx(l)), h: op === '+' ? 'Jadi makin banyak. Kita tambah.' : 'Jadi makin sikit. Kita tolak.', w: `${a} ${op} ${b} = ${c}.` })
}
const mystery: G = (r, l) => {
  const max = [0, 10, 20, 50, 100, 100][l]
  for (;;) {
    const n = int(r, 2, max), lo = Math.max(0, n - int(r, 1, 4)), hi = n + int(r, 1, 4), even = n % 2 === 0
    const ok = Array.from({ length: hi - lo - 1 }, (_, i) => lo + 1 + i).filter((x) => (x % 2 === 0) === even)
    if (ok.length !== 1) continue
    const x = [n - 1, n + 1, lo - 1, hi + 1].filter((v) => v > 0).map(String)
    return mk({ kind: 'clue', l, q: 'Apa nombor rahsia?', clues: [`Saya lebih besar daripada ${lo}.`, `Saya lebih kecil daripada ${hi}.`, even ? 'Saya nombor genap.' : 'Saya nombor ganjil.'], a: String(n), x: x.slice(0, 3), h: `Tulis nombor antara ${lo} dengan ${hi}.`, w: `Antara ${lo} dengan ${hi}, nombor ${even ? 'genap' : 'ganjil'} hanya ${n}.` })
  }
}
const voiceCount: G = (r, l) => {
  const n = int(r, 1, [0, 5, 10, 15, 20, 20][l]), e = pick(r, OBJ), x = near(r, n, 2, 1, 1)
  return mk({ kind: 'voice', l, v: { t: 'count', e, n }, q: 'Ada berapa? Sebut nombornya.', a: malay(n), alt: [String(n)], x: x.map((i) => malay(+i)), h: 'Kira satu-satu sambil menunjuk.', w: `Ada ${n}: ${malay(n)}.` })
}
const dragQty: G = (r, l) => {
  const s = others(r, Array.from({ length: l === 1 ? 6 : 10 }, (_, i) => i + 1), [], Math.min(5, 2 + l)), e = pick(r, OBJ)
  return mk({ kind: 'sort', l, q: 'Padankan nombor dengan jumlah objek.', bins: s.map((n) => e.repeat(n)), items: shuffle(r, s.map((n, i) => [String(n), i])), h: 'Kira objek dalam setiap kotak.', w: 'Setiap nombor memberitahu jumlah objek.' })
}

// ---------- Seni ----------
const PAT = [['🔴', '🔵', '🟡', '🟢'], ['⭐', '🌙', '☀️', '☁️'], ['🌸', '🍀', '🦋', '🐞'], ['🔺', '🟦', '⚪', '🔶']]
function patternOf(r: Rng, l: number) {
  const s = shuffle(r, pick(r, PAT)), [A, B, C] = s
  const unit = pick(r, l === 1 ? [[A, B]] : l === 2 ? [[A, B, C], [A, A, B]] : [[A, A, B, B], [A, B, B], [A, B, C], [A, B, A, C]])
  return { s, unit, at: (i: number) => unit[i % unit.length] }
}
const pattern: G = (r, l) => {
  const { s, unit, at } = patternOf(r, l), n = unit.length * 2 + int(r, 0, unit.length - 1)
  return mk({ kind: 'mcq', l, v: { t: 'letter', s: Array.from({ length: n }, (_, i) => at(i)).join(' ') + ' ❓' }, q: 'Apa seterusnya dalam corak ini?', a: at(n), x: s.filter((c) => c !== at(n)).slice(0, nx(l)), h: `Corak ini berulang: ${unit.join(' ')}`, w: `Kumpulan ${unit.join(' ')} berulang-ulang.` })
}
const arrangePattern: G = (r, l) => {
  const { s, unit, at } = patternOf(r, l), n = unit.length * 2, k = Math.min(3, unit.length)
  const ans = Array.from({ length: k }, (_, i) => at(n + i))
  return mk({ kind: 'arrange', mode: 'list', l, q: 'Sambung corak ini.', tiles: ans, fixed: [...Array.from({ length: n }, (_, i) => at(i)), ...Array(k).fill('')], decoy: s.filter((c) => !ans.includes(c)).slice(0, 1), h: `Corak berulang: ${unit.join(' ')}`, w: `Kumpulan ${unit.join(' ')} berulang-ulang.` })
}

// ---------- Memori ----------
export const cardsFor = (l: number) => [4, 8, 12, 16, 16][Math.min(5, Math.max(1, l)) - 1]
const mem = (q: string, f: (r: Rng, n: number, l: number) => [string, string][], lang?: Lang): G => (r, l) => mk({ kind: 'memory', l, lang, q, pairs: f(r, cardsFor(l) / 2, l), w: lang === 'en' ? 'Great memory!' : 'Ingatan Amna makin kuat!' })
const MEM: Record<string, G> = {
  memCase: mem('Cari pasangan huruf besar dan kecil.', (r, n) => others(r, ABC, [], n).map((c) => [c, c.toLowerCase()])),
  memPicMs: mem('Cari pasangan gambar dan perkataan.', (r, n, l) => others(r, W.filter((w) => w.l <= l + 1), [], n).map((w) => [w.e, w.ms])),
  memPicEn: mem('Match the picture and the word.', (r, n, l) => others(r, W.filter((w) => w.l <= l + 1), [], n).map((w) => [w.e, w.en]), 'en'),
  memBmEn: mem('Match Malay and English.', (r, n, l) => others(r, W.filter((w) => w.l <= l + 1), [], n).map((w) => [w.ms, w.en]), 'en'),
  memQty: mem('Cari pasangan nombor dan kuantiti.', (r, n) => { const e = pick(r, OBJ); return others(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], [], n).map((k) => [String(k), e.repeat(k)]) }),
  memMath: mem('Cari pasangan soalan dan jawapan.', (r, n, l) => {
    const seen = new Set<number>(), out: [string, string][] = []
    while (out.length < n) { const s = sumPair(r, Math.max(l, n > 7 ? 3 : 1)); if (!seen.has(s.c)) { seen.add(s.c); out.push([`${s.a} ${s.op} ${s.b}`, String(s.c)]) } }
    return out
  }),
}

export const GENS: Record<string, G> = {
  letterCase: letterCase('ms'), letterCaseEn: letterCase('en'), firstLetterMs: firstLetter('ms'), firstLetterEn: firstLetter('en'),
  pictureWordMs: pictureWord('ms'), pictureWordEn: pictureWord('en'), spellMs: spell('ms'), spellEn: spell('en'), syllable, syllableCount, listenEn,
  voiceMs: voice('ms'), voiceEn: voice('en'), voiceAnimalEn: voice('en', 'haiwan'), dragWordMs: dragWord('ms'), dragWordEn: dragWord('en'), dragCase,
  number, count, sequence, missing, arrangeNumbers, compare, addsub, muldiv, table, money, clock, measure, shape, problem, mystery, voiceCount, dragQty,
  pattern, arrangePattern, ...MEM,
}

/** Jana n pusingan unik. ID dibentuk daripada kandungan supaya soalan berulang boleh dikesan. */
export function generate(name: string, topic: string, r: Rng, level: number, n: number, avoid: ReadonlySet<string> = new Set()): Round[] {
  const g = GENS[name]
  if (!g) throw new Error(`Penjana tidak dikenali: ${name}`)
  const out: Round[] = [], ids = new Set<string>()
  for (let i = 0; out.length < n && i < n * 40; i++) {
    topicNow = topic
    const q = g(r, Math.min(5, Math.max(1, level)))
    q.id = `${name}:${roundKey(q)}`
    if (ids.has(q.id) || (i < n * 20 && avoid.has(q.id))) continue
    ids.add(q.id); out.push(q)
  }
  return out
}
function roundKey(q: Round): string {
  const o = q as unknown as Record<string, unknown>
  return [q.q, q.e, JSON.stringify(q.v), o.a, JSON.stringify(o.tiles), JSON.stringify(o.pairs), JSON.stringify(o.items)].filter(Boolean).join('|')
}
