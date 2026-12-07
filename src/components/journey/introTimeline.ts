/*
 * The homepage opening, as one timeline. It plays by itself, slowly, and the scroll pushes it along faster:
 * the New York drone footage in full; late in it the Marlowby shipping box rises into the bottom-right corner and
 * the city's golden light starts streaming into it; the footage fades into the sunset behind while the light keeps
 * pouring in; then the view pans across to the box, which turns to face you; the light speeds up, the camera dives into
 * the MARLOWBY print until it fills the screen, the picture fades to black, and a slow tour of what Marlowby is (AboutTour.tsx) glides up out of it. After that the story carries on with the plane.
 */

/** Seconds each part takes if nobody scrolls. The footage is 12 s long, so it plays at about 1.4x speed. */
const SECONDS = { footage: 8.5, absorb: 3.4, pan: 2.4, zoom: 1.5, splash: 1.0, about: 40 }

const TOTAL = SECONDS.footage + SECONDS.absorb + SECONDS.pan + SECONDS.zoom + SECONDS.splash + SECONDS.about

/** Where each part starts, as a share (0 to 1) of the whole timeline. */
export const SEQ = {
  total: TOTAL,
  footage: SECONDS.footage,
  /** The box starts to slide in at the corner (a while into the footage, not at the start). */
  boxFrom: (SECONDS.footage * 0.62) / TOTAL,
  /** Golden rays start rising from the open box. */
  raysFrom: (SECONDS.footage * 0.7) / TOTAL,
  /** The city starts to fade into the sunset; the rays turn and head into the box. */
  fadeFrom: (SECONDS.footage * 0.8) / TOTAL,
  /** The footage is over; the sunset behind it holds while the light keeps pouring into the box. */
  absorbFrom: SECONDS.footage / TOTAL,
  /** The view pans across to the box and it turns to face you. */
  panFrom: (SECONDS.footage + SECONDS.absorb) / TOTAL,
  /** The light speeds up and the camera dives into the MARLOWBY print on the box. */
  zoomFrom: (SECONDS.footage + SECONDS.absorb + SECONDS.pan) / TOTAL,
  /** The logo fills the screen and the picture fades to black; the story moves on to the plane from there. */
  splashFrom: (SECONDS.footage + SECONDS.absorb + SECONDS.pan + SECONDS.zoom) / TOTAL,
  /** The black is complete: the about tour (AboutTour.tsx) comes up out of it and glides on to the end of the timeline. */
  aboutFrom: (SECONDS.footage + SECONDS.absorb + SECONDS.pan + SECONDS.zoom + SECONDS.splash) / TOTAL,
}

/** 0 to 1 across the stretch of the timeline from `a` to `b`. */
export const phase = (x: number, a: number, b: number) => Math.min(Math.max((x - a) / (b - a), 0), 1)

/*
 * The progress rail and its jumps speak in story positions (CHAPTERS in story.ts): "The city" is 0 to 0.19 and
 * "What it is" is 0.19 to 0.3, where the plane's story begins. The opening stands in for both.
 */
const CITY_END = 0.19
const STORY_START = 0.3

/** Story position that the opening's playhead stands for. */
export const storyOfIntro = (h: number) =>
  h < SEQ.raysFrom ? (h / SEQ.raysFrom) * CITY_END : CITY_END + phase(h, SEQ.raysFrom, 1) * (STORY_START - CITY_END)

/** The playhead for a story position before the plane (the opposite of storyOfIntro). */
export const introOfStory = (story: number) =>
  story < CITY_END ? (story / CITY_END) * SEQ.raysFrom : SEQ.raysFrom + ((story - CITY_END) / (STORY_START - CITY_END)) * (1 - SEQ.raysFrom)
