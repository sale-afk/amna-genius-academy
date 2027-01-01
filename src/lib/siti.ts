import type { Lang, Mcq, Word } from '../content/types'
import wordsJson from '../../content/words.json'
import { TOPICS, moduleOf } from '../content'
import { malay } from '../content/generators'
import { clean, similarity } from './match'
import { moduleMastery, suggestions, type Profile } from './game'
import { MODULES, TOPIC } from '../content'

/**
 * Cik Siti ialah pembantu berasaskan peraturan dan bank soalan. Ia berjalan pada peranti,
 * tidak menghantar perbualan ke mana-mana, dan hanya menjawab kandungan pendidikan yang telah disediakan.
 */
export interface Say { text: string; lang?: Lang }
export interface Reply { parts: Say[]; chips?: string[]; topic?: string }
const WORDS = wordsJson as Word[]
const WARNA: [string, string][] = [['merah', 'red'], ['biru', 'blue'], ['kuning', 'yellow'], ['hijau', 'green'], ['putih', 'white'], ['hitam', 'black'], ['ungu', 'purple'], ['jingga', 'orange'], ['besar', 'big'], ['kecil', 'small'], ['ibu', 'mother'], ['ayah', 'father'], ['sekolah', 'school'], ['air', 'water'], ['makan', 'eat'], ['tidur', 'sleep'], ['lari', 'run'], ['gembira', 'happy'], ['sedih', 'sad'], ['kawan', 'friend'], ['cikgu', 'teacher']]
const DICT = new Map<string, { ms: string; en: string; e?: string; syl?: string[] }>()
for (const [ms, en] of WARNA) { DICT.set(ms, { ms, en }); DICT.set(en, { ms, en }) }
for (const w of WORDS) { DICT.set(clean(w.ms), w); DICT.set(w.en, w) }

const SAFETY = /(pukul saya|cubit|sentuh (saya|badan)|pegang (saya|badan)|dera|takut balik|sakit hati|nak mati|bunuh|hurt me|touch(ed)? me|buli|bully|lari dari rumah)/
const SAD = /(sedih|takut|menangis|marah|risau|penat|sad|scared|angry)/
const PRIVATE = /(alamat|nombor telefon|no telefon|kata laluan|password|di mana rumah|phone number|address)/
const STOP = new Set('apa apakah ialah itu ini yang dan di ke dari kenapa mengapa bagaimana macam mana siapa bila berapa adakah saya kamu awak cik siti nak tahu tentang boleh tolong terangkan cerita ajar kita untuk dengan ada satu tidak buat patut is the a an what why how who when where tell me about of to do we i you'.split(' '))

function calc(s: string): Reply | null {
  const m = s.replace(/tambah|campur|plus/g, '+').replace(/tolak|minus/g, '-').replace(/darab|kali|times|×/g, '*').replace(/bahagi|divided by|÷/g, '/').replace(/−/g, '-').replace(/(\d)\s*x\s*(\d)/g, '$1*$2').match(/(\d{1,3})\s*([+\-*/])\s*(\d{1,3})/)
  if (!m) return null
  const a = +m[1], b = +m[3], op = m[2]
  if (op === '+') return { parts: [{ text: `Jom fikir! Simpan ${Math.max(a, b)} dalam kepala. Tambah ${Math.min(a, b)} lagi.` }, { text: `${a} + ${b} = ${a + b}` }] }
  if (op === '-') return a >= b ? { parts: [{ text: `Mula dari ${a}. Kira ke belakang ${b} langkah.` }, { text: `${a} − ${b} = ${a - b}` }] } : { parts: [{ text: `${a} lebih kecil daripada ${b}. Kita akan belajar tolak begini apabila besar nanti. Cuba ${b} − ${a} dahulu!` }] }
  if (op === '*') return { parts: [{ text: `${a} × ${b} bermaksud ${a} kumpulan, setiap satu ada ${b}.` }, { text: `${a} × ${b} = ${a * b}` }] }
  if (b === 0) return { parts: [{ text: 'Kita tidak boleh membahagi kepada kosong orang. Tiada sesiapa untuk menerimanya!' }] }
  return { parts: [{ text: `Bahagi ${a} benda sama banyak kepada ${b} orang.` }, { text: `${a} ÷ ${b} = ${Math.floor(a / b)}${a % b ? `, baki ${a % b}` : ''}` }] }
}
function lookup(w: string) {
  const k = clean(w)
  return DICT.get(k) ?? [...DICT.entries()].map(([d, v]) => ({ v, s: similarity(d, k) })).filter((x) => x.s >= 0.75).sort((a, b) => b.s - a.s)[0]?.v
}
/** Cari dalam bank soalan: fakta yang telah ditulis dan disemak dalam kandungan aplikasi. */
function knowledge(s: string): Reply | null {
  const keys = clean(s).split(' ').filter((w) => w.length > 2 && !STOP.has(w))
  if (!keys.length) return null
  let best: { q: Mcq; s: number } | null = null
  for (const t of TOPICS) for (const q of t.bank) {
    if (q.kind !== 'mcq' || !q.w || moduleOf(q.topic).id === 'en' || ['bm.baca', 'bm.faham'].includes(q.topic)) continue
    const text = clean(`${q.q} ${q.a}`).split(' '), why = clean(q.w).split(' ')
    const score = keys.reduce((n, k) => n + (text.includes(k) ? 2 : why.includes(k) ? 1 : 0), 0) / keys.length + (/(kenapa|mengapa|why)/.test(s) && /^kenapa/i.test(q.q) ? 0.5 : 0)
    if (score > (best?.s ?? 0)) best = { q, s: score }
  }
  return best && best.s >= 1 ? { parts: [{ text: best.q.w! }, { text: `Cuba Amna fikir: ${best.q.q}` }], topic: best.q.topic, chips: ['Kenapa batu tenggelam?', 'Eja kucing'] } : null
}
export const CHIPS = ['Eja gajah', 'Apa maksud butterfly?', '7 + 5', 'Kenapa kita tidur?', 'Macam mana kemajuan saya?', 'Beri saya cabaran']

export function reply(input: string, p: Profile, now: number): Reply {
  const s = input.toLowerCase().trim(), name = p.name
  if (!s) return { parts: [{ text: `Ya ${name}, Cik Siti dengar.` }], chips: CHIPS }
  if (SAFETY.test(s)) return { parts: [{ text: `${name}, terima kasih kerana berani bercerita. Itu bukan salah ${name}.` }, { text: 'Beritahu ibu, ayah atau cikgu yang dipercayai sekarang juga. Talian Kasih 15999 juga sedia membantu.' }] }
  if (PRIVATE.test(s)) return { parts: [{ text: 'Maklumat peribadi seperti alamat dan nombor telefon kita simpan. Hanya kongsi dengan kebenaran ibu atau ayah.' }] }
  if (/(kemajuan|prestasi|berapa bintang|progress|how am i)/.test(s)) {
    const top = [...MODULES].sort((a, b) => moduleMastery(p, b.id) - moduleMastery(p, a.id))[0], tip = suggestions(p, now, 1)[0]
    return { parts: [{ text: `${name} sudah kumpul ${p.starsTotal} bintang!` }, { text: p.starsTotal ? `Paling kuat: ${top.name}. Seterusnya, jom cuba ${TOPIC[tip.topic].name}.` : 'Jom mula dengan satu permainan hari ini!' }], topic: tip?.topic }
  }
  if (/(cabaran|challenge|bosan|nak main|main apa)/.test(s)) { const tip = suggestions(p, now, 1)[0]; return { parts: [{ text: `Jom cuba ${TOPIC[tip.topic].name}! ${name} pasti boleh.` }], topic: tip.topic } }
  const sp = s.match(/(?:eja(?:kan)?|spell|ejaan)\s+(?:perkataan\s+)?([a-zà-ÿ-]+)/)
  if (sp) {
    const w = lookup(sp[1]), en = /spell/.test(s) || (w && clean(w.en) === clean(sp[1]))
    if (!w) return { parts: [{ text: `Perkataan “${sp[1]}” belum ada dalam buku Cik Siti. Cuba sebut perlahan-lahan dan dengar setiap bunyi, atau tanya ibu dan ayah.` }] }
    const word = en ? w.en : w.ms
    return { parts: [{ text: word.toUpperCase().split('').join(' - '), lang: en ? 'en' : 'ms' }, { text: en ? `${w.en} = ${w.ms}` : w.syl ? `Suku kata: ${w.syl.join(' + ')}. ${w.ms}!` : `${w.ms}!` }], chips: [`Apa maksud ${word}?`, 'Eja pisang', 'Spell rabbit'] }
  }
  const c = calc(s)
  if (c) return { ...c, chips: ['8 - 3', '4 x 2', '15 + 6'] }
  const tr = s.match(/(?:maksud|sebut|dalam bahasa inggeris|in english|in malay|how do you say|meaning of|apa itu)\s+(?:perkataan\s+)?([a-z-]+)/) ?? s.match(/^([a-z-]+)\s+(?:dalam|in)\s+(?:bahasa\s+)?(?:inggeris|english|malay|melayu)/)
  const w = tr && lookup(tr[1])
  if (w) return { parts: [{ text: `${w.e ?? '💬'} Bahasa Melayu: ${w.ms}.` }, { text: w.en, lang: 'en' }], chips: [`Eja ${w.ms}`, `Spell ${w.en}`] }
  const num = s.match(/^(?:sebut |nombor )?(\d{1,3})$/)
  if (num && +num[1] <= 100) return { parts: [{ text: `${num[1]} disebut “${malay(+num[1])}”.` }] }
  const k = knowledge(s)
  if (k) return k
  if (SAD.test(s)) return { parts: [{ text: `Cik Siti faham. Semua perasaan itu biasa, ${name}.` }, { text: 'Tarik nafas… satu, dua, tiga. Hembus. Kemudian cerita kepada ibu atau ayah, ya.' }] }
  if (/(hai|hello|assalamualaikum|selamat|hi\b)/.test(s)) return { parts: [{ text: /assalam/.test(s) ? `Waalaikumussalam ${name}!` : `Hai ${name}!` }, { text: 'Nak belajar apa hari ini?' }], chips: CHIPS }
  if (/(terima kasih|thank)/.test(s)) return { parts: [{ text: `Sama-sama, ${name}! Sopannya.` }] }
  if (/(siapa (awak|cik siti|kamu)|who are you)/.test(s)) return { parts: [{ text: 'Saya Cik Siti, guru dalam aplikasi ini. Saya boleh membantu mengeja, mengira dan belajar.' }], chips: CHIPS }
  const one = lookup(s)
  if (one) return { parts: [{ text: `${one.e ?? '💬'} ${one.ms}` }, { text: one.en, lang: 'en' }], chips: [`Eja ${one.ms}`] }
  return { parts: [{ text: 'Soalan yang bagus! Cik Siti belum tahu jawapannya. Jom tanya ibu, ayah atau cikgu.' }, { text: 'Cik Siti boleh bantu mengeja, mengira, maksud perkataan dan sains.' }], chips: CHIPS }
}

// ---------- Ayat motivasi ----------
const P = {
  first: ['Wah, pandainya {n}!', 'Hebat! Betul sekali!', 'Bagus {n}! Teruskan!', 'Cemerlang! {n} fikir dengan baik.'],
  hinted: ['Bagus! {n} tidak putus asa.', 'Betul! Petunjuk tadi membantu, kan?', 'Syabas! {n} cuba sampai berjaya.'],
  guided: ['Tak mengapa, sekarang {n} sudah tahu caranya.', 'Kita belajar bersama. Nanti cuba soalan serupa, ya!'],
  miss: ['Tak mengapa, kita cuba sekali lagi.', 'Hampir! Cuba fikir semula.', 'Belum lagi. {n} boleh!'],
  build: ['Hebat! {n} dah jadi jurutera kecil!', 'Binaan yang kukuh!'],
}
const E = {
  first: ['Wow, well done, {n}!', 'Excellent!', 'Great thinking, {n}!'], hinted: ['Good job! You did not give up.', 'Yes! The clue helped.'], guided: ['It is okay. Now you know how.', 'We learn together. Try another one soon!'], miss: ['It is okay. Try again!', 'Almost! Think once more.'], build: ['Great building, little engineer!'],
}
export const phrase = (k: keyof typeof P, name: string, lang: Lang = 'ms') => { const a = (lang === 'en' ? E : P)[k]; return a[Math.floor(Math.random() * a.length)].replace('{n}', name) }
