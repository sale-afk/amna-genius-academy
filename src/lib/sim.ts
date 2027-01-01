/** Simulasi pendidikan ringkas. Peraturan tetap: bahan, jarak sokongan, berat. Bukan pengiraan kejuruteraan sebenar. */
export const MATERIALS = {
  kertas: { name: 'Kertas', e: '📄', strength: 3, weight: 0.2, color: '#fffaf0', edge: '#d9cdb8' },
  kayu: { name: 'Kayu', e: '🪵', strength: 12, weight: 0.6, color: '#d9a066', edge: '#9c6b3c' },
  batu: { name: 'Batu', e: '🪨', strength: 14, weight: 1.6, color: '#b8bcc8', edge: '#7d8294' },
  besi: { name: 'Besi', e: '🔩', strength: 30, weight: 1, color: '#9fb6cf', edge: '#5c7592' },
} as const
export type Mat = keyof typeof MATERIALS
export interface SimResult { ok: boolean; at?: number; reason: string; code: string }

export function testBridge(deck: (Mat | null)[], pillars: number[], load: number): SimResult {
  const hole = deck.indexOf(null)
  if (hole >= 0) return { ok: false, at: hole, code: 'hole', reason: 'Ada lubang! Setiap petak perlu papan.' }
  const stops = [0, ...[...pillars].sort((a, b) => a - b), deck.length]
  let worst = { cap: Infinity, at: 0, len: 0, mat: 'kayu' as Mat }
  for (let i = 1; i < stops.length; i++) {
    const cells = deck.slice(stops[i - 1], stops[i]) as Mat[], len = cells.length
    if (!len) continue
    const weak = cells.reduce((m, c) => (MATERIALS[c].strength < MATERIALS[m].strength ? c : m))
    const own = cells.reduce((s, c) => s + MATERIALS[c].weight, 0) * 0.25
    const cap = MATERIALS[weak].strength / len - own
    if (cap < worst.cap) worst = { cap, at: (stops[i - 1] + stops[i]) / 2 - 0.5, len, mat: weak }
  }
  if (worst.cap >= load) return { ok: true, code: 'ok', reason: 'Kukuh! Berat dapat ditahan.' }
  return worst.mat === 'kertas'
    ? { ok: false, at: worst.at, code: 'weak', reason: 'Kertas terlalu lembut. Ia bengkok!' }
    : { ok: false, at: worst.at, code: 'span', reason: `Bahagian tanpa tiang terlalu panjang (${worst.len} petak). Ia melengkung!` }
}

export interface Block { w: 1 | 2 | 3; m: Mat }
export const blockWeight = (b: Block) => MATERIALS[b.m].weight * b.w
export function testTower(blocks: Block[], goal: number, wind: number): SimResult {
  if (blocks.length < goal) return { ok: false, code: 'short', reason: `Menara belum cukup tinggi. Perlu ${goal} tingkat.` }
  for (let i = 1; i < blocks.length; i++) if (blocks[i].w > blocks[i - 1].w) return { ok: false, at: i, code: 'wide', reason: 'Blok atas lebih lebar daripada blok bawah. Ia tumbang!' }
  for (let i = 0; i < blocks.length - 1; i++) {
    const above = blocks.slice(i + 1).reduce((s, b) => s + blockWeight(b), 0)
    if (above > (MATERIALS[blocks[i].m].strength / 6) * blocks[i].w) return { ok: false, at: i, code: 'crush', reason: `Blok ${MATERIALS[blocks[i].m].name.toLowerCase()} ini penyek! Berat di atas terlalu banyak.` }
  }
  const total = blocks.reduce((s, b) => s + blockWeight(b), 0)
  if (total * blocks[0].w < wind * blocks.length) return { ok: false, at: blocks.length - 1, code: 'wind', reason: 'Angin menolaknya jatuh! Tapak perlu lebih lebar atau lebih berat.' }
  return { ok: true, code: 'ok', reason: 'Menara berdiri teguh walaupun angin kuat!' }
}

export function testAssembly(picked: Record<string, number>[], need: Record<string, number>, msgs: Record<string, string>): SimResult {
  for (const [k, min] of Object.entries(need)) {
    const sum = picked.reduce((s, p) => s + (p[k] ?? 0), 0)
    if (sum < min) return { ok: false, code: k, reason: msgs[k] }
  }
  return { ok: true, code: 'ok', reason: 'Berjaya!' }
}
