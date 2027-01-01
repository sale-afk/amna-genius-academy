import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'

/** Service worker kecil: simpan semua fail binaan supaya aplikasi berjalan tanpa Internet. */
function offline(): Plugin {
  return {
    name: 'aga-offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_o, bundle) {
      const pub = readdirSync('public').filter((f) => !f.startsWith('.'))
      const built = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'index.html')
      const h = createHash('sha256')
      for (const f of Object.values(bundle)) h.update(f.fileName).update(f.type === 'chunk' ? f.code : f.source)
      for (const f of pub) h.update(readFileSync('public/' + f))
      const src = readFileSync('src/sw.template.js', 'utf8')
        .replace('__VERSION__', h.digest('hex').slice(0, 12))
        .replace('__FILES__', JSON.stringify(['./', ...new Set([...pub, ...built])]))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src })
    },
  }
}

export default defineConfig(({ mode }) => ({
  base: './',
  resolve: { alias: Object.fromEntries(['html2canvas', 'dompurify', 'canvg'].map((m) => [m, new URL('./src/kosong.js', import.meta.url).pathname])) },
  define: { __SINGLE__: JSON.stringify(mode === 'single') },
  plugins: [react(), tailwind(), mode === 'single' ? viteSingleFile() : offline()],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist', chunkSizeWarningLimit: 900 },
}))
