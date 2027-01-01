import type { ReactNode } from 'react'
import { SHOP } from '../content'

/** Ilustrasi vektor asli untuk aplikasi ini. */
export function Amna({ outfit = 'o-pink', hat = 'h-none', tudung = true, size = 200, happy = true, wave = false }: { outfit?: string; hat?: string; tudung?: boolean; size?: number; happy?: boolean; wave?: boolean }) {
  const [c, c2] = SHOP.find((s) => s.id === outfit)?.c ?? ['#ff8fb8', '#ffc4dc'], h = SHOP.find((s) => s.id === hat)?.e
  const skin = '#f7cfa8', line = '#4a2f4f'
  return (
    <svg viewBox="0 0 200 240" width={size || "100%"} height={size ? size * 1.2 : undefined} role="img" aria-label="Amna">
      <ellipse cx="100" cy="232" rx="56" ry="7" fill="#43306b" opacity=".14" />
      <rect x="76" y="196" width="18" height="32" rx="9" fill="#fff" /><rect x="106" y="196" width="18" height="32" rx="9" fill="#fff" />
      <path d="M70 226q0-10 14-10t14 10v4H70zM102 226q0-10 14-10t14 10v4h-28z" fill="#7a4bd6" />
      <path d="M72 132 Q100 120 128 132 L146 204 Q100 220 54 204Z" fill={c} />
      <path d="M57 193 Q100 209 143 193 L146 204 Q100 220 54 204Z" fill={c2} />
      <circle cx="100" cy="166" r="5" fill={c2} /><circle cx="100" cy="184" r="5" fill={c2} />
      <path d="M74 138 Q50 158 54 182" stroke={c} strokeWidth="17" strokeLinecap="round" fill="none" /><circle cx="54" cy="186" r="9" fill={skin} />
      <g style={wave ? { transformOrigin: '128px 140px', animation: 'sway 1s ease-in-out infinite' } : undefined}>
        {wave ? <><path d="M127 140 Q152 130 158 104" stroke={c} strokeWidth="17" strokeLinecap="round" fill="none" /><circle cx="159" cy="97" r="10" fill={skin} /></>
          : <><path d="M126 138 Q150 158 146 182" stroke={c} strokeWidth="17" strokeLinecap="round" fill="none" /><circle cx="146" cy="186" r="9" fill={skin} /></>}
      </g>
      {tudung ? (
        <><path d="M100 14 C48 14 38 60 42 96 C44 126 62 148 100 150 C138 148 156 126 158 96 C162 60 152 14 100 14Z" fill={c2} /><path d="M46 104 C52 134 74 148 100 150 C126 148 148 134 154 104 C150 142 128 158 100 160 C72 158 50 142 46 104Z" fill={c} opacity=".55" /></>
      ) : (
        <><path d="M100 16 C52 16 44 58 48 92 Q40 126 54 138 Q70 120 64 84 L136 84 Q130 120 146 138 Q160 126 152 92 C156 58 148 16 100 16Z" fill="#5b3a2e" /><rect x="90" y="122" width="20" height="18" rx="8" fill={skin} /></>
      )}
      <ellipse cx="100" cy="84" rx="43" ry="42" fill={skin} />
      {!tudung && <path d="M57 78 Q70 44 104 44 Q138 46 143 78 Q124 66 108 54 Q90 72 57 78Z" fill="#5b3a2e" />}
      {tudung && <path d="M57 78 Q66 42 100 42 Q134 42 143 78 Q128 54 100 54 Q72 54 57 78Z" fill={c} opacity=".8" />}
      <g style={{ transformOrigin: '100px 88px', animation: 'blink 4.5s infinite' }}>
        <ellipse cx="83" cy="88" rx="7" ry="9" fill={line} /><ellipse cx="117" cy="88" rx="7" ry="9" fill={line} />
        <circle cx="85.500" cy="84.500" r="2.800" fill="#fff" /><circle cx="119.500" cy="84.500" r="2.800" fill="#fff" />
      </g>
      <path d="M75 74q7-5 14-1M111 73q7-4 14 1" stroke={line} strokeWidth="2.600" strokeLinecap="round" fill="none" />
      <ellipse cx="71" cy="101" rx="8" ry="5" fill="#ff8fa3" opacity=".55" /><ellipse cx="129" cy="101" rx="8" ry="5" fill="#ff8fa3" opacity=".55" />
      {happy ? <path d="M87 103 Q100 120 113 103 Q100 107 87 103Z" fill="#c2415f" /> : <path d="M91 110 Q100 105 109 110" stroke={line} strokeWidth="3" strokeLinecap="round" fill="none" />}
      {h && <text x="100" y="32" fontSize="38" textAnchor="middle">{h}</text>}
    </svg>
  )
}

export function Siti({ size = 90, talking = false }: { size?: number; talking?: boolean }) {
  const line = '#3f2b56', skin = '#f3c69d'
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label="Cik Siti" style={{ flex: 'none' }}>
      <defs><clipPath id="cs"><circle cx="60" cy="60" r="58" /></clipPath></defs>
      <circle cx="60" cy="60" r="58" fill="#d9efff" />
      <g clipPath="url(#cs)">
        <path d="M14 126 Q18 92 60 90 Q102 92 106 126Z" fill="#7a4bd6" /><path d="M48 92 L60 112 L72 92Z" fill="#fff" />
        <path d="M60 10 C26 10 20 44 23 66 C25 88 38 100 60 104 C82 100 95 88 97 66 C100 44 94 10 60 10Z" fill="#c9a7ff" />
        <path d="M26 74 C32 94 46 102 60 104 C74 102 88 94 94 74 C92 102 76 112 60 114 C44 112 28 102 26 74Z" fill="#a77bf3" />
        <ellipse cx="60" cy="56" rx="28" ry="29" fill={skin} />
        <path d="M32 52 Q38 27 60 27 Q82 27 88 52 Q78 35 60 35 Q42 35 32 52Z" fill="#a77bf3" />
        <g style={{ transformOrigin: '60px 58px', animation: 'blink 5s infinite' }}><ellipse cx="49" cy="58" rx="4" ry="5.500" fill={line} /><ellipse cx="71" cy="58" rx="4" ry="5.500" fill={line} /><circle cx="50.500" cy="56" r="1.600" fill="#fff" /><circle cx="72.500" cy="56" r="1.600" fill="#fff" /></g>
        <g fill="none" stroke="#d9467f" strokeWidth="2.200"><circle cx="49" cy="58" r="10" /><circle cx="71" cy="58" r="10" /><path d="M59 57h2" /></g>
        <ellipse cx="40" cy="69" rx="5" ry="3" fill="#ff8fa3" opacity=".6" /><ellipse cx="80" cy="69" rx="5" ry="3" fill="#ff8fa3" opacity=".6" />
        <path d="M51 71 Q60 82 69 71 Q60 74 51 71Z" fill="#b8385a" style={talking ? { transformOrigin: '60px 72px', animation: 'talk .28s infinite' } : undefined} />
      </g>
    </svg>
  )
}

const ICONS: Record<string, ReactNode> = {
  bm: <><rect x="14" y="20" width="72" height="58" rx="8" fill="#fff" /><path d="M50 22v56" stroke="#ffc4dc" strokeWidth="4" /><text x="32" y="60" fontSize="30" fontWeight="800" textAnchor="middle" fill="#d9467f" fontFamily="Baloo 2">A</text><text x="68" y="60" fontSize="30" fontWeight="800" textAnchor="middle" fill="#7a4bd6" fontFamily="Baloo 2">a</text></>,
  en: <><circle cx="42" cy="46" r="32" fill="#fff" /><path d="M26 74l-6 16 20-10z" fill="#fff" /><text x="42" y="56" fontSize="28" fontWeight="800" textAnchor="middle" fill="#1f6fb8" fontFamily="Baloo 2">Hi!</text><circle cx="76" cy="68" r="17" fill="#ffd166" /><path d="M69 70q7 7 14 0" stroke="#43306b" strokeWidth="3" fill="none" strokeLinecap="round" /><circle cx="71" cy="64" r="2.200" fill="#43306b" /><circle cx="81" cy="64" r="2.200" fill="#43306b" /></>,
  mt: <><rect x="12" y="44" width="36" height="36" rx="8" fill="#ffd166" /><rect x="52" y="44" width="36" height="36" rx="8" fill="#7cc4ff" /><rect x="32" y="10" width="36" height="36" rx="8" fill="#ff8fb8" /><g fontSize="26" fontWeight="800" fill="#fff" textAnchor="middle" fontFamily="Baloo 2"><text x="50" y="37">1</text><text x="30" y="71" fill="#43306b">2</text><text x="70" y="71" fill="#43306b">3</text></g></>,
  sn: <><path d="M40 14h20v24l24 40q5 10-7 10H23q-12 0-7-10l24-40z" fill="#fff" /><path d="M29 60h42l12 20q3 6-5 6H22q-8 0-5-6z" fill="#7a4bd6" /><circle cx="42" cy="72" r="5" fill="#ffc4dc" /><circle cx="58" cy="67" r="4" fill="#ffd166" /><circle cx="64" cy="78" r="3" fill="#fff" /><rect x="36" y="9" width="28" height="9" rx="4" fill="#43306b" /></>,
  as: <><circle cx="50" cy="50" r="38" fill="#7cc4ff" /><path d="M26 30q14-12 26-6t4 18-20 8-18-4 8-16zM56 58q14-8 26 0-4 18-20 24-12-6-6-24z" fill="#3fae7a" /><path d="M50 12a38 38 0 0 1 0 76 46 46 0 0 0 0-76z" fill="#43306b" opacity=".1" /></>,
  sk: <><path d="M50 14c-24 0-40 16-40 36s16 36 36 36c8 0 9-6 6-11s0-10 8-10h12c10 0 18-7 18-18 0-20-18-33-40-33z" fill="#fff" /><circle cx="30" cy="42" r="7" fill="#d9467f" /><circle cx="46" cy="28" r="7" fill="#ffd166" /><circle cx="66" cy="32" r="7" fill="#1f9bd6" /><circle cx="28" cy="62" r="7" fill="#3fae7a" /></>,
  ks: <><path d="M50 86C8 58 12 24 32 20c10-2 16 6 18 12 2-6 8-14 18-12 20 4 24 38-18 66z" fill="#d9467f" /><path d="M18 52h18l6-12 9 24 7-14h22" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>,
  kh: <><path d="M12 48L50 16l38 32-6 7-32-27-32 27z" fill="#d9467f" /><path d="M22 50l28-23 28 23v36H22z" fill="#fff" /><rect x="42" y="58" width="17" height="28" rx="3" fill="#7a4bd6" /><rect x="27" y="56" width="11" height="12" rx="2" fill="#7cc4ff" /><rect x="63" y="56" width="11" height="12" rx="2" fill="#7cc4ff" /></>,
}
export const ModuleIcon = ({ id, size = 84 }: { id: string; size?: number }) => <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={{ filter: 'drop-shadow(0 5px 3px rgba(67,48,107,.25))' }}>{ICONS[id]}</svg>

export function Cloud({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return <svg viewBox="0 0 120 60" className={className} style={style} aria-hidden="true"><path d="M24 54a18 18 0 0 1 2-36 26 26 0 0 1 48-6 20 20 0 0 1 24 20 12 12 0 0 1-2 22z" fill="#fff" /></svg>
}
/** Latar pemandangan pastel: langit, bukit dan awan bergerak. */
export function Scenery() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true" style={{ background: 'linear-gradient(#bfe3ff 0%, #e4dcff 45%, #ffe3ef 75%)' }}>
      <Cloud className="absolute top-[6%] w-40 opacity-90" style={{ animation: 'drift 70s linear infinite', animationDelay: '-20s' }} />
      <Cloud className="absolute top-[20%] w-28 opacity-70" style={{ animation: 'drift 95s linear infinite', animationDelay: '-60s' }} />
      <svg viewBox="0 0 1200 300" preserveAspectRatio="none" className="absolute bottom-0 h-[34%] w-full">
        <path d="M0 120Q200 10 430 110T860 90T1200 120V300H0Z" fill="#dccbff" /><path d="M0 190Q260 80 560 180T1200 160V300H0Z" fill="#ffc9de" /><path d="M0 250Q320 170 660 240T1200 230V300H0Z" fill="#ffb3cf" />
      </svg>
    </div>
  )
}
const BG: Record<string, [string, string, ReactNode?]> = {
  taman: ['#cdeeff', '#a8e0a0'], laut: ['#bfe9ff', '#4fb3e8'], hujan: ['#a9b8d4', '#8fbf9a'], sungai: ['#cdeeff', '#7cc8ee', <path key="b" d="M0 46Q50 38 100 46V54H0Z" fill="#8fd08a" />], kelas: ['#fff1d6', '#e0b98a', <rect key="b" x="28" y="8" width="44" height="24" rx="2" fill="#3c7a5c" stroke="#a36f3f" strokeWidth="2" />],
  bilik: ['#ffe0ee', '#e9c9a8', <rect key="w" x="8" y="8" width="18" height="20" rx="2" fill="#bfe3ff" stroke="#fff" strokeWidth="2" />], rumah: ['#fff0d9', '#dcb58c', <rect key="w" x="8" y="8" width="18" height="20" rx="2" fill="#bfe3ff" stroke="#fff" strokeWidth="2" />], dapur: ['#e6f7f2', '#cfd8e6', <g key="k"><rect x="0" y="50" width="100" height="22" fill="#fff" stroke="#b9c6d8" /><rect x="0" y="48" width="100" height="4" fill="#9c7b5a" /></g>],
}
export function SceneBg({ bg }: { bg: string }) {
  const [a, b, x] = BG[bg] ?? BG.taman
  return <svg viewBox="0 0 100 75" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true"><rect width="100" height="75" fill={a} /><path d={['bilik', 'rumah', 'kelas', 'dapur'].includes(bg) ? 'M0 50H100V75H0Z' : 'M0 46Q30 38 55 46T100 44V75H0Z'} fill={b} />{x}</svg>
}
export function Confetti() {
  const c = ['#ff8fb8', '#a77bf3', '#7cc4ff', '#ffd166', '#5fd6b4']
  return <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">{Array.from({ length: 42 }, (_, i) => <i key={i} className="absolute top-0 block rounded-sm" style={{ left: `${(i * 37) % 100}%`, width: 9 + (i % 3) * 4, height: 13, background: c[i % 5], animation: `fall ${2.4 + (i % 7) * 0.35}s linear ${(i % 9) * 0.14}s both` }} />)}</div>
}
export function Castle({ parts }: { parts: boolean[] }) {
  const f = (i: number) => (parts[i] ? 1 : 0.16)
  return (
    <svg viewBox="0 0 300 200" className="w-full" role="img" aria-label="Istana">
      <g opacity={f(3)}>{['#ff8fb8', '#ffd166', '#5fd6b4', '#7cc4ff', '#a77bf3'].map((c, i) => <path key={c} d={`M${30 + i * 9} 190a${120 - i * 9} ${130 - i * 9} 0 0 1 ${240 - i * 18} 0`} stroke={c} strokeWidth="9" fill="none" />)}</g>
      <rect x="95" y="100" width="110" height="90" rx="4" fill="#ffe3ef" stroke="#d9a7c7" strokeWidth="3" /><path d="M95 100v-14h16v14h14v-14h16v14h18v-14h16v14h14v-14h16v14z" fill="#ffc4dc" />
      <g opacity={f(1)}>{[62, 198].map((x) => <g key={x}><rect x={x} y="74" width="40" height="116" rx="4" fill="#dccbff" stroke="#a77bf3" strokeWidth="3" /><path d={`M${x - 6} 76L${x + 20} 30l26 46z`} fill="#7a4bd6" /><rect x={x + 13} y="98" width="14" height="20" rx="7" fill="#ffd166" /></g>)}</g>
      <g opacity={f(0)}><path d="M130 190v-34a20 20 0 0 1 40 0v34z" fill="#9c6b3c" /><circle cx="162" cy="172" r="3" fill="#ffd166" /></g>
      <g opacity={f(2)}><path d="M150 86V34" stroke="#43306b" strokeWidth="4" /><path d="M152 36l36 11-36 12z" fill="#d9467f" /></g>
    </svg>
  )
}
