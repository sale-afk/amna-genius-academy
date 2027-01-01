// Tangkap satu gambar bagi setiap jenis permainan. Guna: node e2e/shots.cjs <folder> [lebar] [tinggi]
const { chromium } = require('playwright'), [, , dir, w = 1180, h = 820] = process.argv
;(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: true }), p = await c.newPage()
  p.on('pageerror', (e) => console.log('RALAT', String(e))); await p.goto('http://localhost:5180/'); await p.screenshot({ path: `${dir}/00-mula.png` }); await p.click('[data-start]'); await p.waitForTimeout(700); await p.screenshot({ path: `${dir}/01-home.png`, fullPage: true })
  const acts = await p.evaluate(async () => { const m = await import('/src/content/index.ts'), seen = {}, out = []; for (const a of m.ACTIVITIES) { const r = a.rounds?.[0]; const k = r ? r.kind + (r.sim ?? r.mode ?? r.app ?? '') : a.gen ? 'gen-' + a.gen : ''; if (k && !seen[k]) { seen[k] = 1; out.push([k, a.id]) } } return out })
  for (const [k, id] of acts) { await p.evaluate((i) => window.__aga.play(i), id); await p.waitForTimeout(450); await p.screenshot({ path: `${dir}/g-${k}.png` }); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) console.log('MELIMPAH', k, o) }
  for (const s of ['worlds', 'daily', 'room', 'awards']) { await p.reload(); await p.waitForSelector('[data-nav]'); await p.click(`[data-nav="${s}"]`); await p.waitForTimeout(400); await p.screenshot({ path: `${dir}/s-${s}.png` }) }
  console.log(acts.map((a) => a[0]).join(' ')); await b.close()
})()
