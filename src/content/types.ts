export type Lang = 'ms' | 'en'
export type Game = 'puzzle' | 'voice' | 'drag' | 'detective' | 'build' | 'mission' | 'story' | 'experiment' | 'memory' | 'daily'

export type Visual =
  | { t: 'clock'; h: number; m: number }
  | { t: 'count'; e: string; n: number; group?: number }
  | { t: 'money'; items: string[] }
  | { t: 'shape'; name: ShapeName; n?: number }
  | { t: 'flag'; code: 'my' | 'jp' | 'id' | 'th' }
  | { t: 'map'; on: string[] }
  | { t: 'letter'; s: string }
  | { t: 'op'; a: number; b: number; op: '+' | '−'; e: string }
  | { t: 'bars'; items: [string, number][] }
  | { t: 'place'; e: string; on: 'under' | 'on' }
export type ShapeName = 'bulatan' | 'segi tiga' | 'segi empat sama' | 'segi empat tepat' | 'bintang' | 'pentagon' | 'heksagon' | 'bujur'

interface Base {
  id: string
  topic: string
  l: number
  q: string
  /** Teks khas untuk dibaca oleh suara (jika berbeza daripada q). */
  say?: string
  lang?: Lang
  e?: string
  v?: Visual
  /** Petunjuk. */
  h?: string
  /** Penerangan / langkah penyelesaian. */
  w?: string
  ask?: AskItem | AskItem[]
  /** Soalan pengukuhan yang ditambah selepas latihan berpandu. */
  extra?: boolean
}
export interface AskItem { q: string; e?: string; a: string; x: string[]; w?: string }

export type Mcq = Base & { kind: 'mcq'; a: string; x: string[]; sayChoices?: Lang; listen?: boolean }
export type Arrange = Base & { kind: 'arrange'; mode: 'word' | 'sentence' | 'list'; tiles: string[]; decoy?: string[]; fixed?: string[] }
export type Voice = Base & { kind: 'voice'; a: string; x: string[]; alt?: string[] }
export type Sort = Base & { kind: 'sort'; bins: string[]; items: [string, number][] }
export type SceneItem = [string, number, number, number, string?]
export type Spot = Base & { kind: 'spot'; bg: string; scene: SceneItem[] }
export type Diff = Base & { kind: 'diff'; bg: string; scene: SceneItem[]; changes: [number, string][] }
export type Words = Base & { kind: 'words'; tokens: string[]; wrong: number; fix: string }
export type Clue = Base & { kind: 'clue'; clues: string[]; a: string; x: string[] }
export type Memory = Base & { kind: 'memory'; pairs: [string, string][] }
export interface StoryNode { e: string[]; bg: string; t: string; c?: [string, string][]; end?: string }
export type Story = Base & { kind: 'story'; start: string; nodes: Record<string, StoryNode> }
export type Experiment = Base & { kind: 'experiment'; app: string; intro: string; outcomes: [string, string][]; items: [string, string, string][] }
export type BuildBridge = Base & { kind: 'build'; sim: 'bridge'; gap: number; load: [string, string, number]; pillars: number; scene?: string }
export type BuildTower = Base & { kind: 'build'; sim: 'tower'; goal: number; wind: number }
export interface Slot { name: string; options: [string, string, Record<string, number>][] }
export type BuildAssemble = Base & { kind: 'build'; sim: 'assemble'; shape: 'house' | 'car' | 'robot' | 'rocket'; slots: Slot[]; need: Record<string, number>; msgs: Record<string, string>; test: string }
export type Draw = Base & { kind: 'draw'; mode: 'free' | 'color'; template?: string }
export type Task = Base & { kind: 'task' }

export type Round = Mcq | Arrange | Voice | Sort | Spot | Diff | Words | Clue | Memory | Story | Experiment | BuildBridge | BuildTower | BuildAssemble | Draw | Task
/** Pusingan yang tidak dikira dalam peratus penguasaan. */
export const UNSCORED = new Set<Round['kind']>(['story', 'draw', 'task'])

export interface Topic { id: string; name: string; icon: string; module: string; bank: Round[]; gen: string[] }
export interface Activity { id: string; topic: string; module: string; game: Game; title: string; rounds?: Round[]; gen?: string; from?: string; auto?: boolean }
export interface Module { id: string; no: number; name: string; nameEn: string; color: string; icon: string; lang: Lang; topics: Topic[]; activities: Activity[] }
export interface World { id: string; no: number; name: string; ms: string; color: string; icon: string; cost: number; missions: { name: string; topics: string[]; rounds?: string[] }[] }
export interface ShopItem { id: string; kind: 'outfit' | 'hat' | 'pet' | 'room' | 'garden' | 'castle'; name: string; cost: number; e?: string; c?: [string, string]; pos?: [number, number]; part?: number }
export interface Word { e: string; ms: string; en: string; syl: string[]; cat: string; l: number; nospell?: boolean }
