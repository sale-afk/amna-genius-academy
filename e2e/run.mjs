// Ujian menyeluruh: mainkan SETIAP aktiviti sampai tamat. Jalankan pelayan dahulu: npm run dev -- --port 5180
import { createRequire } from 'node:module'
import { readFileSync, readdirSync } from 'node:fs'
import { playRun } from './solve.mjs'
const { chromium } = createRequire(import.meta.url)('playwright')
const url = process.env.URL ?? 'http://localhost:5180/', wrong = +(process.env.WRONG ?? 0), only = process.env.ONLY
const b = await chromium.launch(), N = +(process.env.N ?? 6), errors = [], stats = {}
const boot = async () => { const c = await b.newContext({ viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e))); p.on('console', (m) => m.type() === 'error' && errors.push(m.text())); await p.goto(url); await p.click('[data-start]'); await p.waitForSelector('[data-module]'); await p.evaluate(() => window.__aga.settings({ motion: false, limitMin: 0, voice: false })); return p }
const first = await boot(), [si, sn] = (process.env.SHARD ?? "0/1").split("/").map(Number)
const ids = (await first.evaluate(async () => (await import('/src/content/index.ts')).ACTIVITIES.map((a) => a.id))).filter((i) => !only || new RegExp(only).test(i)).concat(only ? [] : ['M'].flatMap(() => ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'].flatMap((w) => Array.from({ length: 10 }, (_, i) => `mission:${w}:${i}`))))
const mine = ids.filter((_, i) => i % sn === si), queue = [...mine], fail = []
await Promise.all(Array.from({ length: N }, async (_, k) => {
  const p = k ? await boot() : first
  while (queue.length) {
    const id = queue.shift()
    try {
      await p.evaluate((i) => { if (i.startsWith('mission:')) { const [, w, n] = i.split(':'); window.__aga.mission(w, +n) } else window.__aga.play(i) }, id)
      await p.waitForFunction(() => document.querySelector('[data-kind]') && window.__q && !document.querySelector('[data-won]')); await p.waitForTimeout(60)
      const r = await playRun(p, { wrong }); for (const x of r.kinds) stats[x] = (stats[x] ?? 0) + 1
    } catch (e) { const q = await p.evaluate(() => JSON.stringify(window.__q)).catch(() => ''); fail.push(`${id}: ${String(e).split('\n')[0]} :: ${q?.slice(0, 200)}`); await p.evaluate(() => { const x = document.querySelector('[data-exit]'); x?.click() }).catch(() => {}) }
  }
}))
console.log(`Dimainkan: ${mine.length - fail.length}/${mine.length}`, stats); if (fail.length) console.log(fail.join('\n')); if (errors.length) console.log('Ralat konsol:', [...new Set(errors)].slice(0, 10))
await b.close(); process.exit(fail.length || errors.length ? 1 : 0)
