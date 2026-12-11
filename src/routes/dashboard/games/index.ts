import type { ComponentType } from 'react'

/** Every game gets onFinish(score, xpEarned) once per run, and onExit() to close. */
export type GameProps = { onFinish: (score: number, xp: number) => void; onExit: () => void }
export type GameMeta = {
  id: string
  title: string
  tagline: string
  city: string
  maxXp: number
  accent: string
  emoji: string
  /** what the score counts, for "Best: 42 points" */
  unit: string
  /** the daily challenge: reach this score */
  goal: number
  how: string[]
  load: () => Promise<{ default: ComponentType<GameProps> }>
}

export const GAMES: GameMeta[] = [
  {
    id: 'taxi',
    title: 'Taxi Flyer',
    tagline: 'Your cab just learned to fly. Thread it between the towers, pick up fares and ride through four neighborhoods.',
    city: 'New York',
    maxXp: 150,
    accent: '#d9a521',
    emoji: '🚕',
    unit: 'points',
    goal: 30,
    how: ['Space, ↑ or tap to lift', 'Grab fares for points, power-ups for help', 'P or Esc to pause'],
    load: () => import('./TaxiFlyer'),
  },
  {
    id: 'deepdish',
    title: 'Deep Dish Drop',
    tagline: 'Catch Chicago treats in your pan through a windy minute. Build combos, dodge the parking tickets.',
    city: 'Chicago',
    maxXp: 140,
    accent: '#b5482f',
    emoji: '🍕',
    unit: 'points',
    goal: 150,
    how: ['← → or drag to move', 'Shift or double-tap to dash', 'Watch for gusts off the lake'],
    load: () => import('./DeepDishDrop'),
  },
  {
    id: 'match',
    title: 'Postcard Pairs',
    tagline: 'Three rounds of matching postcards. Chain pairs for combos and keep your moves low for three stars.',
    city: 'Coast to coast',
    maxXp: 130,
    accent: '#2f6b4f',
    emoji: '💌',
    unit: 'points',
    goal: 2400,
    how: ['Click or arrow keys and Enter', 'One peek per round', 'Fewer moves, more stars'],
    load: () => import('./LandmarkMatch'),
  },
  {
    id: 'pindrop',
    title: 'Pin Drop',
    tagline: 'Read the clues, then drop a pin where you think the city is. The closer you land, the more you score.',
    city: 'Across the U.S.',
    maxXp: 120,
    accent: '#3d6f8a',
    emoji: '📍',
    unit: 'points',
    goal: 3500,
    how: ['Click the map, or move with arrow keys', 'Enter to drop the pin', 'Five rounds, 1,000 points each'],
    load: () => import('./PinDrop'),
  },
]

export const gameById = (id: string | null | undefined) => GAMES.find((g) => g.id === id)
