// Ujian aliran: petunjuk, autosimpan, ganjaran, harian, kedai, suara, ibu bapa, eksport, had masa. Perlu pelayan dev di :5180
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { playRun, solve } from './solve.mjs'
const { chromium } = createRequire(import.meta.url)('playwright')
const dir = process.env.SHOTS ?? 'e2e/shots', url = process.env.URL ?? 'http://localhost:5180/', only = process.env.ONLY, errs = []
mkdirSync(dir, { recursive: true })
const b = await chromium.launch(); let bad = 0
const ok = (n, v, d = '') => { if (!v) bad++; console.log(v ? '  ✓' : '  ✗', n, v ? '' : d) }
const open = async (init) => { const c = await b.newContext({ viewport: { width: 820, height: 1180 }, acceptDownloads: true, timezoneId: 'Asia/Kuala_Lumpur' }); if (init) await c.addInitScript(init); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e))); await p.goto(url); await p.click('[data-start]'); await p.waitForSelector('[data-module]'); return p }
const get = (p) => p.evaluate(() => window.__aga.get()), shot = (p, n, o) => p.screenshot({ path: `${dir}/${n}.png`, ...o }), play = async (p, id) => { await p.evaluate((i) => window.__aga.play(i), id); await p.waitForSelector('[data-kind]'); await p.waitForTimeout(80) }
const T = {
  async petunjuk() {
    const p = await open(); await play(p, 'mt.tambahtolak-misi').catch(() => {}); if (!(await p.locator('[data-kind]').count())) return ok('mula', false)
    const q = await p.evaluate(() => window.__q), n0 = await p.locator('[role=progressbar] i').count()
    const pick = () => p.locator(`[data-choice]:not([data-choice="${q.a}"]):enabled`).first()
    await pick().click(); ok('salah 1: galakan tanpa petunjuk', await p.locator('[role=status]').count() && !(await p.locator('[data-hint]').count())); await pick().click().catch(() => {}); ok('salah 2: petunjuk visual', await p.locator('[data-hint]').count())
    if (await pick().count()) await pick().click(); await shot(p, 'petunjuk'); const steps = await p.locator('[data-steps]').count()
    await p.click(`[data-choice="${q.a}"]`); await p.waitForSelector('[data-won]'); const s = +(await p.getAttribute('[data-won]', 'data-won')); ok('bintang dikurangkan, bukan hilang', s === (steps ? 1 : 2), s); await shot(p, 'betul'); await p.click('[data-next-round]'); await p.waitForTimeout(100)
    ok(steps ? 'soalan pengukuhan ditambah' : 'tiada langkah kerana pilihan habis', !steps || (await p.locator('[role=progressbar] i').count()) > n0)
  },
  async sambung() {
    const p = await open(); await p.click('[data-module="bm"]'); await p.click('[data-activity] >> nth=0'); await p.waitForTimeout(100); await solve(p); await p.waitForTimeout(500); const a = await get(p)
    await p.reload(); await p.waitForSelector('[data-resume]'); const c = await get(p); ok('bintang kekal selepas muat semula', c.stars === a.stars && c.stars === 3, c.stars); await p.click('[data-resume]'); await p.waitForTimeout(100); ok('sambung di soalan 2', (await p.getAttribute('[data-kind]', 'data-round')) === '1'); await playRun(p); await p.waitForTimeout(600); await shot(p, 'siap'); const d = await get(p); await p.click('[data-finish]')
    const again = await (async () => { await p.click('[data-module="bm"]'); await p.click('[data-activity] >> nth=0'); await p.waitForTimeout(100); await playRun(p); return get(p) })(); ok('tiada ganjaran berganda', again.stars === d.stars, `${d.stars}->${again.stars}`)
  },
  async seret() {
    const p = await open(); await play(p, 'bm-puz-eja').catch(() => {}); const id = await p.evaluate(async () => (await import('/src/content/index.ts')).ACTIVITIES.find((a) => a.gen === 'dragWordMs').id); await play(p, id); const q = await p.evaluate(() => window.__q)
    for (const [i, it] of q.items.entries()) { const a = await p.locator(`[data-item="${i}"]`).boundingBox(), t = await p.locator(`[data-bin="${it[1]}"]`).boundingBox(); await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(t.x + t.width / 2, t.y + t.height / 2, { steps: 6 }); await p.mouse.up() } ok('seret dengan jari/tetikus', await p.locator('[data-won="3"]').count())
  },
  async misi() {
    const p = await open(); await p.click('[data-nav="worlds"]'); await p.click('[data-world="w1"]'); await p.waitForTimeout(300); await shot(p, 'peta'); ok('misi 2 berkunci', await p.locator('[data-mission="1"]').isDisabled())
    await p.evaluate(() => window.__aga.settings({ voice: false })); for (let i = 0; i < 10; i++) { await p.click(`[data-mission="${i}"]`); await p.waitForTimeout(80); await playRun(p); if (i === 0) await p.waitForTimeout(400); await p.click('[data-finish]') }
    const a = await get(p); ok('10 misi siap memberi trofi', a.trophies.includes('w1'), a.trophies); ok('bonus dan bintang direkod', a.stars >= 250, a.stars); await shot(p, 'peta-siap')
    await p.click('[data-nav="worlds"]'); await p.click('[data-open-world="w4"]:enabled'); await p.click('[data-confirm-world]'); ok('dunia baharu dibuka dengan bintang', (await get(p)).worlds.includes('w4'))
    await p.click('[data-nav="room"]'); const s0 = (await get(p)).stars; await p.click('[data-item-id]:not([aria-pressed="true"]) >> nth=0'); await p.click('[data-buy]'); ok('beli pakaian menolak bintang', (await get(p)).stars < s0); await p.click('[data-tab="pet"]'); await p.click('[data-item-id] >> nth=0'); await p.click('[data-buy]'); await p.click('[data-tab="room"]'); await p.waitForTimeout(300); await shot(p, 'bilik')
  },
  async harian() {
    const p = await open(); await p.click('[data-daily]'); const ids = await p.$$eval('[data-seg]', (x) => x.map((e) => e.dataset.seg)), n = (await get(p)).daily.segs; await p.evaluate(() => window.__aga.settings({ voice: false }))
    ok('lima soalan bagi empat subjek', n.filter((s) => s.n === 5).length === 4, JSON.stringify(n.map((s) => [s.id, s.n])))
    for (const id of ids) { await p.click(`[data-seg="${id}"]`); await p.waitForTimeout(80); await playRun(p); await p.click('[data-finish]') }
    const a = await get(p); ok('1 berlian', a.gems === 1, a.gems); await p.click('[data-gift]'); await p.waitForTimeout(300); await shot(p, 'harian'); ok('pelekat', (await get(p)).stickers.length === 1); await p.click('[data-nav="awards"]'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-cert]')]); await d.saveAs(`${dir}/sijil.png`); ok('sijil dimuat turun', true); await p.waitForTimeout(200); await shot(p, 'hadiah')
  },
  async suara() {
    const p = await open(() => { let n = 0; class R { start() { setTimeout(() => { this.onstart?.(); const q = window.__q, heard = n++ ? q.a : 'zzz'; this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: heard, confidence: 1 }], { isFinal: true })] }); this.onend?.() }, 50) } stop() {} abort() {} } window.SpeechRecognition = window.webkitSpeechRecognition = R })
    await p.evaluate(() => window.__aga.settings({ mic: true })); await play(p, await p.evaluate(async () => (await import('/src/content/index.ts')).ACTIVITIES.find((a) => a.gen === 'voiceAnimalEn').id)); ok('butang mikrofon', await p.locator('[data-mic]').count()); await shot(p, 'suara'); await p.click('[data-mic]'); await p.waitForTimeout(300); ok('salah sebut: pilihan sentuhan muncul', await p.locator('[data-choice]').count()); await p.click('[data-mic]:enabled'); await p.waitForSelector('[data-won="2"]'); ok('suara betul diterima (pengecaman disimulasi)', true)
  },
  async siti() {
    const p = await open(); await p.click('[data-siti]'); await p.click('[data-chip] >> nth=0'); await p.waitForTimeout(700); ok('Cik Siti menjawab', await p.locator('[data-reply]').count()); await shot(p, 'siti')
  },
  async ibubapa() {
    const p = await open()
    // Sejarah tiruan 20 hari untuk melihat carta
    await p.evaluate(async () => { const { put } = await import('/src/lib/db.ts'), c = await import('/src/content/index.ts'), a = window.__aga.get(); const skills = {}; for (let d = 20; d >= 0; d--) for (let m = 0; m < 8; m += 1 + (d % 3)) { const act = c.ACTIVITIES.filter((x) => x.module === c.MODULES[m].id)[d % 9], q = 8, ok = Math.min(8, 4 + ((d * 3 + m) % 4) + (d < 7 ? 1 : 0)); await put('logs', { id: `t${d}-${m}`, profile: a.id, name: a.name, start: Date.now() - d * 864e5 - m * 6e5, dur: 240 + m * 30, module: act.module, topic: act.topic, game: act.game, title: act.title, q, ok, wrong: q - ok, hints: 1, stars: ok * 3, level: 1, done: true }); skills[act.topic] = { ...(a.skills[act.topic] ?? {}), level: 1, recent: Array.from({ length: 10 }, (_, i) => i < ok + 1 ? 1 : 0), sessions: [] } } void skills })
    for (let i = 0; i < 2; i++) { await play(p, ['mt.nombor-misi', 'bm.huruf-misi'][i]).catch(() => {}); await playRun(p, { wrong: i }); await p.click('[data-finish]') }
    await p.click('[data-parent]'); const pin = async (s) => { for (const d of s) await p.click(`[data-pin="${d}"]`); await p.waitForTimeout(450) }; await pin('2580'); await pin('2580'); ok('PIN dicipta', await p.locator('[data-ptab]').count()); await p.waitForTimeout(400); await shot(p, 'ibu-minggu', { fullPage: true })
    for (const x of ['day', 'month', 'year']) { await p.click(`[data-period="${x}"]`); await p.waitForTimeout(150); ok('laporan ' + x, await p.locator('[data-tiles]').count()) } await p.click('[data-period="month"]'); await p.waitForTimeout(200); await shot(p, 'ibu-bulan', { fullPage: true })
    for (const [k, e] of [['xlsx', 'xlsx'], ['pdf', 'pdf']]) { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.click(`[data-${k}]`)]); await d.saveAs(`${dir}/laporan.${e}`); ok('eksport ' + k, d.suggestedFilename().endsWith(e)) }
    for (const t of ['topik', 'rekod', 'tetapan', 'profil']) { await p.click(`[data-ptab="${t}"]`); await p.waitForTimeout(200); await shot(p, 'ibu-' + t); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(`${t} muat skrin`, o <= 0, o) }
    await p.fill('#anak-baharu', 'Sara'); await p.getByText('Tambah profil').click(); await p.waitForTimeout(200); ok('profil kedua', (await get(p)).name === 'Sara' && (await get(p)).stars === 0); await p.getByText('Guna profil ini').first().click(); ok('tukar profil', (await get(p)).name === 'Amna')
    await p.click('[data-ptab="tetapan"]'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-backup]')]); await d.saveAs(`${dir}/sandaran.json`); await p.setInputFiles('#pulih', `${dir}/sandaran.json`); await p.getByText('Sandaran dipulihkan').waitFor(); ok('sandaran dan pemulihan', true)
    await p.click('[data-leave-parent]'); await p.click('[data-parent]'); await pin('1111'); ok('PIN salah ditolak', !(await p.locator('[data-ptab]').count()))
  },
  async masa() {
    const p = await open(); await p.evaluate(() => { const a = window.__aga.get(), d = new Date(), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; window.__aga.set({ ...a, usage: { ...a.usage, [k]: 3600 } }) }); await p.waitForTimeout(200); ok('had harian mengunci', await p.locator('[data-limit]').count()); await shot(p, 'had')
    const c = await b.newContext({ viewport: { width: 820, height: 1180 } }), r = await c.newPage(); await r.clock.install(); await r.goto(url); await r.click('[data-start]'); for (let i = 0; i < 21 && !(await r.locator('[data-rest]').count()); i++) { await r.mouse.click(5, 300); await r.clock.runFor(60000) } ok('peringatan rehat 20 minit', await r.locator('[data-rest]').count()); await r.clock.resume().catch(() => {}); await shot(r, 'rehat')
  },
}
await Promise.all(Object.entries(T).filter(([k]) => !only || only.split(',').includes(k)).map(async ([k, f]) => { try { await f() } catch (e) { bad++; console.log('  ✗', k, String(e).slice(0, 500)) } }))
if (errs.length) { bad++; console.log('Ralat halaman', [...new Set(errs)]) }
await b.close(); console.log(bad ? `GAGAL: ${bad}` : 'SEMUA LULUS'); process.exit(bad ? 1 : 0)
