/** Pangkalan data peranti (IndexedDB). Jika tidak tersedia, guna memori dan beritahu ibu bapa. */
const NAME = 'amna-genius-academy', VERSION = 1
type StoreName = 'kv' | 'profiles' | 'logs'
let dbp: Promise<IDBDatabase | null> | null = null
const mem: Record<StoreName, Map<string, unknown>> = { kv: new Map(), profiles: new Map(), logs: new Map() }
export let persistent = true

function open(): Promise<IDBDatabase | null> {
  return (dbp ??= new Promise((res) => {
    const fail = () => { persistent = false; res(null) }
    try {
      const r = indexedDB.open(NAME, VERSION)
      r.onupgradeneeded = () => {
        const db = r.result
        db.createObjectStore('kv')
        db.createObjectStore('profiles', { keyPath: 'id' })
        db.createObjectStore('logs', { keyPath: 'id' }).createIndex('profile', 'profile')
      }
      r.onsuccess = () => res(r.result)
      r.onerror = fail
      r.onblocked = fail
    } catch { fail() }
  }))
}
async function run<T>(store: StoreName, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void, fallback: () => T): Promise<T> {
  const db = await open()
  if (!db) return fallback()
  return new Promise((res, rej) => {
    const tx = db.transaction(store, mode), rq = f(tx.objectStore(store))
    tx.oncomplete = () => res((rq ? rq.result : undefined) as T)
    tx.onerror = () => rej(tx.error)
    tx.onabort = () => rej(tx.error)
  })
}
export const getKV = <T,>(k: string) => run<T | undefined>('kv', 'readonly', (s) => s.get(k), () => mem.kv.get(k) as T)
export const setKV = (k: string, v: unknown) => run('kv', 'readwrite', (s) => void s.put(v, k), () => void mem.kv.set(k, v))
export const allOf = <T,>(store: 'profiles' | 'logs') => run<T[]>(store, 'readonly', (s) => s.getAll(), () => [...mem[store].values()] as T[])
export const put = (store: 'profiles' | 'logs', v: { id: string }) => run(store, 'readwrite', (s) => void s.put(v), () => void mem[store].set(v.id, v))
export const logsOf = <T,>(profile: string) => run<T[]>('logs', 'readonly', (s) => s.index('profile').getAll(profile), () => [...mem.logs.values()].filter((l) => (l as { profile: string }).profile === profile) as T[])
export async function removeProfile(id: string) {
  const logs = await logsOf<{ id: string }>(id)
  await run('logs', 'readwrite', (s) => { for (const l of logs) s.delete(l.id) }, () => { for (const l of logs) mem.logs.delete(l.id) })
  await run('profiles', 'readwrite', (s) => void s.delete(id), () => void mem.profiles.delete(id))
}
