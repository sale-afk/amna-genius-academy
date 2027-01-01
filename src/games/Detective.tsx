import { useMemo, useState } from 'react'
import type { Diff, SceneItem, Spot } from '../content/types'
import { sfx, speak } from '../lib/audio'
import { SceneBg } from '../ui/Art'
import type { GP } from './shared'

const Ring = () => <span className="pointer-events-none absolute left-1/2 top-1/2 h-[125%] min-h-12 w-[125%] min-w-12 -translate-x-1/2 -translate-y-1/2 animate-pop rounded-full border-[6px] border-pinkd" />
function Scene({ bg, items, found, onTap, glow, name, disabled }: { bg: string; items: SceneItem[]; found: number[]; onTap: (i: number) => void; glow: number; name: string; disabled: boolean }) {
  return (
    <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden rounded-[26px] border-[6px] border-white shadow-lg" style={{ containerType: 'inline-size', maxWidth: 'max(300px, 100vh)' }} data-scene={name}>
      <SceneBg bg={bg} />
      {items.map(([e, x, y, s], i) => (
        <button key={i} type="button" data-obj={i} disabled={disabled || found.includes(i)} aria-label={e || 'ruang kosong'} onClick={() => onTap(i)} className={`absolute grid min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full ${glow === i ? 'animate-glow' : ''}`} style={{ left: `${x}%`, top: `${y}%`, fontSize: `${s}cqw`, lineHeight: 1, width: `${s * 1.25}cqw`, height: `${s * 1.25}cqw` }}>
          <span>{e}</span>{found.includes(i) && <Ring />}
        </button>
      ))}
    </div>
  )
}
const Count = ({ n, of }: { n: number; of: number }) => <p className="display text-center text-2xl" aria-live="polite">{Array.from({ length: of }, (_, i) => <span key={i} className={i < n ? '' : 'opacity-25 grayscale'}>🔎</span>)} {n}/{of}</p>

export function SpotGame({ q, api }: GP<Spot>) {
  const goal = useMemo(() => q.scene.flatMap((s, i) => (s[4] ? [i] : [])), [q]), [found, setFound] = useState<number[]>([])
  const left = goal.find((g) => !found.includes(g)) ?? -1
  return (
    <div className="mx-auto max-w-[620px] space-y-3">
      <Scene bg={q.bg} items={q.scene} name="a" found={found} disabled={api.done} glow={api.guided ? left : -1} onTap={(i) => {
        if (!goal.includes(i)) return api.miss()
        const f = [...found, i]; setFound(f); sfx('pop'); speak(q.scene[i][4]!, api.lang); if (f.length === goal.length) api.win()
      }} />
      <Count n={found.length} of={goal.length} />
      <p className="min-h-7 text-center text-lg font-bold">{found.map((i) => `${q.scene[i][0]} ${q.scene[i][4]}`).join(' · ')}</p>
    </div>
  )
}
export function DiffGame({ q, api }: GP<Diff>) {
  const other = useMemo(() => q.scene.map((s, i) => { const c = q.changes.find((c) => c[0] === i); return (c ? [c[1], ...s.slice(1)] : s) as SceneItem }), [q])
  const [found, setFound] = useState<number[]>([]), left = q.changes.find((c) => !found.includes(c[0]))?.[0] ?? -1
  const tap = (i: number) => { if (!q.changes.some((c) => c[0] === i)) return api.miss(); const f = [...found, i]; setFound(f); sfx('pop'); if (f.length === q.changes.length) api.win() }
  const p = { bg: q.bg, found, onTap: tap, glow: api.guided || api.hint ? left : -1, disabled: api.done }
  return <div className="space-y-3"><div className="mx-auto grid max-w-[980px] gap-4 sm:grid-cols-2"><Scene {...p} items={q.scene} name="a" /><Scene {...p} items={other} name="b" /></div><Count n={found.length} of={q.changes.length} /></div>
}
