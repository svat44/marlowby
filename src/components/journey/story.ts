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

/** Scroll positions Play passes through, and how long it takes to reach each one from the last. */
const STOPS = [0, 0.075, 0.15, 0.2, 0.282, 0.306, 0.37, 0.444, 0.474, 0.552, 0.6, 0.642, 0.752, 0.772, 0.812, 0.93]
/** Seconds per stretch, as first timed. Slower where there is something to read, quicker through the travel. */
const FIRST_CUT = [5.6, 4.8, 2.4, 5.4, 1.4, 3.6, 3.8, 1.6, 3.8, 2.0, 1.8, 6.8, 1.2, 2.2, 3.0]
/** Played back at 60% of that, and the box rolling to the door (stretch 11) cut to about 2.4 s: nobody waits ten seconds. */
const PACE = 0.6
const ROLL = 11

let clock = 0
const KEYS: [number, number][] = STOPS.map((stop, i) => {
  if (i > 0) clock += FIRST_CUT[i - 1] * (i - 1 === ROLL ? 0.36 : PACE)
  return [Math.round(clock * 100) / 100, stop]
})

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
