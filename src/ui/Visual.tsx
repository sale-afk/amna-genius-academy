import type { Visual as V } from '../content/types'

const STATES: [string, string, number, number][] = [['PLS', 'Perlis', 0, 0], ['KDH', 'Kedah', 1, 1], ['PNG', 'P. Pinang', 0, 1], ['KTN', 'Kelantan', 2, 1], ['PRK', 'Perak', 1, 2], ['TRG', 'Terengganu', 3, 2], ['PHG', 'Pahang', 2, 2], ['SGR', 'Selangor', 1, 3], ['KL', 'K. Lumpur', 2, 3], ['NSN', 'N. Sembilan', 2, 4], ['MLK', 'Melaka', 1, 4], ['JHR', 'Johor', 3, 4], ['SWK', 'Sarawak', 5, 3], ['SBH', 'Sabah', 6, 2]]
const polygon = (n: number, r: number, rot = -90) => Array.from({ length: n }, (_, i) => { const a = ((rot + (360 / n) * i) * Math.PI) / 180; return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}` }).join(' ')
const star = (n: number, cx: number, cy: number, R: number, r: number) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI / n) * i, q = i % 2 ? r : R; return `${cx + q * Math.cos(a)},${cy + q * Math.sin(a)}` }).join(' ')

export function Visual({ v }: { v: V }) {
  switch (v.t) {
    case 'letter': return <div className="display rounded-3xl bg-white px-6 py-2 text-center shadow-inner" style={{ fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: v.s.length > 12 ? 'clamp(28px,6vw,46px)' : v.s.length > 4 ? 'clamp(34px,8vw,64px)' : 'clamp(64px,14vw,110px)' }}>{v.s}</div>
    case 'count': {
      const per = v.group ?? 5, rows = Array.from({ length: Math.ceil(v.n / per) }, (_, i) => Math.min(per, v.n - i * per))
      return <div className="flex flex-wrap justify-center gap-x-5 gap-y-1" role="img" aria-label={`Kumpulan ${v.e}`}>{rows.map((n, i) => <div key={i} className="flex flex-wrap justify-center gap-1 rounded-2xl bg-white/80 px-2 py-1" style={{ fontSize: v.n > 15 ? 26 : v.n > 8 ? 34 : 44 }}>{Array.from({ length: n }, (_, k) => <span key={k}>{v.e}</span>)}</div>)}</div>
    }
    case 'op': return (
      <div className="flex flex-wrap items-center justify-center gap-3 text-[30px] leading-tight" aria-hidden="true">
        {v.op === '+' ? <><Objs e={v.e} n={v.a} /><b className="display text-4xl">+</b><Objs e={v.e} n={v.b} /></> : <Objs e={v.e} n={v.a} gone={v.b} />}
      </div>
    )
    case 'clock': {
      const ha = ((v.h % 12) + v.m / 60) * 30, ma = v.m * 6
      return (
        <svg viewBox="0 0 200 200" className="h-[min(34vh,230px)]" role="img" aria-label="Jam dinding">
          <circle cx="100" cy="100" r="95" fill="#a77bf3" /><circle cx="100" cy="100" r="84" fill="#fff" />
          {Array.from({ length: 60 }, (_, i) => <line key={i} x1="100" y1="19" x2="100" y2={i % 5 ? 23 : 28} stroke="#a89bc4" strokeWidth={i % 5 ? 1.4 : 3} transform={`rotate(${i * 6} 100 100)`} />)}
          {Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) * 30 - 90) * (Math.PI / 180); return <text key={i} x={100 + 61 * Math.cos(a)} y={100 + 61 * Math.sin(a) + 7} textAnchor="middle" fontSize="20" fontWeight="800" fontFamily="Baloo 2" fill="#43306b">{i + 1}</text> })}
          <line x1="100" y1="100" x2="100" y2="60" stroke="#d9467f" strokeWidth="9" strokeLinecap="round" transform={`rotate(${ha} 100 100)`} /><line x1="100" y1="100" x2="100" y2="34" stroke="#1f6fb8" strokeWidth="6" strokeLinecap="round" transform={`rotate(${ma} 100 100)`} /><circle cx="100" cy="100" r="7" fill="#43306b" />
        </svg>
      )
    }
    case 'money': {
      const c: Record<string, string> = { RM1: '#8ec5f0', RM5: '#8fd6a5', RM10: '#f2a0a0', RM20: '#f5bf72', RM50: '#9fd3c7' }
      return <div className="flex flex-wrap justify-center gap-3">{v.items.map((m, i) => m.startsWith('RM')
        ? <div key={i} className="display grid h-[72px] w-[128px] place-items-center rounded-xl border-4 border-white text-3xl shadow-md" style={{ background: c[m] }}>{m}</div>
        : <div key={i} className="display grid h-[78px] w-[78px] place-items-center rounded-full border-4 border-white text-center text-lg leading-none shadow-md" style={{ background: m.startsWith('10') ? '#cfd6df' : '#f3cf6b' }}><span>{m.split(' ')[0]}<br />sen</span></div>)}</div>
    }
    case 'shape': {
      const p = { fill: '#b794f6', stroke: '#6b3fc4', strokeWidth: 3, strokeLinejoin: 'round' as const }
      return <svg viewBox="0 0 100 100" className="h-[min(28vh,180px)]" role="img" aria-label="Bentuk">{v.name === 'bulatan' ? <circle cx="50" cy="50" r="42" {...p} /> : v.name === 'bujur' ? <ellipse cx="50" cy="50" rx="46" ry="28" {...p} /> : v.name === 'segi empat sama' ? <rect x="12" y="12" width="76" height="76" {...p} /> : v.name === 'segi empat tepat' ? <rect x="4" y="24" width="92" height="52" {...p} /> : v.name === 'bintang' ? <polygon points={star(5, 50, 53, 46, 19)} {...p} /> : <polygon points={polygon(v.name === 'segi tiga' ? 3 : v.name === 'pentagon' ? 5 : 6, 45)} {...p} />}</svg>
    }
    case 'bars': return <div className="w-full max-w-[460px] space-y-2">{v.items.map(([e, n]) => <div key={e} className="flex items-center gap-2"><span className="w-10 text-3xl">{e}</span><div className="flex">{Array.from({ length: n }, (_, i) => <i key={i} className="block h-8 border-2 border-white bg-sky first:rounded-l-lg last:rounded-r-lg" style={{ width: 'min(5.2vw,28px)' }} />)}</div></div>)}</div>
    case 'place': return <svg viewBox="0 0 200 150" className="h-[min(28vh,170px)]" role="img" aria-label="Gambar meja"><rect x="30" y="58" width="140" height="12" rx="4" fill="#b07a45" /><rect x="42" y="70" width="10" height="70" fill="#9c6b3c" /><rect x="148" y="70" width="10" height="70" fill="#9c6b3c" /><text x="100" y={v.on === 'under' ? 128 : 54} fontSize="48" textAnchor="middle">{v.e}</text></svg>
    case 'flag': return <Flag code={v.code} />
    case 'map': return (
      <figure className="text-center"><svg viewBox="0 0 470 320" className="h-[min(36vh,250px)] max-w-full" role="img" aria-label="Peta ringkas negeri di Malaysia">
        <rect width="470" height="320" rx="20" fill="#bfe3ff" />
        {STATES.map(([id, name, x, y]) => { const on = v.on.includes(id), big = id === 'SWK' || id === 'SBH', w = big ? (id === 'SWK' ? 112 : 84) : 64, X = id === 'SWK' ? 292 : id === 'SBH' ? 372 : 10 + x * 66, Y = id === 'SWK' ? 180 : id === 'SBH' ? 102 : 10 + y * 60; return <g key={id}><rect x={X} y={Y} width={w} height={big ? 72 : 54} rx="12" fill={on ? '#ffd166' : '#a8e0a0'} stroke={on ? '#d9467f' : '#fff'} strokeWidth={on ? 5 : 3} />{on ? <text x={X + w / 2} y={Y + (big ? 48 : 38)} fontSize="26" textAnchor="middle">⭐</text> : <text x={X + w / 2} y={Y + (big ? 41 : 32)} fontSize="11" fontWeight="700" textAnchor="middle" fill="#2c5a3a">{name}</text>}</g> })}
      </svg><figcaption className="text-sm text-soft">Peta ringkas, bukan mengikut skala</figcaption></figure>
    )
  }
}
const Objs = ({ e, n, gone = 0 }: { e: string; n: number; gone?: number }) => <span className="flex max-w-[190px] flex-wrap justify-center rounded-2xl bg-white/80 px-2 py-1">{Array.from({ length: n }, (_, i) => <span key={i} className="relative" style={i >= n - gone ? { opacity: 0.3 } : undefined}>{e}{i >= n - gone && <b className="absolute inset-0 grid place-items-center text-pinkd opacity-100">✕</b>}</span>)}</span>
function Flag({ code }: { code: string }) {
  return (
    <svg viewBox="0 0 280 140" className="h-[min(26vh,160px)] rounded-lg shadow-lg" role="img" aria-label="Bendera">
      {code === 'my' && <>{Array.from({ length: 14 }, (_, i) => <rect key={i} y={i * 10} width="280" height="10.200" fill={i % 2 ? '#fff' : '#cc0001'} />)}<rect width="140" height="80" fill="#010066" /><circle cx="57" cy="40" r="28" fill="#fc0" /><circle cx="66" cy="40" r="25" fill="#010066" /><polygon points={star(14, 84, 40, 25, 11)} fill="#fc0" /></>}
      {code === 'jp' && <><rect width="280" height="140" fill="#fff" /><circle cx="140" cy="70" r="42" fill="#bc002d" /></>}
      {code === 'id' && <><rect width="280" height="140" fill="#fff" /><rect width="280" height="70" fill="#ce1126" /></>}
      {code === 'th' && <><rect width="280" height="140" fill="#a51931" /><rect y="23.300" width="280" height="93.400" fill="#fff" /><rect y="46.700" width="280" height="46.600" fill="#2d2a4a" /></>}
    </svg>
  )
}
