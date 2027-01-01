/* eslint-disable @typescript-eslint/no-explicit-any */
/** Simpan fail: pratonton Claude → kongsi (iPad/iPhone) → muat turun biasa. */
export async function saveFile(blob: Blob, filename: string): Promise<'ok' | 'batal' | 'gagal'> {
  const claude = (window as any).claude
  if (claude?.use) {
    try { const d = await claude.use('downloads'); if (d) { await d.save({ filename, data: blob }); return 'ok' } return 'gagal' } catch { return 'batal' }
  }
  const file = new File([blob], filename, { type: blob.type }), standalone = (navigator as any).standalone
  if (standalone && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: filename }); return 'ok' } catch (e) { return (e as Error).name === 'AbortError' ? 'batal' : 'gagal' } }
  const u = URL.createObjectURL(blob), a = document.createElement('a')
  a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000)
  return 'ok'
}
export async function certificate(name: string, title: string, date: string): Promise<Blob> {
  await Promise.all([document.fonts.load('800 90px "Baloo 2"'), document.fonts.load('400 40px Andika')]).catch(() => null)
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1130
  const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 1600, 1130)
  g.addColorStop(0, '#bfe3ff'); g.addColorStop(0.5, '#e4dcff'); g.addColorStop(1, '#ffd3e4'); x.fillStyle = g; x.fillRect(0, 0, 1600, 1130)
  x.fillStyle = '#fff'; x.beginPath(); x.roundRect(60, 60, 1480, 1010, 60); x.fill(); x.lineWidth = 10; x.strokeStyle = '#a77bf3'; x.beginPath(); x.roundRect(90, 90, 1420, 950, 44); x.stroke()
  x.textAlign = 'center'; x.fillStyle = '#6b3fc4'; x.font = '800 54px "Baloo 2"'; x.fillText('AMNA GENIUS ACADEMY', 800, 210)
  x.fillStyle = '#43306b'; x.font = '800 100px "Baloo 2"'; x.fillText('Sijil Pencapaian', 800, 340); x.font = '400 42px Andika'; x.fillText('Tahniah kepada', 800, 440)
  x.fillStyle = '#d9467f'; x.font = '800 130px "Baloo 2"'; x.fillText(name, 800, 590, 1300); x.fillStyle = '#43306b'; x.font = '400 42px Andika'; x.fillText('atas kejayaan', 800, 680)
  x.font = '800 64px "Baloo 2"'; x.fillText(title, 800, 780, 1300); x.font = '90px sans-serif'; x.fillText('⭐ 🏆 ⭐', 800, 910); x.font = '400 36px Andika'; x.fillText(date, 440, 980); x.fillText('Cik Siti', 1160, 980)
  return new Promise((r) => c.toBlob((b) => r(b!), 'image/png'))
}
