import { useSyncExternalStore } from 'react'

/** Demo XP kept in localStorage. Games award XP; Home shows the bar. */
const KEY = 'marlowby:xp'
const listeners = new Set<() => void>()
const read = () => Number(localStorage.getItem(KEY) ?? 1340) || 0

export const XP_PER_LEVEL = 500
export function addXp(n: number) {
  localStorage.setItem(KEY, String(read() + Math.max(0, Math.round(n))))
  listeners.forEach((l) => l())
}
export function levelFor(xp: number) {
  return { level: Math.floor(xp / XP_PER_LEVEL) + 1, into: xp % XP_PER_LEVEL, next: XP_PER_LEVEL }
}
export function useXp() {
  const xp = useSyncExternalStore(
    (l) => { listeners.add(l); window.addEventListener('storage', l); return () => { listeners.delete(l); window.removeEventListener('storage', l) } },
    read, read,
  )
  return { xp, ...levelFor(xp) }
}
