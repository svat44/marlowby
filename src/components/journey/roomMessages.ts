/** What the homepage and its live-room thread (roomThread.tsx) say to each other. */

/** One of the site's font faces, so the room thread can load the same fonts the page has. */
export type FontSource = { family: string; url: string; weight: string; style: string; range?: string }

/** The parts of a pointer event the room needs to tell what is under the pointer. */
export type PointerInfo = {
  offsetX: number
  offsetY: number
  clientX: number
  clientY: number
  button: number
  buttons: number
  pointerId: number
  pointerType: string
}

/** From the page to the room. */
export type ToRoom =
  | { type: 'init'; canvas: OffscreenCanvas; width: number; height: number; dpr: number; level: string; calm: boolean; fonts: FontSource[] }
  | { type: 'size'; width: number; height: number }
  | { type: 'progress'; value: number }
  | { type: 'picked'; value: number | null }
  | { type: 'focus'; value: number | null }
  | { type: 'arrival'; value: number | null }
  | { type: 'pace'; mode: 'live' | 'idle' | 'off' }
  | { type: 'mouse'; x: number; y: number }
  | { type: 'pointer'; name: string; event: PointerInfo }

/** From the room to the page. */
export type ToPage =
  | { type: 'ready' }
  | { type: 'pick'; i: number }
  | { type: 'cursor'; on: boolean }
  | { type: 'error'; message: string }
