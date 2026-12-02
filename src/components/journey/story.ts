/* Chapters for the progress rail, and the timing used by "Play the story". */
import { through } from './lib/util'

export const CHAPTERS = [
  { name: 'The city', from: 0, at: 0 },
  { name: 'What it is', from: 0.19, at: 0.243 },
  { name: 'In the air', from: 0.3, at: 0.352 },
  { name: 'On the road', from: 0.474, at: 0.545 },
  { name: 'At your door', from: 0.622, at: 0.7 },
  { name: 'Open a box', from: 0.812, at: 0.93 },
]

/** [seconds, scroll position]. Slower where there is something to read or watch, quicker through the travel. */
const KEYS: [number, number][] = [
  [0, 0], [5.6, 0.075], [10.4, 0.15], [12.8, 0.2], [18.2, 0.282], [19.6, 0.306], [23.2, 0.37], [27.0, 0.444], [28.6, 0.474], [32.4, 0.552],
  [34.4, 0.6], [36.2, 0.642], [43.0, 0.752], [44.2, 0.772], [46.4, 0.812], [49.4, 0.93],
]

export const PLAY_SECONDS = KEYS[KEYS.length - 1][0]

/** Scroll position at `time` seconds into the story. */
export const storyAt = through(KEYS)

/** The reverse: how far into the story a scroll position is, so playing can start from here. */
export function storyTime(p: number) {
  let low = 0
  let high = PLAY_SECONDS
  for (let i = 0; i < 30; i++) {
    const mid = (low + high) / 2
    if (storyAt(mid) < p) low = mid
    else high = mid
  }
  return low
}
