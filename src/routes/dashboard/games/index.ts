import type { ComponentType } from 'react'

/** Every game gets onFinish(score, xpEarned) and onExit(). */
export type GameProps = { onFinish: (score: number, xp: number) => void; onExit: () => void }
export type GameMeta = {
  id: string
  title: string
  tagline: string
  city: string
  maxXp: number
  accent: string // css color for the card
  emoji: string
  load: () => Promise<{ default: ComponentType<GameProps> }>
}

export const GAMES: GameMeta[] = [
  {
    id: 'taxi',
    title: 'Taxi Flyer',
    tagline: 'Your cab just learned to fly. Thread it between Manhattan towers.',
    city: 'New York',
    maxXp: 150,
    accent: '#ffc928',
    emoji: '🚕',
    load: () => import('./TaxiFlyer'),
  },
  {
    id: 'deepdish',
    title: 'Deep Dish Drop',
    tagline: 'Catch falling Chicago treats in your pan. Dodge the parking tickets.',
    city: 'Chicago',
    maxXp: 120,
    accent: '#e8664e',
    emoji: '🍕',
    load: () => import('./DeepDishDrop'),
  },
  {
    id: 'match',
    title: 'Postcard Pairs',
    tagline: 'Flip and match postcards from eight cities. Fewer moves, more XP.',
    city: 'Coast to coast',
    maxXp: 120,
    accent: '#6b7fd6',
    emoji: '🗽',
    load: () => import('./LandmarkMatch'),
  },
]
