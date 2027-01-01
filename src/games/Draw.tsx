import { useEffect, useRef, useState } from 'react'
import type { Draw, Task } from '../content/types'
import { sfx } from '../lib/audio'
import { update } from '../lib/store'
import type { GP } from './shared'

const COLORS = ['#43306b', '#e0364f', '#ff8a3d', '#ffd23f', '#3fae5a', '#35b8c8', '#3b82f6', '#8b5cf6', '#ff7eb6', '#8a5a3b', '#f7cfa8', '#ffffff']
const NAMES = ['ungu gelap', 'merah', 'jingga', 'kuning', 'hijau', 'biru laut', 'biru', 'ungu', 'merah jambu', 'coklat', 'warna kulit', 'putih']
const STAMPS = ['⭐', '🌸', '🦋', '❤️', '☁️', '🐱']
const keep = (url: string) => update((p) => ({ ...p, gallery: [...p.gallery, url].slice(-12) }))
const Swatches = ({ v, set }: { v: string; set: (c: string) => void }) => <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Warna">{COLORS.map((c, i) => <button key={c} type="button" aria-label={NAMES[i]} aria-pressed={v === c} data-color={c} onClick={() => { sfx('tap'); set(c) }} className="h-12 w-12 rounded-full border-4 shadow" style={{ background: c, borderColor: v === c ? '#43306b' : '#fff', transform: v === c ? 'scale(1.14)' : undefined }} />)}</div>

export const DrawGame = (p: GP<Draw>) => (p.q.mode === 'color' ? <ColorBook {...p} /> : <Canvas {...p} />)
function Canvas({ api }: GP<Draw>) {
  const ref = useRef<HTMLCanvasElement>(null), undo = useRef<ImageData[]>([]), last = useRef<[number, number] | null>(null)
  const [color, setColor] = useState(COLORS[1]), [size, setSize] = useState(14), [tool, setTool] = useState<'pen' | 'rub' | string>('pen'), [used, setUsed] = useState(0), [ask, setAsk] = useState(false)
  useEffect(() => { const c = ref.current!.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, 1200, 800); c.lineCap = c.lineJoin = 'round' }, [])
  const pos = (e: React.PointerEvent): [number, number] => { const r = ref.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 1200, ((e.clientY - r.top) / r.height) * 800] }
  const snap = () => { const c = ref.current!.getContext('2d', { willReadFrequently: true })!; undo.current = [...undo.current, c.getImageData(0, 0, 1200, 800)].slice(-8) }
  const line = (a: [number, number], b: [number, number]) => { const c = ref.current!.getContext('2d')!; c.strokeStyle = tool === 'rub' ? '#fff' : color; c.lineWidth = tool === 'rub' ? size * 2.5 : size; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke() }
  return (
    <div className="space-y-3">
      <canvas ref={ref} width={1200} height={800} data-canvas aria-label="Kanvas lukisan" className="drag mx-auto block w-full max-w-[780px] rounded-[26px] border-[6px] border-white bg-white shadow-lg" style={{ maxHeight: '56vh', objectFit: 'fill', aspectRatio: '3/2', width: 'min(100%, 84vh)' }}
        onPointerDown={(e) => { if (api.done) return; e.currentTarget.setPointerCapture(e.pointerId); snap(); const p = pos(e); setUsed((u) => u + 1); if (tool.length && !['pen', 'rub'].includes(tool)) { const c = ref.current!.getContext('2d')!; c.font = '120px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tool, ...p); sfx('pop'); return } last.current = p; line(p, [p[0] + 0.1, p[1]]) }}
        onPointerMove={(e) => { if (!last.current) return; const p = pos(e); line(last.current, p); last.current = p }} onPointerUp={() => { last.current = null }} onPointerCancel={() => { last.current = null }} />
      <Swatches v={tool === 'pen' ? color : ''} set={(c) => { setColor(c); setTool('pen') }} />
      <div className="flex flex-wrap justify-center gap-2">
        {[7, 14, 30].map((s) => <button key={s} type="button" aria-label={`Saiz ${s}`} aria-pressed={size === s} className="b3 round" style={size === s ? ({ '--c': '#ffd166', '--d': '#dba52c' } as React.CSSProperties) : undefined} onClick={() => setSize(s)}><i className="block rounded-full bg-ink" style={{ width: s * 0.9, height: s * 0.9 }} /></button>)}
        <button type="button" aria-label="Pemadam" aria-pressed={tool === 'rub'} className={`b3 round ${tool === 'rub' ? 'sun' : ''}`} onClick={() => setTool('rub')}>🧽</button>
        {STAMPS.map((s) => <button key={s} type="button" aria-label={`Cop ${s}`} aria-pressed={tool === s} className={`b3 round ${tool === s ? 'sun' : ''}`} onClick={() => setTool(s)}>{s}</button>)}
        <button type="button" aria-label="Undur" className="b3 round" onClick={() => { const d = undo.current.pop(); if (d) { ref.current!.getContext('2d')!.putImageData(d, 0, 0); setUsed((u) => Math.max(0, u - 1)) } }}>↩️</button>
        <button type="button" aria-label="Padam semua" className="b3 round" onClick={() => setAsk(true)}>🗑️</button>
        <button type="button" data-finish-draw className="b3 leaf" disabled={!used || api.done} onClick={() => { const s = document.createElement('canvas'); s.width = 480; s.height = 320; s.getContext('2d')!.drawImage(ref.current!, 0, 0, 480, 320); keep(s.toDataURL('image/jpeg', 0.82)); api.win({}, 'Lukisan disimpan dalam galeri!') }}>🖼️ Siap!</button>
      </div>
      {ask && <div className="panel mx-auto flex max-w-md flex-wrap items-center justify-center gap-3 p-4"><p className="display w-full text-center text-xl">Padam semua lukisan?</p><button type="button" className="b3 pink" onClick={() => { snap(); const c = ref.current!.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, 1200, 800); setUsed(0); setAsk(false) }}>Ya, padam</button><button type="button" className="b3" onClick={() => setAsk(false)}>Tidak</button></div>}
    </div>
  )
}

const PAGES: Record<string, string[]> = {
  butterfly: ['M146 96C96 20 20 40 30 96C36 130 90 136 146 112Z', 'M154 96C204 20 280 40 270 96C264 130 210 136 154 112Z', 'M146 116C100 126 50 150 66 184C84 210 130 180 146 132Z', 'M154 116C200 126 250 150 234 184C216 210 170 180 154 132Z', 'M150 74a11 11 0 0 1 11 12v62a11 14 0 0 1-22 0V86a11 11 0 0 1 11-12Z', 'M74 78a16 16 0 1 0 .1 0Z', 'M226 78a16 16 0 1 0 .1 0Z', 'M96 158a11 11 0 1 0 .1 0Z', 'M204 158a11 11 0 1 0 .1 0Z'],
  house: ['M0 0H300V160H0Z', 'M0 160H300V220H0Z', 'M70 100H230V190H70Z', 'M54 102L150 34L246 102Z', 'M134 140H166V190H134Z', 'M84 118H118V146H84Z', 'M182 118H216V146H182Z', 'M262 12a22 22 0 1 0 .1 0Z', 'M30 130a20 22 0 1 0 .1 0Z'],
  fish: ['M0 0H300V220H0Z', 'M70 110C100 50 200 50 232 110C200 170 100 170 70 110Z', 'M76 110L26 70V150Z', 'M140 66C150 36 184 38 190 70Z', 'M140 154C150 184 184 182 190 150Z', 'M170 78C156 98 156 122 170 142C146 148 130 130 130 110S146 74 170 78Z', 'M204 92a8 8 0 1 0 .1 0Z', 'M262 60a9 9 0 1 0 .1 0Z', 'M276 96a6 6 0 1 0 .1 0Z'],
}
function ColorBook({ q, api }: GP<Draw>) {
  const parts = PAGES[q.template!], [fill, setFill] = useState<Record<number, string>>({}), [color, setColor] = useState(COLORS[8]), svg = useRef<SVGSVGElement>(null)
  return (
    <div className="space-y-4">
      <svg ref={svg} viewBox="0 0 300 220" xmlns="http://www.w3.org/2000/svg" className="mx-auto block w-full rounded-[26px] border-[6px] border-white bg-white shadow-lg" style={{ width: 'min(100%, 74vh)' }}>{parts.map((d, i) => <path key={i} d={d} data-part={i} fill={fill[i] ?? '#fff'} stroke="#43306b" strokeWidth="3" strokeLinejoin="round" style={{ cursor: 'pointer' }} onClick={() => { if (!api.done) { sfx('pop'); setFill({ ...fill, [i]: color }) } }} />)}</svg>
      <Swatches v={color} set={setColor} />
      <div className="flex justify-center gap-3"><button type="button" className="b3" onClick={() => setFill({})} disabled={api.done}>🔄 Mula semula</button><button type="button" data-finish-draw className="b3 leaf" disabled={api.done || Object.keys(fill).length < 3} onClick={() => { const s = new XMLSerializer().serializeToString(svg.current!).replace(/ (class|style|data-part)="[^"]*"/g, ''); keep('data:image/svg+xml,' + encodeURIComponent(s)); api.win({}, 'Gambar disimpan dalam galeri!') }}>🖼️ Siap!</button></div>
    </div>
  )
}
export const TaskGame = ({ q, api }: GP<Task>) => <div className="space-y-5 text-center"><p className="text-[7rem] leading-none"><span className="inline-block animate-bob">{q.e}</span></p><p className="text-xl">Buat tugasan ini, kemudian tunjuk kepada ibu atau ayah. Boleh kembali bila-bila masa.</p><button type="button" data-task-done className="b3 leaf !text-2xl" disabled={api.done} onClick={() => api.win()}>✅ Saya dah buat!</button></div>
