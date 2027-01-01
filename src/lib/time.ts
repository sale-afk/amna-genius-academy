const p = (n: number) => String(n).padStart(2, '0')
export const dayKey = (t: number | Date = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` }
export const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }
export const addDays = (t: number, n: number) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime() }
export const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu']
export const BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis']
export const fmtDate = (t: number) => { const d = new Date(t); return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}` }
export const fmtTime = (t: number) => { const d = new Date(t); return `${p(d.getHours())}:${p(d.getMinutes())}` }
export const fmtDur = (s: number) => (s < 60 ? `${Math.round(s)} saat` : s < 3600 ? `${Math.round(s / 60)} minit` : `${Math.floor(s / 3600)} jam ${Math.round((s % 3600) / 60)} minit`)
export function greeting(h: number) { return h < 12 ? { ms: 'Selamat pagi', en: 'Good morning', e: '🌅' } : h < 14 ? { ms: 'Selamat tengah hari', en: 'Good afternoon', e: '☀️' } : h < 19 ? { ms: 'Selamat petang', en: 'Good afternoon', e: '🌤️' } : { ms: 'Selamat malam', en: 'Good evening', e: '🌙' } }
