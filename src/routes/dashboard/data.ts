import { useEffect, useState } from 'react'
import { PAST_BOXES, type PastBox } from '../../data/pastBoxes'
import { productsForCity } from '../../data/cityProducts'

/**
 * Sample dashboard state. Everything here is demo data kept in one place so the app can later swap it
 * for the real account without touching the cards. No orders, reviews or payments are implied.
 */

export type CityInfo = {
  id: string
  city: string
  state: string
  coords: string
  accent: string
  emoji: string
  line: string
  /** file stem in public/media/cities and products, for the cities that have real sample art */
  photo?: string
  items: string[]
  /** month the box arrived, when this city has been received */
  received?: string
}

const fromPast = (name: string, state: string, emoji: string): CityInfo => {
  const b = PAST_BOXES.find((p) => p.city === name) as PastBox
  return { id: b.photo.file, city: name, state, coords: b.coords, accent: b.accent, emoji, line: b.line, photo: b.photo.file, items: [...b.items] }
}
const sample = (id: string, city: string, state: string, coords: string, accent: string, emoji: string, line: string, items: string[]): CityInfo => ({ id, city, state, coords, accent, emoji, line, items })

/** Boxes are a random mystery city each month, so the order here is just a list, not a schedule. */
export const CITIES: CityInfo[] = [
  sample('los-angeles', 'Los Angeles', 'CA', '34.0522° N · 118.2437° W', '#e0457b', '🌴', 'Sunshine, citrus and a taco truck on every corner.', ['Citrus marmalade from a backyard tree', 'Taco seasoning with a smoky edge', 'A boardwalk postcard set', 'A guide to the best sunset spots']),
  sample('miami', 'Miami', 'FL', '25.7617° N · 80.1918° W', '#12a7b3', '🌊', 'Bright colors, strong coffee and a beat that never stops.', ['Cafecito grounds, strong and sweet', 'Guava paste for toast and pastries', 'A pastel art-deco print', 'A Little Havana walking guide']),
  sample('new-york', 'New York', 'NY', '40.7128° N · 74.0060° W', '#e8664e', '🗽', 'Everything is a short walk and a long story.', ['Everything-bagel seasoning', 'A small-batch pickle brine mix', 'A subway-line screen print', 'A neighborhood food crawl map']),
  fromPast('Chicago', 'IL', '🌆'),
  fromPast('Boston', 'MA', '🦞'),
  fromPast('New Orleans', 'LA', '🎷'),
  fromPast('Austin', 'TX', '🎸'),
  fromPast('Seattle', 'WA', '☕'),
  fromPast('Santa Fe', 'NM', '🌶️'),
  sample('nashville', 'Nashville', 'TN', '36.1627° N · 86.7816° W', '#b5832a', '🎵', 'Hot chicken, honky-tonks and a song in every doorway.', ['Hot chicken spice rub', 'Sorghum syrup for biscuits', 'A hand-pressed gig poster', 'A listening-room guide']),
  sample('san-francisco', 'San Francisco', 'CA', '37.7749° N · 122.4194° W', '#d9482b', '🌉', 'Fog in the morning, sourdough by lunch.', ['Sourdough starter kit', 'Dungeness crab seasoning', 'A cable-car enamel pin', 'A hill-by-hill walking map']),
  sample('denver', 'Denver', 'CO', '39.7392° N · 104.9903° W', '#3b7ea1', '🏔️', 'A mile high, with mountain light on everything.', ['Roasted green-chile salt', 'Local honey from the foothills', 'A trail-map bandana', 'A craft-brewery crawl guide']),
]
/** Cities already received, with the month the box arrived (sample progress). Everything else is still a mystery. */
for (const [name, month] of [['Boston', 'January'], ['New Orleans', 'February'], ['Chicago', 'March']] as const) {
  const c = CITIES.find((x) => x.city === name)
  if (c) c.received = month
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const RECEIVED = CITIES.filter((c) => c.received).sort((a, b) => MONTHS.indexOf(a.received as string) - MONTHS.indexOf(b.received as string))
export const LATEST = CITIES.find((c) => c.city === 'Chicago') as CityInfo
export const CURRENT_ITEMS = productsForCity('chicago')

export const LEVEL_TITLES = ['Newcomer', 'Wanderer', 'Explorer', 'Navigator', 'Trailblazer', 'Globetrotter', 'Local Legend']
export const levelTitle = (level: number) => LEVEL_TITLES[Math.min(level, LEVEL_TITLES.length) - 1] ?? 'Newcomer'

export const STREAK = { weeks: 4, best: 7, /** last eight weeks, oldest first; the last one is this week */ recent: [true, true, true, false, true, true, true, true] as boolean[] }
export const GOAL = { done: 3, total: 8 }
export const SHIP_DAY = 15 // sample: boxes ship on the 15th

/** Shipping date for the next box: the next 15th. */
export function shipDate(index = 0, now = new Date()): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), SHIP_DAY, 9, 0, 0)
  if (d.getTime() <= now.getTime()) d.setMonth(d.getMonth() + 1)
  d.setMonth(d.getMonth() + index)
  return d
}

export type Trivia = { question: string; options: string[]; answer: number; why: string }
export const TRIVIA: Record<string, Trivia> = {
  Chicago: {
    question: 'In 1900, Chicago reversed the flow of which waterway so it runs away from Lake Michigan?',
    options: ['The Chicago River', 'The Calumet River', 'The Des Plaines River'],
    answer: 0,
    why: 'Engineers reversed the Chicago River so the city’s waste would flow away from its drinking water.',
  },
}

/** Re-renders every `ms` with the current time: the one clock the countdown cards share. */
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

export const pad = (n: number) => String(n).padStart(2, '0')

export function greeting(now: Date) {
  const h = now.getHours()
  return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}
