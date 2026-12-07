/*
 * The 3D room is drawn either on the page (the story recorder) or in a background thread (the homepage), so
 * that building and drawing it never holds up the page's scrolling. A background thread (a Web Worker) has no
 * window or document. These stand in for the few page things the scene code needs, and work in both places.
 */

/** True inside the background thread. */
export const inWorker = typeof document === 'undefined'

type Mover = (x: number, y: number) => void
const movers = new Set<Mover>()

export const env = {
  /** The visitor asked for less motion. In the background thread, the page tells it. */
  calm: !inWorker && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  /** Shows the pointing hand over something that can be clicked. The background thread asks the page to. */
  cursor(on: boolean) {
    if (!inWorker) document.body.style.cursor = on ? 'pointer' : ''
  },
  /** Follows the mouse, from -1 to 1 across the window. Returns a function that stops following. */
  onMouse(fn: Mover) {
    movers.add(fn)
    return () => {
      movers.delete(fn)
    }
  },
  /** Where the mouse is now, from -1 to 1 across the window. */
  mouse(x: number, y: number) {
    movers.forEach((fn) => fn(x, y))
  },
}

if (!inWorker)
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') env.mouse((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
    },
    { passive: true },
  )

/** A blank picture to paint a texture on: a page canvas, or an offscreen one in the background thread. */
export function makeCanvas(width: number, height: number): HTMLCanvasElement | OffscreenCanvas {
  if (inWorker) return new OffscreenCanvas(width, height)
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return c
}
