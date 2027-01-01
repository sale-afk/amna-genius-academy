// Jana ikon PNG daripada icon.svg: node e2e/icons.mjs
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const { chromium } = createRequire(import.meta.url)('playwright')
const svg = readFileSync('public/icon.svg', 'utf8'), b = await chromium.launch()
for (const [f, s, full] of [['icon-192', 192, 0], ['icon-512', 512, 0], ['icon-maskable', 512, 1], ['apple-touch-icon', 180, 1]]) {
  const p = await b.newPage({ viewport: { width: s, height: s } })
  await p.setContent(`<body style="margin:0;background:transparent">${(full ? svg.replace('rx="44" ', '') : svg).replace('<svg', `<svg width="${s}" height="${s}"`)}`)
  await p.screenshot({ path: `public/${f}.png`, omitBackground: !full }); await p.close()
}
await b.close()
