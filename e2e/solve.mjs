// Penyelesai automatik: bermain seperti kanak-kanak, membaca soalan semasa daripada window.__q (mod pembangunan sahaja).
const css = (s) => s.replace(/["\\]/g, '\\$&')
export async function solve(page, { wrong = 0 } = {}) {
  const q = await page.evaluate(() => window.__q), c = (s, o) => page.locator(s).first().click({ timeout: 6000, ...o })
  const choice = async (a, x) => { for (let i = 0; i < wrong; i++) { const o = page.locator(`[data-choice]:not([data-choice="${css(a)}"]):enabled`).first(); if (await o.count()) await o.click() } await c(`[data-choice="${css(a)}"]`) }
  switch (q.kind) {
    case 'mcq': case 'voice': await choice(q.a, q.x); break
    case 'clue': while (await page.locator('[data-next-clue]').count()) await c('[data-next-clue]'); await choice(q.a, q.x); break
    case 'words': for (let i = 0, n = 0; n < wrong && i < q.tokens.length; i++) if (i !== q.wrong) { await c(`[data-token="${i}"]`); n++ } await c(`[data-token="${q.wrong}"]`); break
    case 'arrange': {
      const pool = '[data-tile]:not([data-drop] [data-tile])'
      for (let w = 0; w < wrong; w++) { const r = [...q.tiles].reverse(); if (r.join() === q.tiles.join()) break; for (const t of r) { if (!(await page.locator('[data-drop]:not(:has([data-tile]))').count())) break; const l = page.locator(`[data-tile="${css(t)}"]:not([data-drop] *)`).first(); if (await l.count()) await l.click() } await page.waitForTimeout(600); await page.evaluate(() => { for (const e of document.querySelectorAll('[data-drop] [data-tile]')) e.click?.() }) ; while (await page.locator('[data-drop] [data-tile]').count()) await c('[data-drop] [data-tile]') }
      for (const t of q.tiles) await c(`[data-tile="${css(t)}"]:not([data-drop] *)`); break }
    case 'sort': for (let w = 0; w < wrong; w++) { await c('[data-item="0"]'); await c(`[data-bin="${q.items[0][1] === 0 ? 1 : 0}"]`); await page.waitForTimeout(480) } for (const [i, it] of q.items.entries()) { await c(`[data-item="${i}"]`); await c(`[data-bin="${it[1]}"]`) } break
    case 'spot': for (let w = 0; w < wrong; w++) await c(`[data-scene="a"] [data-obj="${q.scene.findIndex((s) => !s[4])}"]`); for (const [i, s] of q.scene.entries()) if (s[4]) await c(`[data-scene="a"] [data-obj="${i}"]`); break
    case 'diff': { const ids = q.changes.map((x) => x[0]); for (let w = 0; w < wrong; w++) await c(`[data-scene="a"] [data-obj="${q.scene.findIndex((_, i) => !ids.includes(i))}"]`); for (const i of ids) await c(`[data-scene="b"] [data-obj="${i}"]`); break }
    case 'memory': for (let i = 0; i < q.pairs.length; i++) { const l = page.locator(`[data-card="${i}"]`); await l.nth(0).click(); await l.nth(1).click(); await page.waitForTimeout(520) } break
    case 'story': { for (let n = 0; n < 12 && !(await page.locator('[data-story-end]').count()) && !(await page.locator('[data-won]').count()); n++) await c('[data-story="0"]'); if (await page.locator('[data-story-end]').count()) await c('[data-story-end]'); break }
    case 'experiment': for (const [i, it] of q.items.entries()) { const other = q.outcomes.find((o) => o[0] !== it[2])[0]; await c(`[data-outcome="${i % 2 ? it[2] : other}"]`); await c('[data-run]:enabled'); await page.getByText('Apa yang berlaku?').waitFor(); for (let w = 0; w < wrong; w++) await c(`[data-outcome="${other}"]`); await c(`[data-outcome="${it[2]}"]`); await c('[data-next]') } break
    case 'build':
      for (let w = 0; w < wrong; w++) { if (q.sim === 'bridge') { await c('[data-mat="kertas"]'); await c('[data-fill]') } else if (q.sim === 'tower') { if (!w) await c('[data-block="1"]') } else for (const i of q.slots.keys()) await c(`[data-slot="${i}"][data-opt="${q.slots[i].options.length - 1}"]`); await c('[data-test]:enabled'); await page.waitForFunction(() => document.querySelector('[data-test]:enabled') || document.querySelector('[data-won]'), null, { timeout: 9000 }); if (await page.locator('[data-won]').count()) return q }
      if (wrong >= 3) { await c('[data-solution]:enabled') }
      else if (q.sim === 'bridge') { await c('[data-mat="besi"]'); await c('[data-fill]'); for (const k of q.pillars === 1 ? [Math.floor(q.gap / 2)] : [2, 4].slice(0, q.pillars)) await c(`[data-pillar="${k}"]`, { force: true }) }
      else if (q.sim === 'tower') { await c('[data-mat="batu"]'); await c('[data-block="3"]'); await c('[data-block="2"]'); await c('[data-mat="kayu"]'); for (let i = 2; i < q.goal; i++) await c('[data-block="1"]') }
      else { const all = (i) => i === q.slots.length ? [[]] : q.slots[i].options.flatMap((_, k) => all(i + 1).map((r) => [k, ...r])); const good = all(0).find((p) => Object.entries(q.need).every(([k, m]) => p.reduce((s, o, i) => s + (q.slots[i].options[o][2][k] ?? 0), 0) >= m)); for (const [i, k] of good.entries()) await c(`[data-slot="${i}"][data-opt="${k}"]`) }
      await c('[data-test]:enabled'); break
    case 'draw': if (q.mode === 'free') { const b = await page.locator('[data-canvas]').boundingBox(); await page.mouse.move(b.x + b.width * .3, b.y + b.height * .4); await page.mouse.down(); await page.mouse.move(b.x + b.width * .6, b.y + b.height * .6, { steps: 5 }); await page.mouse.up() } else for (let i = 0; i < 3; i++) { await c(`[data-color] >> nth=${i}`); await page.locator(`[data-part="${i}"]`).dispatchEvent('click') } await c('[data-finish-draw]:enabled'); break
    case 'task': await c('[data-task-done]'); break
  }
  await page.locator('[data-won]').waitFor({ timeout: 12000 }); return q
}
/** Main sehingga skrin tamat. */
export async function playRun(page, opt = {}) {
  const kinds = []; let won = 0
  for (let n = 0; n < 40; n++) {
    const q = await solve(page, n === 0 ? opt : {}); kinds.push(q.kind); won += +(await page.locator('[data-won]').getAttribute('data-won'))
    await page.locator('[data-next-round]').click()
    await page.waitForFunction((id) => document.querySelector('[data-done]') || (window.__q && !document.querySelector('[data-won]')), q.id)
    await page.waitForTimeout(40); if (await page.locator('[data-done]').count()) return { kinds, won }
  }
  throw new Error('Tidak tamat')
}
