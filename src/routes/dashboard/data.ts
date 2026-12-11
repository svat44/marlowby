import { useEffect, useState } from 'react'

/** Cities a member can nudge the odds toward in Settings. A demo preference: it changes no real picks. */
export const PREF_CITIES = [
  { id: 'boston', city: 'Boston', emoji: '🦞' },
  { id: 'new-orleans', city: 'New Orleans', emoji: '🎷' },
  { id: 'chicago', city: 'Chicago', emoji: '🌆' },
  { id: 'austin', city: 'Austin', emoji: '🎸' },
  { id: 'seattle', city: 'Seattle', emoji: '☕' },
  { id: 'santa-fe', city: 'Santa Fe', emoji: '🌶️' },
  { id: 'los-angeles', city: 'Los Angeles', emoji: '🌴' },
  { id: 'miami', city: 'Miami', emoji: '🌊' },
  { id: 'new-york', city: 'New York', emoji: '🗽' },
  { id: 'nashville', city: 'Nashville', emoji: '🎵' },
  { id: 'san-francisco', city: 'San Francisco', emoji: '🌉' },
  { id: 'denver', city: 'Denver', emoji: '🏔️' },
]

export const SHIP_DAY = 15 // sample schedule: boxes ship on the 15th

/** Shipping date for the next box: the next 15th. */
export function shipDate(now = new Date()): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), SHIP_DAY, 9, 0, 0)
  if (d.getTime() <= now.getTime()) d.setMonth(d.getMonth() + 1)
  return d
}

/** Re-renders every `ms` with the current time. */
export function useNow(ms = 1000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), ms)
    return () => window.clearInterval(id)
  }, [ms])
  return now
}

export function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  return { d: Math.floor(total / 86400), h: Math.floor((total % 86400) / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 }
}

export function greeting(now: Date) {
  const h = now.getHours()
  return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

/** Days since 1 Jan 1970 in local time: the index for anything that changes once a day. */
export const dayNumber = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000)
