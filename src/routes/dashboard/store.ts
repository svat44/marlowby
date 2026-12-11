import { useSyncExternalStore } from 'react'

/**
 * Progress kept on this device, one record per account: XP, places visited, quiz bests, postcards, game bests.
 * Which cities an account has opened lives on the demo API for real accounts (see collection.tsx);
 * the local demo explorer keeps that here too, under `owned`.
 */

export type Postcard = { id: string; city: string; to: string; from: string; message: string; stamp: number; at: number }
export type XpEvent = { at: number; xp: number; why: string }

export type Store = {
  xp: number
  log: XpEvent[]
  /** YYYY-MM-DD days this account opened the dashboard */
  days: string[]
  /** one-time rewards already paid, so toggling something off and on again pays nothing */
  paid: Record<string, true>
  /** local demo only: slug → time the city was opened */
  owned: Record<string, number>
  /** local demo only: slug → done challenge ids */
  missions: Record<string, number[]>
  tried: Record<string, string[]>
  visited: Record<string, string[]>
  want: Record<string, string[]>
  quiz: Record<string, number>
  postcards: Postcard[]
  daily: { date: string; correct: boolean; choice: number } | null
  /** game id → best score */
  best: Record<string, number>
  /** YYYY-MM-DD → the day's play challenge was met */
  played: Record<string, true>
}

const EMPTY: Store = { xp: 0, log: [], days: [], paid: {}, owned: {}, missions: {}, tried: {}, visited: {}, want: {}, quiz: {}, postcards: [], daily: null, best: {}, played: {} }

let key = 'marlowby:progress:guest'
let cache: Store | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Point the store at one account. Safe to call during render: it only switches when the account changes. */
export function selectAccount(id: string) {
  const next = `marlowby:progress:${id}`
  if (next !== key) {
    key = next
    cache = null
  }
}

function load(): Store {
  if (cache) return cache
  try {
    const raw = JSON.parse(window.localStorage.getItem(key) ?? '{}')
    cache = { ...EMPTY, ...(raw && typeof raw === 'object' ? raw : {}) }
  } catch {
    cache = { ...EMPTY }
  }
  return cache as Store
}

export function getStore() {
  return load()
}

export function update(fn: (draft: Store) => void) {
  const draft = structuredClone(load())
  fn(draft)
  cache = draft
  try {
    window.localStorage.setItem(key, JSON.stringify(draft))
  } catch {
    /* private mode: progress lasts until reload */
  }
  emit()
}

function subscribe(l: () => void) {
  listeners.add(l)
  const onStorage = (e: StorageEvent) => {
    if (e.key === key) {
      cache = null
      l()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(l)
    window.removeEventListener('storage', onStorage)
  }
}

export function useStore(): Store {
  return useSyncExternalStore(subscribe, load, load)
}

/* ---------- XP ---------- */

export const XP_PER_LEVEL = 400
export const LEVEL_TITLES = ['Newcomer', 'Wanderer', 'Explorer', 'Navigator', 'Trailblazer', 'Globetrotter', 'Local Legend']
export const levelTitle = (level: number) => LEVEL_TITLES[Math.min(level, LEVEL_TITLES.length) - 1]
export function levelFor(xp: number) {
  return { level: Math.floor(xp / XP_PER_LEVEL) + 1, into: xp % XP_PER_LEVEL, next: XP_PER_LEVEL }
}

/**
 * Add XP. With a `once` key the reward is paid a single time per account, ever.
 * Returns the XP actually added (0 when it was already paid).
 */
export function award(xp: number, why: string, once?: string): number {
  const amount = Math.max(0, Math.round(xp))
  if (!amount) return 0
  if (once && load().paid[once]) return 0
  update((s) => {
    s.xp += amount
    s.log = [{ at: Date.now(), xp: amount, why }, ...s.log].slice(0, 24)
    if (once) s.paid[once] = true
  })
  return amount
}

export function useXp() {
  const s = useStore()
  return { xp: s.xp, ...levelFor(s.xp) }
}

/* ---------- days ---------- */

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function markToday() {
  const today = dayKey()
  if (load().days.includes(today)) return
  update((s) => {
    s.days = [...s.days, today].slice(-120)
  })
}

/** Consecutive days up to today (or up to yesterday, if today hasn't been counted yet). */
export function streakOf(days: string[], now = new Date()) {
  const set = new Set(days)
  const d = new Date(now)
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (set.has(dayKey(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

/* ---------- small list helpers ---------- */

export function toggleIn(map: Record<string, string[]>, slug: string, id: string, on?: boolean) {
  const list = new Set(map[slug] ?? [])
  const want = on ?? !list.has(id)
  if (want) list.add(id)
  else list.delete(id)
  map[slug] = [...list]
  return want
}

export function setBest(game: string, score: number) {
  const prev = load().best[game] ?? 0
  if (score > prev) update((s) => { s.best[game] = score })
  return { prev, record: score > prev && score > 0 }
}

/** Sound effects on or off, shared by every game. Off is stored; on is the default. */
export const soundOn = () => {
  try {
    return window.localStorage.getItem('marlowby:sound') !== 'off'
  } catch {
    return true
  }
}
export function setSound(on: boolean) {
  try {
    window.localStorage.setItem('marlowby:sound', on ? 'on' : 'off')
  } catch {
    /* ignore */
  }
}

export const fmtXp = (n: number) => Math.round(n).toLocaleString('en-US')
