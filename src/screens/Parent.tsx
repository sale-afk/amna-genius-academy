import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { GAME, MODULE, MODULES, TOPIC, TOPICS } from '../content'
import type { Game } from '../content/types'
import { LEVELS, accuracy, band, mastery } from '../lib/adaptive'
import { moduleMastery, suggestions } from '../lib/game'
import { byKey, range, shift, totals, within, type Log, type Period } from '../lib/report'
import { fmtDate, fmtDur, fmtTime } from '../lib/time'
import { canListen, canSpeak, speak, voiceFor } from '../lib/audio'
import { logsOf, persistent } from '../lib/db'
import { hashPin, newSalt } from '../lib/pin'
import { addProfile, deleteProfile, saveProfile, setSettings, useProfile, useStore } from '../lib/store'
import { saveFile } from '../lib/files'

const PERIODS: [Period, string][] = [['day', 'Harian'], ['week', 'Mingguan'], ['month', 'Bulanan'], ['year', 'Tahunan']]
const BAND = { baru: 'Mengumpul data (bawah 10 soalan)', asas: 'Latihan asas dan bimbingan', pengukuhan: 'Latihan pengukuhan', cabaran: 'Cabaran tambahan', mahir: 'Mahir: naik tahap selepas dua sesi 90%' }
const btn = 'min-h-11 rounded-xl border border-[#cfc4e6] bg-white px-4 font-bold disabled:opacity-50', act = 'min-h-11 rounded-xl bg-graped px-4 font-bold text-white disabled:opacity-50'

// ---------- PIN ----------
export function PinPad({ title, onDone, onCancel, error }: { title: string; onDone: (p: string) => void; onCancel?: () => void; error?: string }) {
  const [v, setV] = useState('')
  const push = (d: string) => { if (v.length >= 4) return; const n = v + d; setV(n); if (n.length === 4) setTimeout(() => { onDone(n); setV('') }, 120) }
  useEffect(() => { const k = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) push(e.key); if (e.key === 'Backspace') setV((x) => x.slice(0, -1)) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
  return (
    <div className="panel mx-auto w-full max-w-[360px] space-y-4 p-6 text-center" role="dialog" aria-label={title}>
      <h2 className="text-2xl">{title}</h2><p className="text-4xl tracking-[.4em]" aria-label={`${v.length} digit`}>{'●'.repeat(v.length)}{'○'.repeat(4 - v.length)}</p>{error && <p role="alert" className="font-bold text-[#b3261e]">{error}</p>}
      <div className="grid grid-cols-3 gap-2">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((d, i) => d ? <button key={i} type="button" data-pin={d} className="b3 !text-2xl" aria-label={d === '⌫' ? 'Padam' : d} onClick={() => (d === '⌫' ? setV(v.slice(0, -1)) : push(d))}>{d}</button> : <span key={i} />)}</div>
      {onCancel && <button type="button" className="min-h-11 font-bold underline" onClick={onCancel}>Kembali</button>}
    </div>
  )
}
export function PinGate({ onOk, onCancel }: { onOk: () => void; onCancel?: () => void }) {
  const { settings } = useStore(), [first, setFirst] = useState(''), [err, setErr] = useState(''), fails = useRef(0), until = useRef(0), [reset, setReset] = useState(false), [q] = useState(() => [12 + Math.floor(Math.random() * 8), 13 + Math.floor(Math.random() * 7)]), [ans, setAns] = useState('')
  const check = async (p: string) => {
    if (Date.now() < until.current) return setErr(`Cuba lagi dalam ${Math.ceil((until.current - Date.now()) / 1000)} saat.`)
    if ((await hashPin(p, settings.salt)) === settings.pin) return onOk()
    fails.current++; if (fails.current >= 5) { until.current = Date.now() + 30000; fails.current = 0; setErr('Terlalu banyak cubaan. Tunggu 30 saat.') } else setErr('PIN tidak betul.')
  }
  const create = async (p: string) => { if (!first) { setFirst(p); setErr(''); return } if (p !== first) { setFirst(''); setErr('PIN tidak sama. Cuba semula.'); return } const salt = newSalt(); setSettings({ salt, pin: await hashPin(p, salt) }); onOk() }
  if (reset) return <form className="panel mx-auto max-w-[360px] space-y-4 p-6 text-center" onSubmit={(e) => { e.preventDefault(); if (Date.now() < until.current) return setErr('Tunggu 30 saat.'); if (+ans === q[0] * q[1]) { setSettings({ pin: '', salt: '' }); setReset(false); setErr('') } else { setErr('Jawapan tidak betul.'); until.current = Date.now() + 30000 } }}><h2 className="text-2xl">Tetapkan semula PIN</h2><label className="block">Untuk ibu bapa: {q[0]} × {q[1]} = ?<input id="semak" inputMode="numeric" autoComplete="off" value={ans} onChange={(e) => setAns(e.target.value)} className="mt-2 h-12 w-full rounded-xl border-2 border-grape px-3 text-center text-xl" /></label>{err && <p role="alert" className="font-bold text-[#b3261e]">{err}</p>}<button className={act}>Teruskan</button> <button type="button" className={btn} onClick={() => setReset(false)}>Kembali</button></form>
  return <div className="space-y-3 text-center">{settings.pin ? <PinPad title="PIN ibu bapa" onDone={check} onCancel={onCancel} error={err} /> : <PinPad key={first ? 2 : 1} title={first ? 'Masukkan PIN sekali lagi' : 'Cipta PIN 4 digit ibu bapa'} onDone={create} onCancel={onCancel} error={err} />}{settings.pin && <button type="button" className="min-h-11 font-bold underline" onClick={() => setReset(true)}>Lupa PIN?</button>}</div>
}

// ---------- Carta ----------
const niceMax = (n: number) => { for (const s of [5, 10, 20, 30, 60, 90, 120, 180, 240, 300, 600]) if (n <= s) return s; return Math.ceil(n / 600) * 600 }
interface Pt { label: string; v: number | null; note: string }
function Plot({ pts, kind, max, unit, h = 150, title }: { pts: Pt[]; kind: 'bar' | 'line'; max: number; unit: string; h?: number; title: string }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(320), [at, setAt] = useState<number | null>(null)
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(box.current!); return () => ro.disconnect() }, [])
  const L = 38, R = 30, T = 14, B = 24, iw = Math.max(40, w - L - R), ih = h - T - B, band = iw / pts.length, x = (i: number) => L + band * (i + 0.5), y = (v: number) => T + ih * (1 - v / max)
  const dots = pts.flatMap((p, i) => (p.v == null ? [] : [{ i, v: p.v }])), every = Math.ceil(pts.length / Math.max(2, Math.floor(iw / 44))), last = dots.at(-1)
  return (
    <div ref={box} className="relative" onPointerLeave={() => setAt(null)}>
      <svg width={w} height={h} role="img" aria-label={`${title}: ${dots.map((d) => `${pts[d.i].label} ${d.v}${unit}`).join(', ') || 'tiada data'}`} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - L) / band); setAt(i >= 0 && i < pts.length ? i : null) }} onPointerDown={(e) => { const r = e.currentTarget.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - L) / band); setAt(i >= 0 && i < pts.length ? i : null) }}>
        {[0, max / 2, max].map((g) => <g key={g}><line x1={L} x2={w - R} y1={y(g)} y2={y(g)} stroke={g ? '#ece8f2' : '#c2c2c2'} /><text x={L - 6} y={y(g) + 4} textAnchor="end" fontSize="12" fill="#666">{g}{unit === '%' ? '%' : ''}</text></g>)}
        {pts.map((p, i) => i % every === 0 && <text key={i} x={x(i)} y={h - 7} textAnchor="middle" fontSize="12" fill="#666">{p.label}</text>)}
        {at != null && <line x1={x(at)} x2={x(at)} y1={T} y2={T + ih} stroke="#c2c2c2" />}
        {kind === 'bar' ? dots.map(({ i, v }) => { const bw = Math.min(24, band - 2), t = y(v), r = Math.min(4, (T + ih - t) / 2, bw / 2); return v > 0 && <path key={i} d={`M${x(i) - bw / 2} ${T + ih}V${t + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${T + ih}Z`} fill="#257de0" /> })
          : <><polyline points={dots.map((d) => `${x(d.i)},${y(d.v)}`).join(' ')} fill="none" stroke="#257de0" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />{dots.map((d) => <circle key={d.i} cx={x(d.i)} cy={y(d.v)} r="5" fill="#257de0" stroke="#fff" strokeWidth="2" />)}{last && <text x={Math.min(x(last.i) + 8, w - 32)} y={y(last.v) - 8 < 12 ? y(last.v) + 18 : y(last.v) - 8} fontSize="13" fontWeight="700" fill="#191919">{last.v}%</text>}</>}
        {!dots.some((d) => kind === 'line' || d.v > 0) && <text x={L + iw / 2} y={T + ih / 2} textAnchor="middle" fontSize="14" fill="#666">Belum ada data</text>}
      </svg>
      {at != null && <div className="pointer-events-none absolute top-0 z-10 rounded-lg border border-[#ddd] bg-white px-2 py-1 text-sm shadow-md" style={{ left: Math.min(Math.max(0, x(at) - 60), Math.max(0, w - 140)) }}><b>{pts[at].label}</b><br />{pts[at].note}</div>}
    </div>
  )
}
const Tile = ({ n, label }: { n: ReactNode; label: string }) => <div className="rounded-2xl bg-white p-3"><p className="text-[1.7rem] font-bold leading-tight tabular-nums">{n}</p><p className="text-sm text-[#5b5470]">{label}</p></div>

// ---------- Eksport ----------
const strip = (s: string) => s.replace(/−/g, '-').replace(/[“”]/g, '"').replace(/[^\x20-\x7e\xa0-\xff]/g, '').trim()
async function excel(name: string, label: string, logs: Log[], skills: [string, string, number, number, string][]) {
  const write = (await import('write-excel-file/browser')).default, t = totals(logs), H = (a: string[]) => a.map((value) => ({ value, fontWeight: 'bold' as const, backgroundColor: '#E4DCFF' }))
  const mods = MODULES.map((m) => ({ m, t: totals(logs.filter((l) => l.module === m.id)) }))
  const wide = (n: number[]) => n.map((width) => ({ width }))
  const blob = await write([
    { sheet: 'Ringkasan', columns: wide([30, 16, 16, 16, 16, 16, 18]), data: [[{ value: 'Amna Genius Academy: Laporan Pembelajaran', fontWeight: 'bold' }], ['Nama pelajar', name], ['Tempoh', label], ['Masa belajar (minit)', Math.round(t.dur / 60)], ['Soalan', t.q], ['Betul', t.ok], ['Salah', t.wrong], ['Petunjuk', t.hints], ['Peratus betul', t.pct == null ? '' : { value: t.pct / 100, format: '0%' }], ['Bintang', t.stars], [], H(['Modul', 'Minit', 'Soalan', 'Betul', 'Salah', 'Petunjuk', 'Peratus betul']), ...mods.map(({ m, t }) => [m.name, Math.round(t.dur / 60), t.q, t.ok, t.wrong, t.hints, t.pct == null ? '' : { value: t.pct / 100, format: '0%' }])] },
    { sheet: 'Rekod', stickyRowsCount: 1, columns: wide([14, 20, 14, 24, 20, 30, 10, 10, 10, 10, 14, 10, 10]), data: [H(['Nama pelajar', 'Tarikh dan masa', 'Tempoh (saat)', 'Modul', 'Permainan', 'Aktiviti', 'Soalan', 'Betul', 'Salah', 'Petunjuk', 'Peratus betul', 'Bintang', 'Tahap']), ...logs.map((l) => [l.name, `${fmtDate(l.start)} ${fmtTime(l.start)}`, l.dur, MODULE[l.module].name, GAME[l.game as Game].name, l.title, l.q, l.ok, l.wrong, l.hints, l.q ? { value: l.ok / l.q, format: '0%' } : '', l.stars, l.level])] },
    { sheet: 'Penguasaan', stickyRowsCount: 1, columns: wide([24, 34, 10, 16, 44]), data: [H(['Modul', 'Topik', 'Tahap', 'Penguasaan %', 'Status']), ...skills] },
  ]).toBlob()
  return saveFile(blob, `laporan-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.xlsx`)
}
async function pdf(name: string, label: string, logs: Log[], strong: string[], weak: string[], next: string[]) {
  const { jsPDF } = await import('jspdf'), d = new jsPDF(), t = totals(logs)
  let y = 20
  const room = (n: number) => { if (y + n > 282) { d.addPage(); y = 18 } }
  const text = (s: string, size = 11, bold = false, x = 14) => { d.setFont('helvetica', bold ? 'bold' : 'normal'); d.setFontSize(size); for (const l of d.splitTextToSize(strip(s), 196 - x) as string[]) { room(size * 0.5); d.text(l, x, y); y += size * 0.5 } }
  d.setFillColor(107, 63, 196); d.rect(0, 0, 210, 30, 'F'); d.setTextColor(255); y = 13; text('Amna Genius Academy', 18, true); text(`Laporan ${name}: ${label}`, 12); d.setTextColor(40); y = 40
  text('Ringkasan', 14, true); y += 1
  for (const [k, v] of [['Masa belajar', fmtDur(t.dur)], ['Aktiviti', t.plays], ['Soalan dijawab', t.q], ['Betul pada cubaan pertama', `${t.ok}${t.pct == null ? '' : ` (${t.pct}%)`}`], ['Salah pada cubaan pertama', t.wrong], ['Petunjuk digunakan', t.hints], ['Bintang', t.stars]] as const) { text(k); d.text(strip(String(v)), 90, y - 5.5); y += 0.8 }
  y += 4; text('Peratus betul setiap subjek', 14, true); y += 2
  for (const m of MODULES) { const a = totals(logs.filter((l) => l.module === m.id)); room(9); d.setFont('helvetica', 'normal'); d.setFontSize(11); d.text(m.name, 14, y + 4); d.setFillColor(235, 232, 242); d.rect(68, y, 90, 5, 'F'); if (a.pct) { d.setFillColor(37, 125, 224); d.rect(68, y, 0.9 * a.pct, 5, 'F') } d.text(a.pct == null ? 'Tiada data' : `${a.pct}%  (${a.q} soalan)`, 162, y + 4); y += 8.5 }
  y += 4; for (const [h, a] of [['Kekuatan', strong], ['Perlu perhatian', weak], ['Cadangan latihan seterusnya', next]] as const) { room(16); text(h, 13, true); text(a.length ? a.join(', ') : h === 'Perlu perhatian' ? 'Tiada topik lemah setakat ini.' : 'Belum cukup data.'); y += 3 }
  room(24); text('Rekod aktiviti', 13, true); y += 2; const X = [14, 46, 86, 116, 154, 165, 176, 187], row = (c: string[], bold = false) => { room(6); d.setFont('helvetica', bold ? 'bold' : 'normal'); d.setFontSize(8.5); c.forEach((s, i) => d.text(strip(s).slice(0, [18, 26, 20, 23, 5, 5, 5, 8][i]), X[i], y)); y += 5 }
  row(['Tarikh', 'Modul', 'Permainan', 'Aktiviti', 'Soal', 'Betul', 'Salah', 'Bintang'], true); for (const l of logs.slice(0, 200)) row([`${fmtDate(l.start)} ${fmtTime(l.start)}`, MODULE[l.module].name, GAME[l.game as Game].name, l.title, `${l.q}`, `${l.ok}`, `${l.wrong}`, `${l.stars}`])
  if (logs.length > 200) text(`${logs.length - 200} rekod lagi ada dalam eksport Excel.`, 9)
  return saveFile(d.output('blob'), `laporan-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`)
}

// ---------- Dashboard ----------
export function Parent({ onExit }: { onExit: () => void }) {
  const [ok, setOk] = useState(false), [tab, setTab] = useState('laporan'), p = useProfile(), store = useStore()
  if (!ok) return <div className="parent grid min-h-dvh place-items-center p-4"><PinGate onOk={() => setOk(true)} onCancel={onExit} /></div>
  return (
    <div className="parent min-h-dvh bg-[#f5f1fc] text-[#262033]">
      <header className="sticky top-0 z-20 border-b border-[#e0d8f0] bg-white px-4 pb-2 pt-[max(12px,env(safe-area-inset-top))]"><div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-3"><h1 className="mr-auto text-2xl">Ibu Bapa: {p?.name}</h1>{Object.keys(store.profiles).length > 1 && <label>Anak <select id="anak" className="ml-1 min-h-11 rounded-xl border border-[#cfc4e6] bg-white px-2" value={p?.id} onChange={(e) => setSettings({ active: e.target.value })}>{Object.values(store.profiles).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}<button type="button" data-leave-parent className={act} onClick={onExit}>Kembali ke aplikasi</button></div>
        <nav className="mx-auto mt-2 flex max-w-[1100px] gap-1 overflow-x-auto">{[['laporan', 'Laporan'], ['topik', 'Penguasaan topik'], ['rekod', 'Rekod'], ['tetapan', 'Tetapan'], ['profil', 'Profil anak']].map(([id, n]) => <button key={id} type="button" data-ptab={id} aria-current={tab === id} className={`min-h-11 whitespace-nowrap rounded-t-lg px-3 font-bold ${tab === id ? 'border-b-4 border-graped text-graped' : ''}`} onClick={() => setTab(id)}>{n}</button>)}</nav></header>
      <main className="mx-auto max-w-[1100px] space-y-5 p-4 pb-20">
        {(!persistent || store.saveError) && <p role="alert" className="rounded-xl bg-[#ffe3e0] p-3 font-bold">Kemajuan tidak dapat disimpan pada peranti ini. Semak ruang storan, atau jangan guna mod peribadi pelayar.</p>}
        {tab === 'tetapan' ? <SettingsTab /> : tab === 'profil' ? <Profiles /> : p && (tab === 'topik' ? <Topics /> : <Report key={p.id} table={tab === 'rekod'} />)}
      </main>
    </div>
  )
}
function insights(p: NonNullable<ReturnType<typeof useProfile>>) {
  const s = Object.entries(p.skills).filter(([, x]) => x.recent.length >= 5).map(([t, x]) => ({ t, x, a: accuracy(x)! }))
  return { strong: s.filter((x) => x.a >= 0.8).sort((a, b) => b.x.level + b.a - a.x.level - a.a).slice(0, 4).map((x) => TOPIC[x.t].name), weak: s.filter((x) => x.a < 0.8).sort((a, b) => a.a - b.a).slice(0, 4).map((x) => TOPIC[x.t].name), next: suggestions(p, Date.now(), 4) }
}
function Report({ table }: { table: boolean }) {
  const p = useProfile()!, [all, setAll] = useState<Log[] | null>(null), [period, setPeriod] = useState<Period>('week'), [at, setAt] = useState(Date.now()), [note, setNote] = useState(''), [busy, setBusy] = useState(false)
  useEffect(() => { logsOf<Log>(p.id).then((l) => setAll(l.sort((a, b) => b.start - a.start))).catch(() => setAll([])) }, [p.id])
  const r = useMemo(() => range(period, at), [period, at]), logs = useMemo(() => within(all ?? [], r.from, r.to), [all, r]), t = totals(logs), mods = byKey(logs, 'module'), I = insights(p)
  const label = period === 'day' ? fmtDate(r.from) : period === 'year' ? String(new Date(r.from).getFullYear()) : `${fmtDate(r.from)} hingga ${fmtDate(r.to - 1)}`
  const mins: Pt[] = r.buckets.map((b) => { const v = Math.round((totals(within(logs, b.from, b.to)).dur / 60) * 10) / 10; return { label: b.label, v, note: `${v} minit` } })
  const out = async (f: () => Promise<string>) => { setBusy(true); setNote(''); try { const s = await f(); setNote(s === 'ok' ? 'Laporan disimpan.' : s === 'batal' ? 'Eksport dibatalkan.' : 'Peranti ini tidak membenarkan simpanan fail di sini.') } catch { setNote('Laporan tidak dapat dihasilkan. Sila cuba lagi.') } setBusy(false) }
  const skills = TOPICS.filter((x) => p.skills[x.id]).map((x) => { const s = p.skills[x.id]; return [MODULE[x.module].name, x.name, s.level, mastery(s), BAND[band(s)]] as [string, string, number, number, string] })
  if (!all) return <p>Memuatkan laporan…</p>
  return (
    <>
      <div className="flex flex-wrap items-center gap-2"><div className="flex rounded-xl border border-[#cfc4e6] bg-white p-1" role="group" aria-label="Tempoh">{PERIODS.map(([k, n]) => <button key={k} type="button" data-period={k} aria-pressed={period === k} className={`min-h-10 rounded-lg px-3 font-bold ${period === k ? 'bg-graped text-white' : ''}`} onClick={() => setPeriod(k)}>{n}</button>)}</div><button type="button" className={btn} aria-label="Tempoh sebelumnya" onClick={() => setAt(shift(period, at, -1))}>‹</button><b>{label}</b><button type="button" className={btn} aria-label="Tempoh seterusnya" disabled={r.to > Date.now()} onClick={() => setAt(shift(period, at, 1))}>›</button>
        <span className="ml-auto flex gap-2"><button type="button" data-xlsx className={btn} disabled={busy || !logs.length} onClick={() => out(() => excel(p.name, label, logs, skills))}>Eksport Excel</button><button type="button" data-pdf className={btn} disabled={busy || !logs.length} onClick={() => out(() => pdf(p.name, label, logs, I.strong, I.weak, I.next.map((n) => TOPIC[n.topic].name)))}>Eksport PDF</button></span></div>
      {note && <p role="status" className="font-bold" data-export-note>{note}</p>}
      {table ? <div className="overflow-x-auto rounded-2xl bg-white p-2"><table data-logs><thead><tr>{['Tarikh dan masa', 'Nama', 'Modul', 'Permainan', 'Aktiviti', 'Tempoh', 'Soalan', 'Betul', 'Salah', 'Petunjuk', '% betul', 'Bintang', 'Tahap'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{logs.slice(0, 300).map((l) => <tr key={l.id}><td className="whitespace-nowrap">{fmtDate(l.start)} {fmtTime(l.start)}</td><td>{l.name}</td><td>{MODULE[l.module].name}</td><td>{GAME[l.game as Game].name}</td><td>{l.title}{!l.done && ' (belum siap)'}</td><td className="whitespace-nowrap">{fmtDur(l.dur)}</td><td>{l.q}</td><td>{l.ok}</td><td>{l.wrong}</td><td>{l.hints}</td><td>{l.q ? Math.round((l.ok / l.q) * 100) + '%' : '–'}</td><td>{l.stars}</td><td>{l.level}</td></tr>)}</tbody></table>{!logs.length && <p className="p-4">Tiada aktiviti dalam tempoh ini.</p>}{logs.length > 300 && <p className="p-3">Memaparkan 300 rekod terkini. Semua rekod ada dalam eksport Excel.</p>}</div> : <>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" data-tiles><Tile n={fmtDur(t.dur)} label="Masa belajar" /><Tile n={t.q} label={`Soalan dalam ${t.plays} aktiviti`} /><Tile n={t.pct == null ? '–' : `${t.pct}%`} label="Betul pada cubaan pertama" /><Tile n={t.stars} label="Bintang diperoleh" /><Tile n={t.ok} label="Jawapan betul" /><Tile n={t.wrong} label="Jawapan salah" /><Tile n={t.hints} label="Petunjuk digunakan" /><Tile n={p.gems} label="Berlian (keseluruhan)" /></div>
        <section className="rounded-2xl bg-white p-4"><h2 className="text-xl">Masa belajar (minit)</h2><Plot title="Masa belajar" pts={mins} kind="bar" unit=" minit" max={niceMax(Math.max(...mins.map((m) => m.v ?? 0)))} h={190} /></section>
        <section><h2 className="mb-2 text-xl">Perkembangan setiap subjek</h2><p className="mb-3 text-[#5b5470]">Peratus soalan yang betul pada cubaan pertama.</p><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{MODULES.map((m) => { const pts: Pt[] = r.buckets.map((b) => { const x = totals(within(mods[m.id] ?? [], b.from, b.to)); return { label: b.label, v: x.pct, note: x.pct == null ? 'Tiada soalan' : `${x.pct}% (${x.ok}/${x.q})` } }); return <div key={m.id} className="rounded-2xl bg-white p-3"><h3 className="text-lg">{m.name}</h3><p className="text-sm text-[#5b5470]">Penguasaan modul {moduleMastery(p, m.id)}%</p><Plot title={m.name} pts={pts} kind="line" unit="%" max={100} /></div> })}</div></section>
        <section className="grid gap-3 md:grid-cols-3"><div className="rounded-2xl bg-white p-4"><h2 className="text-xl">💪 Kekuatan</h2>{I.strong.length ? <ul className="ml-5 list-disc">{I.strong.map((s) => <li key={s}>{s}</li>)}</ul> : <p>Belum cukup data. Perlu 5 soalan setiap topik.</p>}</div><div className="rounded-2xl bg-white p-4"><h2 className="text-xl">🔎 Perlu perhatian</h2>{I.weak.length ? <ul className="ml-5 list-disc">{I.weak.map((s) => <li key={s}>{s}</li>)}</ul> : <p>Tiada topik lemah setakat ini.</p>}</div><div className="rounded-2xl bg-white p-4"><h2 className="text-xl">➡️ Cadangan latihan</h2><ul className="ml-5 list-disc">{I.next.map((s) => <li key={s.topic}>{TOPIC[s.topic].name} <span className="text-[#5b5470]">({s.why})</span></li>)}</ul></div></section></>}
    </>
  )
}
function Topics() {
  const p = useProfile()!
  return <><p>Tahap naik apabila 90% daripada 10 soalan terkini betul pada cubaan pertama, dalam dua sesi berbeza. Sesi baharu bermula selepas rehat 30 minit.</p>{MODULES.map((m) => <section key={m.id} className="overflow-x-auto rounded-2xl bg-white p-3"><h2 className="text-xl">{m.name}</h2><table><thead><tr><th>Topik</th><th>Tahap</th><th>10 soalan terkini</th><th>Penguasaan</th><th>Status</th><th>Ulang kaji</th></tr></thead><tbody>{m.topics.map((x) => { const s = p.skills[x.id], a = s && accuracy(s); return <tr key={x.id}><td>{x.name}</td><td className="whitespace-nowrap">{s ? `${s.level} ${LEVELS[s.level - 1]}` : '–'}</td><td>{a == null ? '–' : Math.round(a * 100) + '%'}</td><td>{mastery(s)}%</td><td>{s ? BAND[band(s)] : 'Belum dicuba'}</td><td className="whitespace-nowrap">{s?.review ? (s.review.due <= Date.now() ? 'Hari ini' : fmtDate(s.review.due)) : '–'}</td></tr> })}</tbody></table></section>)}</>
}
const Toggle = ({ id, on, set, title, children }: { id: string; on: boolean; set: (b: boolean) => void; title: string; children?: ReactNode }) => <label className="flex cursor-pointer items-start gap-4 border-b border-[#ece6f7] py-3 last:border-0"><input id={id} type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="mt-1 h-6 w-6 flex-none accent-[#6b3fc4]" /><span><b>{title}</b>{children && <span className="block text-[#5b5470]">{children}</span>}</span></label>
function SettingsTab() {
  const { settings: s } = useStore(), p = useProfile(), [pin, setPin] = useState(false), ms = voiceFor('ms'), en = voiceFor('en'), sel = 'ml-2 min-h-11 rounded-xl border border-[#cfc4e6] bg-white px-2'
  if (pin) return <NewPin done={() => setPin(false)} />
  return (
    <>
      <section className="rounded-2xl bg-white p-4"><h2 className="text-xl">Kebenaran</h2>
        <Toggle id="mic" on={s.mic} set={(mic) => setSettings({ mic })} title="Benarkan mikrofon">{canListen() ? 'Untuk permainan suara. Aplikasi ini tidak merakam atau menyimpan suara. Pengecaman dibuat oleh pelayar; Safari atau Chrome mungkin menghantar audio kepada Apple atau Google untuk ditukar kepada teks.' : 'Pelayar ini tidak menyokong pengecaman suara. Semua permainan suara boleh dijawab dengan sentuhan.'}</Toggle>
        <Toggle id="siti" on={s.siti} set={(siti) => setSettings({ siti })} title="Benarkan perbualan dengan Cik Siti">Cik Siti menjawab daripada bank kandungan aplikasi sahaja. Perbualan tidak dihantar keluar dan tidak disimpan.</Toggle></section>
      <section className="rounded-2xl bg-white p-4"><h2 className="text-xl">Masa penggunaan</h2>
        <p className="py-2"><label>Had harian<select id="had" className={sel} value={s.limitMin} onChange={(e) => setSettings({ limitMin: +e.target.value })}>{[20, 30, 45, 60, 90, 120, 0].map((m) => <option key={m} value={m}>{m ? `${m} minit` : 'Tiada had'}</option>)}</select></label></p>
        <p className="py-2"><label>Peringatan rehat setiap<select id="rehat" className={sel} value={s.breakMin} onChange={(e) => setSettings({ breakMin: +e.target.value })}>{[10, 15, 20, 30].map((m) => <option key={m} value={m}>{m} minit</option>)}</select></label></p></section>
      <section className="rounded-2xl bg-white p-4"><h2 className="text-xl">Paparan dan bunyi</h2>
        <Toggle id="suara" on={s.voice} set={(voice) => setSettings({ voice })} title="Baca soalan dengan suara" /><Toggle id="bunyi" on={s.sfx} set={(sfx) => setSettings({ sfx })} title="Kesan bunyi" /><Toggle id="gerak" on={s.motion} set={(motion) => setSettings({ motion })} title="Animasi" />
        <p className="py-3"><label>Bahasa menu<select id="bahasa" className={sel} value={s.ui} onChange={(e) => setSettings({ ui: e.target.value as 'ms' | 'en' })}><option value="ms">Bahasa Melayu</option><option value="en">English</option></select></label></p>
        <p className="text-[#5b5470]">{!canSpeak() ? 'Peranti ini tidak menyokong bacaan suara.' : <>Suara Bahasa Melayu: <b>{ms ? (ms.lang.toLowerCase().startsWith('ms') ? ms.name : `${ms.name} (Bahasa Indonesia, suara Melayu belum dipasang)`) : 'tiada'}</b>. Suara Inggeris: <b>{en?.name ?? 'tiada'}</b>. Tambah suara di iPad: Tetapan → Kebolehcapaian → Kandungan Dituturkan → Suara.</>}</p><button type="button" className={btn + ' mt-2'} onClick={() => { speak('Hai! Saya Cik Siti.'); speak('Let us learn together.', 'en', 0.88, true) }}>Uji suara</button></section>
      <section className="rounded-2xl bg-white p-4"><h2 className="text-xl">Keselamatan dan data</h2><p className="my-2">Semua kemajuan disimpan pada peranti ini sahaja. Memadam data pelayar akan memadam kemajuan, jadi simpan sandaran.</p><div className="flex flex-wrap gap-2"><button type="button" className={btn} onClick={() => setPin(true)}>Tukar PIN</button>{p && <button type="button" data-backup className={btn} onClick={async () => saveFile(new Blob([JSON.stringify({ app: 'aga', v: 1, profile: p, logs: await logsOf(p.id) })], { type: 'application/json' }), `sandaran-${p.name.toLowerCase()}.json`)}>Simpan sandaran</button>}<Restore /></div></section>
    </>
  )
}
function Restore() {
  const [msg, setMsg] = useState('')
  return <><label className={`${btn} grid cursor-pointer place-items-center`}>Pulihkan sandaran<input id="pulih" type="file" accept="application/json,.json" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { const d = JSON.parse(await f.text()); if (d.app !== 'aga' || !d.profile?.id || !d.profile.skills || !Array.isArray(d.logs)) throw 0; const { put } = await import('../lib/db'), { newProfile } = await import('../lib/game'); saveProfile({ ...newProfile(d.profile.name), ...d.profile }); for (const l of d.logs as Log[]) if (l.id && MODULE[l.module] && GAME[l.game as Game]) await put('logs', l); setSettings({ active: d.profile.id }); setMsg('Sandaran dipulihkan.') } catch { setMsg('Fail ini bukan sandaran yang sah.') } }} /></label>{msg && <p role="status" className="w-full font-bold">{msg}</p>}</>
}
function NewPin({ done }: { done: () => void }) {
  const [a, setA] = useState(''), [err, setErr] = useState('')
  return <PinPad key={a ? 2 : 1} title={a ? 'Sahkan PIN baharu' : 'PIN baharu'} error={err} onCancel={done} onDone={async (v) => { if (!a) { setA(v); return } if (a !== v) { setA(''); setErr('PIN tidak sama. Cuba semula.'); return } const salt = newSalt(); setSettings({ salt, pin: await hashPin(v, salt) }); done() }} />
}
function Profiles() {
  const s = useStore(), [name, setName] = useState(''), [del, setDel] = useState('')
  return <section className="space-y-3 rounded-2xl bg-white p-4"><h2 className="text-xl">Profil anak</h2>{Object.values(s.profiles).map((p) => <div key={p.id} className="flex flex-wrap items-center gap-3 border-b border-[#ece6f7] pb-3"><label className="flex-1">Nama<input id={`nama-${p.id}`} className="ml-2 h-11 rounded-xl border border-[#cfc4e6] px-3" defaultValue={p.name} maxLength={20} onBlur={(e) => { const n = e.target.value.trim(); if (n && n !== p.name) saveProfile({ ...p, name: n }) }} /></label>{s.settings.active === p.id ? <b className="text-leaf">✓ Aktif</b> : <button type="button" className={btn} onClick={() => setSettings({ active: p.id })}>Guna profil ini</button>}{del === p.id ? <span className="flex items-center gap-2"><b>Padam semua kemajuan {p.name}?</b><button type="button" className="min-h-11 rounded-xl bg-[#b3261e] px-4 font-bold text-white" onClick={() => { void deleteProfile(p.id); setDel('') }}>Ya, padam</button><button type="button" className={btn} onClick={() => setDel('')}>Batal</button></span> : <button type="button" className={btn} onClick={() => setDel(p.id)}>Padam</button>}</div>)}
    <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { addProfile(name); setName('') } }}><label>Anak baharu<input id="anak-baharu" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} className="ml-2 h-11 rounded-xl border border-[#cfc4e6] px-3" /></label><button className={act}>Tambah profil</button></form></section>
}
