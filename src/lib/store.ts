import { useSyncExternalStore } from 'react'
import { allOf, getKV, put, removeProfile, setKV } from './db'
import { setSfxOn, setVoiceOn } from './audio'
import { dayKey } from './time'
import { buildDaily, logsFor, newProfile, touch, type Profile, type Run } from './game'

export interface Settings {
  pin: string; salt: string; mic: boolean; siti: boolean; voice: boolean; sfx: boolean
  limitMin: number; breakMin: number; ui: 'ms' | 'en'; motion: boolean; active: string
}
const DEFAULTS: Settings = { pin: '', salt: '', mic: false, siti: true, voice: true, sfx: true, limitMin: 60, breakMin: 20, ui: 'ms', motion: true, active: '' }
interface State { ready: boolean; settings: Settings; profiles: Record<string, Profile>; saveError: boolean }
let state: State = { ready: false, settings: DEFAULTS, profiles: {}, saveError: false }
const subs = new Set<() => void>()
const set = (s: Partial<State>) => { state = { ...state, ...s }; subs.forEach((f) => f()) }
export const getState = () => state
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, getState)
export const useProfile = () => { const s = useStore(); return s.profiles[s.settings.active] }
export const active = () => state.profiles[state.settings.active]
const failed = () => set({ saveError: true })

export async function boot() {
  const [settings, profiles] = await Promise.all([getKV<Settings>('settings').catch(() => undefined), allOf<Profile>('profiles').catch(() => [])])
  // Gabung dengan nilai lalai supaya data lama kekal boleh dimuat selepas kemas kini aplikasi.
  const merged = Object.fromEntries(profiles.map((p) => [p.id, { ...newProfile(p.name), ...p }]))
  const s = { ...DEFAULTS, ...settings }
  if (!merged[s.active]) s.active = Object.keys(merged)[0] ?? ''
  setVoiceOn(s.voice); setSfxOn(s.sfx)
  set({ ready: true, settings: s, profiles: merged })
  void navigator.storage?.persist?.().catch(() => false)
}
export function setSettings(p: Partial<Settings>) {
  const settings = { ...state.settings, ...p }
  setVoiceOn(settings.voice); setSfxOn(settings.sfx)
  set({ settings }); setKV('settings', settings).catch(failed)
}
export function saveProfile(p: Profile) { set({ profiles: { ...state.profiles, [p.id]: p } }); put('profiles', p).catch(failed) }
export function update(f: (p: Profile) => Profile) { const p = active(); if (p) saveProfile(f(p)) }
export function saveLogs(p: Profile, run: Run, bonus = 0) { for (const l of logsFor(p, run, bonus)) put('logs', l).catch(failed) }
export function addProfile(name: string, tudung = true): Profile { const p = { ...newProfile(name.trim().slice(0, 20) || 'Amna'), tudung }; saveProfile(p); setSettings({ active: p.id }); return p }
export async function deleteProfile(id: string) {
  await removeProfile(id)
  const { [id]: _gone, ...profiles } = state.profiles
  set({ profiles })
  if (state.settings.active === id) setSettings({ active: Object.keys(profiles)[0] ?? '' })
}
/** Pastikan cabaran harian ialah untuk hari ini. */
export function ensureDaily(now = Date.now()) { const p = active(); if (p && p.daily?.date !== dayKey(now)) saveProfile({ ...touch(p, now), daily: buildDaily(p, now) }) }
export const t = (ms: string, en: string) => (state.settings.ui === 'en' ? en : ms)
