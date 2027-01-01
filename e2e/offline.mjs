// Ujian PWA: bina dahulu (npm run build), kemudian: npm run preview -- --port 5190
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const url = process.env.URL ?? 'http://localhost:5190/', b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true }), p = await c.newPage(), out = []
p.on('pageerror', (e) => out.push(String(e))); p.on('request', (r) => { const u = new URL(r.url()); if (!/localhost|^$/.test(u.hostname) && u.protocol.startsWith('http')) out.push('Permintaan luar: ' + r.url()) })
const ok = (n, v) => { if (!v) out.push(n); console.log(v ? '  ✓' : '  ✗', n) }
await p.goto(url); await p.click('[data-start]'); await p.waitForSelector('[data-module]'); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(800)
const m = await (await c.request.get(new URL('manifest.webmanifest', url).href)).json(); ok('manifest standalone dengan ikon', m.display === 'standalone' && m.icons.length >= 3); for (const i of m.icons) ok(i.src, (await c.request.get(new URL(i.src, url).href)).ok())
await c.setOffline(true); await p.reload(); await p.waitForSelector('[data-module]', { timeout: 8000 }); ok('buka semula tanpa Internet', true)
await p.click('[data-module="sn"]'); await p.click('[data-topic] >> nth=0'); await p.waitForSelector('[data-choice], [data-tile]'); ok('main tanpa Internet', true); ok('fon dimuatkan', await p.evaluate(() => document.fonts.check('20px Andika')))
for (const x of await p.$$('[data-choice]')) { if (await p.$('[data-won]')) break; await x.click({ timeout: 800 }).catch(() => {}) } await p.waitForTimeout(400); await p.click('[data-exit]'); await p.click('[data-back]').catch(() => {}); await p.click('[data-parent]'); for (const d of '12341234') { await p.click(`[data-pin="${d}"]`); await p.waitForTimeout(160) }
for (const k of ['xlsx', 'pdf']) { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.click(`[data-${k}]:enabled`)]); ok(`eksport ${k} luar talian`, !!(await d.path())) }
await b.close(); console.log(out.length ? out : 'SEMUA LULUS'); process.exit(out.length ? 1 : 0)
