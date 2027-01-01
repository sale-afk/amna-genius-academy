import { useState } from 'react'
import type { BuildAssemble, BuildBridge, BuildTower } from '../content/types'
import { MATERIALS, testAssembly, testBridge, testTower, type Block, type Mat, type SimResult } from '../lib/sim'
import { sfx, speak } from '../lib/audio'
import { Ear, type GP } from './shared'

const MATS = Object.keys(MATERIALS) as Mat[]
const Palette = ({ v, set }: { v: Mat; set: (m: Mat) => void }) => <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Bahan">{MATS.map((m) => <button key={m} type="button" data-mat={m} aria-pressed={v === m} className="b3 !px-4" style={v === m ? ({ '--c': '#ffd166', '--d': '#dba52c' } as React.CSSProperties) : undefined} onClick={() => { sfx('tap'); speak(MATERIALS[m].name); set(m) }}><span className="text-2xl">{MATERIALS[m].e}</span>{MATERIALS[m].name}</button>)}</div>
const Say = ({ r }: { r: SimResult | null }) => (r && !r.ok ? <p role="status" className="mx-auto flex max-w-[560px] animate-rise items-center gap-2 rounded-2xl bg-[#fff3cf] px-4 py-2 text-xl font-bold">🛠️ <span className="flex-1">{r.reason}</span><Ear s={r.reason} lang="ms" /></p> : null)

export function BridgeGame({ q, api }: GP<BuildBridge>) {
  const [deck, setDeck] = useState<(Mat | null)[]>(Array(q.gap).fill(null)), [pil, setPil] = useState<number[]>([]), [mat, setMat] = useState<Mat>('kayu'), [res, setRes] = useState<SimResult | null>(null), [run, setRun] = useState(false)
  const shelf = q.scene === 'shelf', C = 400 / q.gap, X = (i: number) => 100 + i * C, [e, name, load] = q.load
  const edit = () => setRes(null)
  const test = () => {
    setRes(null); setRun(true); sfx('pop')
    setTimeout(() => { const r = testBridge(deck, pil, load); setRes(r); setRun(false); if (r.ok) api.win({}, r.reason); else { speak(r.reason); api.miss(r.reason) } }, 1700)
  }
  const fail = res && !res.ok, walk = api.done ? 540 : run ? 300 : fail ? X((res.at ?? 0) + 0.5) : 48
  const solution = () => { setDeck(Array(q.gap).fill('besi')); setPil(q.pillars === 1 ? [Math.floor(q.gap / 2)] : [2, 4]); edit() }
  return (
    <div className="space-y-3">
      <svg viewBox="0 0 600 250" className="mx-auto w-full max-w-[860px] rounded-[26px] border-[6px] border-white shadow-lg" style={{ background: shelf ? '#ffe8d2' : '#cdeeff' }}>
        {shelf ? <><rect x="76" y="60" width="24" height="190" fill="#a36f3f" /><rect x="500" y="60" width="24" height="190" fill="#a36f3f" /><rect y="236" width="600" height="14" fill="#d9b48a" /></> : <><rect y="196" width="600" height="54" fill="#4fa9e6" /><path d="M0 130h100v120H0zM500 130h100v120H500z" fill="#7cc98a" /><path d="M0 130h100v12H0zM500 130h100v12H500z" fill="#58ad6b" /><text x="560" y="128" fontSize="34" textAnchor="middle">🥕</text></>}
        {Array.from({ length: q.gap - 1 }, (_, k) => k + 1).map((i) => { const has = pil.includes(i), ghost = api.hint && !has && (q.pillars === 1 ? i === Math.floor(q.gap / 2) : i === 2 || i === 4); return <g key={i} role="button" tabIndex={0} aria-label={`Tiang ${i}`} aria-pressed={has} data-pillar={i} style={{ cursor: 'pointer' }} onClick={() => { if (api.done || run) return; edit(); sfx('tap'); setPil(has ? pil.filter((p) => p !== i) : pil.length < q.pillars ? [...pil, i] : [...pil.slice(1), i]) }}><rect x={X(i) - 26} y="146" width="52" height="100" fill="transparent" /><rect x={X(i) - 9} y="146" width="18" height="96" rx="4" fill={has ? '#8a7fa6' : 'none'} stroke={has ? '#5d527a' : ghost ? '#d9467f' : '#7a6a9c'} strokeWidth="3" strokeDasharray={has ? undefined : '6 6'} opacity={has || ghost ? 1 : 0.55} /></g> })}
        {deck.map((m, i) => { const mid = fail && res.code !== 'hole' ? Math.max(0, 26 - Math.abs(i - (res.at ?? 0)) * 16) : 0; return <g key={i} role="button" tabIndex={0} aria-label={`Papan ${i + 1}${m ? ' ' + MATERIALS[m].name : ' kosong'}`} data-cell={i} style={{ cursor: 'pointer', transform: `translateY(${mid}px)`, transition: 'transform .5s' }} onClick={() => { if (api.done || run) return; edit(); sfx('tap'); setDeck(deck.map((d, k) => (k === i ? (d === mat ? null : mat) : d))) }}><rect x={X(i)} y="96" width={C} height="54" fill="transparent" /><rect x={X(i) + 1.5} y="128" width={C - 3} height="19" rx="5" fill={m ? MATERIALS[m].color : '#ffffff88'} stroke={m ? MATERIALS[m].edge : '#7a6a9c'} strokeWidth="3" strokeDasharray={m ? undefined : '6 6'} /></g> })}
        <g style={{ transform: `translate(${shelf ? 300 : walk}px, ${shelf ? (run || api.done ? 126 : fail ? 148 : 66) : fail && res.code !== 'hole' ? 150 : 126}px)`, transition: 'transform 1.6s ease-in-out' }}><text fontSize="46" textAnchor="middle" transform={shelf ? undefined : 'scale(-1,1)'}>{e}</text></g>
      </svg>
      <p className="text-center text-lg">Tekan petak untuk letak papan. Tekan garisan putus di bawah untuk letak tiang ({pil.length}/{q.pillars}).</p>
      <Palette v={mat} set={setMat} /><Say r={res} />
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" data-fill className="b3 sky" disabled={api.done || run} onClick={() => { edit(); sfx('pop'); setDeck(Array(q.gap).fill(mat)) }}>Penuhkan</button>
        <button type="button" className="b3" disabled={api.done || run} onClick={() => { edit(); setDeck(Array(q.gap).fill(null)); setPil([]) }}>🔄 Mula semula</button>
        {api.guided && !api.done && <button type="button" data-solution className="b3 sun" disabled={run} onClick={solution}>💡 Tunjuk satu cara</button>}
        <button type="button" data-test className="b3 pink" disabled={api.done || run} onClick={test}>🧪 Uji dengan {name}!</button>
      </div>
    </div>
  )
}

const WIDTH = { 3: 'Lebar', 2: 'Sederhana', 1: 'Kecil' } as const
export function TowerGame({ q, api }: GP<BuildTower>) {
  const [b, setB] = useState<Block[]>([]), [mat, setMat] = useState<Mat>('kayu'), [res, setRes] = useState<SimResult | null>(null), [wind, setWind] = useState(false)
  const test = () => { setRes(null); setWind(true); sfx('pop'); setTimeout(() => { setWind(false); const r = testTower(b, q.goal, q.wind); setRes(r); if (r.ok) api.win({}, r.reason); else { speak(r.reason); api.miss(r.reason) } }, 1700) }
  const H = Math.min(38, 220 / Math.max(q.goal, b.length)), fall = res && !res.ok && res.code !== 'short'
  return (
    <div className="grid items-center gap-4 md:grid-cols-2">
      <svg viewBox="0 0 400 290" className="w-full rounded-[26px] border-[6px] border-white bg-[#d9efff] shadow-lg">
        <rect y="254" width="400" height="36" fill="#8fd08a" />
        <path d={`M40 ${254 - q.goal * H}H360`} stroke="#d9467f" strokeWidth="3" strokeDasharray="8 7" /><text x="44" y={248 - q.goal * H} fontSize="17" fontWeight="700" fill="#a42c5b">🎯 {q.goal} tingkat</text>
        <g style={{ transformOrigin: '200px 254px', animation: wind ? 'sway .5s ease-in-out infinite' : undefined }}>
          {b.map((x, i) => { const w = x.w * 52, off = fall && i >= (res.at ?? 0) ? 1 : 0; return <g key={i} style={{ transition: 'transform .7s ease-in', transformOrigin: '200px 254px', transform: off ? `translate(${40 + i * 16}px,${i * H * 0.6}px) rotate(${24 + i * 6}deg)` : undefined }}><rect x={200 - w / 2} y={254 - (i + 1) * H} width={w} height={H - 2} rx="6" fill={MATERIALS[x.m].color} stroke={MATERIALS[x.m].edge} strokeWidth="3" /></g> })}
        </g>
        {wind && <text x="20" y="130" fontSize="46" className="animate-bob">🌬️</text>}{api.done && <text x="200" y={244 - b.length * H} fontSize="34" textAnchor="middle" className="animate-pop">🐦</text>}
      </svg>
      <div className="space-y-4">
        <Palette v={mat} set={setMat} />
        <div className="flex flex-wrap items-end justify-center gap-3">{([3, 2, 1] as const).map((w) => <button key={w} type="button" data-block={w} className="b3 flex-col !gap-1" disabled={api.done || wind || b.length >= q.goal + 2} onClick={() => { setRes(null); sfx('tap'); setB([...b, { w, m: mat }]) }}><i className="block h-5 rounded border-2" style={{ width: w * 24, background: MATERIALS[mat].color, borderColor: MATERIALS[mat].edge }} />{WIDTH[w]}</button>)}</div>
        <Say r={res} />
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" data-undo className="b3" disabled={api.done || wind || !b.length} onClick={() => { setRes(null); setB(b.slice(0, -1)) }}>↩️ Buang atas</button>
          {api.guided && !api.done && <button type="button" data-solution className="b3 sun" onClick={() => { setRes(null); setB(Array.from({ length: q.goal }, (_, i) => ({ w: i === 0 ? 3 : i === 1 ? 2 : 1, m: i < 2 ? 'batu' : 'kayu' }) as Block)) }}>💡 Tunjuk satu cara</button>}
          <button type="button" data-test className="b3 pink" disabled={api.done || wind || !b.length} onClick={test}>🌬️ Uji angin!</button>
        </div>
      </div>
    </div>
  )
}

const COLOR: [RegExp, string][] = [[/kayu/, '#d9a066'], [/bata/, '#e07a5f'], [/kertas/, '#fffaf0'], [/besi|logam/, '#9fb6cf'], [/genting/, '#d9467f'], [/nipah/, '#b8a04a'], [/batu/, '#a5a9b8']]
const colorOf = (n?: string) => COLOR.find(([r]) => r.test(n ?? ''))?.[1] ?? '#dccbff'
export function AssembleGame({ q, api }: GP<BuildAssemble>) {
  const [sel, setSel] = useState<(number | null)[]>(q.slots.map(() => null)), [res, setRes] = useState<SimResult | null>(null), [run, setRun] = useState(false)
  const opt = (i: number) => (sel[i] == null ? undefined : q.slots[i].options[sel[i]!]), ready = sel.every((s) => s != null)
  const best = () => { const combos = q.slots.reduce<number[][]>((a, s) => a.flatMap((c) => s.options.map((_, k) => [...c, k])), [[]]); return combos.find((c) => testAssembly(c.map((k, i) => q.slots[i].options[k][2]), q.need, q.msgs).ok)! }
  const test = () => { setRes(null); setRun(true); sfx('pop'); setTimeout(() => { setRun(false); const r = testAssembly(sel.map((k, i) => q.slots[i].options[k!][2]), q.need, q.msgs); setRes(r); if (r.ok) api.win(); else { speak(r.reason); api.miss(r.reason) } }, 1700) }
  const o = q.slots.map((_, i) => opt(i)), col = (i: number) => (o[i] ? colorOf(o[i]![1]) : 'none'), dash = (i: number) => (o[i] ? undefined : '7 6')
  const mv = api.done || (run && q.shape !== 'house')
  return (
    <div className="grid items-center gap-4 md:grid-cols-2">
      <svg viewBox="0 0 300 240" className="w-full rounded-[26px] border-[6px] border-white shadow-lg" style={{ background: q.shape === 'rocket' ? '#3b3470' : '#cdeeff' }} stroke="#43306b" strokeWidth="3" strokeLinejoin="round">
        <text x="262" y="48" fontSize="40" textAnchor="middle" stroke="none">{q.test}</text>
        {q.shape !== 'rocket' && <rect x="-4" y="206" width="308" height="40" fill={q.shape === 'car' ? '#8a8a9c' : '#8fd08a'} stroke="none" />}
        {q.shape === 'house' && (() => { const stilts = o[0]?.[1].includes('tiang'), dy = stilts ? -36 : 0, W = q.slots.length === 3 && q.slots[0].name === 'Tapak' ? 1 : 0, R = q.slots.findIndex((s) => s.name === 'Bumbung'), win = q.slots.findIndex((s) => s.name === 'Tingkap'); return <>
          {run && q.test === '🌧️' && Array.from({ length: 12 }, (_, k) => <text key={k} x={20 + k * 24} y={20 + (k % 3) * 30} fontSize="15" stroke="none" style={{ animation: `drops .7s ${k * 0.07}s infinite` }}>💧</text>)}
          {(run || res) && q.test === '🌧️' && <rect x="-4" y="184" width="308" height="60" fill="#4fa9e6" opacity=".75" stroke="none" className="animate-rise" />}
          {stilts && [92, 146, 200].map((x) => <rect key={x} x={x} y="168" width="9" height="42" fill="#a36f3f" />)}
          <g style={{ transform: `translateY(${dy}px)`, transition: 'transform .5s' }}><rect x="82" y="120" width="136" height="88" rx="4" fill={col(W)} strokeDasharray={dash(W)} /><path d="M68 122L150 56L232 122Z" fill={col(R)} strokeDasharray={dash(R)} /><rect x="136" y="160" width="30" height="48" rx="3" fill="#7a4bd6" />{win < 0 || o[win] ? (win < 0 || o[win]![1].includes('dua') ? [96, 176].map((x) => <rect key={x} x={x} y="140" width="32" height="30" rx="3" fill={res?.ok || api.done ? '#ffe58a' : '#bfe3ff'} />) : <rect x="100" y="146" width="17" height="17" rx="2" fill="#8d9bff" />) : null}</g></> })()}
        {q.shape === 'car' && <g style={{ transform: mv ? 'translateX(60px)' : undefined, transition: 'transform 1.6s' }}><path d="M44 176v-34q0-10 12-10h30l24-36h66l28 36h30q16 0 16 16v28z" fill={col(1)} strokeDasharray={dash(1)} /><path d="M100 132l16-26h22v26zM146 106h26l18 26h-44z" fill="#e6f5ff" /><text x="158" y="130" fontSize="22" textAnchor="middle" stroke="none">{o[2]?.[0]}</text>{[88, 206].map((x) => (o[0]?.[1].includes('segi') ? <rect key={x} x={x - 21} y="164" width="42" height="42" rx="3" fill="#b0344f" /> : <circle key={x} cx={x} cy="184" r="23" fill={o[0] ? '#43306b' : 'none'} strokeDasharray={dash(0)} />))}</g>}
        {q.shape === 'robot' && <g style={{ transform: mv ? 'translateX(44px)' : undefined, transition: 'transform 1.6s' }}><path d="M130 50V34" /><circle cx="130" cy="29" r="6" fill="#ffd166" /><rect x="88" y="50" width="84" height="56" rx="14" fill="#dccbff" /><rect x="96" y="112" width="68" height="62" rx="12" fill="#a77bf3" /><circle cx="130" cy="142" r="11" fill="#ff8fb8" /><g stroke="none" textAnchor="middle" fontSize="27">{o[0] ? <><text x="111" y="87">{o[0][0]}</text><text x="149" y="87">{o[0][0]}</text></> : <><circle cx="111" cy="78" r="10" fill="#fff" /><circle cx="149" cy="78" r="10" fill="#fff" /></>}<text x="76" y="152" fontSize="36">{o[1]?.[0]}</text><text x="186" y="152" fontSize="36">{o[1]?.[0]}</text><text x="112" y="204" fontSize="32">{o[2]?.[0]}</text><text x="150" y="204" fontSize="32">{o[2]?.[0]}</text>{mv && <text x="220" y="196" fontSize="30">🧸</text>}</g></g>}
        {q.shape === 'rocket' && <g style={{ transform: api.done ? 'translate(60px,-90px) rotate(22deg)' : run ? 'translateY(-26px)' : undefined, transition: 'transform 1.6s', transformOrigin: '140px 150px' }} stroke="#fff">{[[40, 60], [90, 30], [200, 90], [60, 170], [236, 160]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2" fill="#fff" stroke="none" />)}{o[0]?.[1] === 'rata' ? <rect x="110" y="66" width="60" height="20" fill="#7cc4ff" /> : <path d="M108 88Q112 48 140 30Q168 48 172 88Z" fill={o[0] ? '#ff8fb8' : 'none'} strokeDasharray={dash(0)} />}<rect x="108" y="88" width="64" height="80" fill={col(1)} strokeDasharray={dash(1)} /><circle cx="140" cy="118" r="14" fill="#7cc4ff" /><path d="M108 138l-24 34h24zM172 138l24 34h-24z" fill="#a77bf3" /><text x="140" y="204" fontSize="36" textAnchor="middle" stroke="none" style={{ transformOrigin: '140px 176px', animation: run || api.done ? 'flame .2s infinite' : undefined }}>{o[2]?.[0]}</text></g>}
      </svg>
      <div className="space-y-3">
        {q.slots.map((s, i) => <fieldset key={s.name} className="panel px-3 pb-3 pt-1"><legend className="display rounded-full bg-white px-3 text-lg">{s.name}</legend><div className="flex flex-wrap gap-2">{s.options.map((p, k) => <button key={p[1]} type="button" data-slot={i} data-opt={k} aria-pressed={sel[i] === k} disabled={api.done || run} className="b3 flex-1 !px-3 !text-base" style={sel[i] === k ? ({ '--c': '#ffd166', '--d': '#dba52c' } as React.CSSProperties) : undefined} onClick={() => { setRes(null); sfx('tap'); speak(p[1]); setSel(sel.map((x, j) => (j === i ? k : x))) }}><span className="text-2xl">{p[0]}</span>{p[1]}</button>)}</div></fieldset>)}
        <Say r={res} />
        <div className="flex flex-wrap justify-center gap-3">{api.guided && !api.done && <button type="button" data-solution className="b3 sun" onClick={() => { setRes(null); setSel(best()) }}>💡 Tunjuk satu cara</button>}<button type="button" data-test className="b3 pink" disabled={!ready || api.done || run} onClick={test}>🧪 Uji binaan!</button></div>
      </div>
    </div>
  )
}
