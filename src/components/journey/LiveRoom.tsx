import { useEffect, useRef, useState } from 'react'
import type { MotionValue } from 'motion/react'
import { quality } from './lib/quality'
import type { FontSource, ToPage, ToRoom } from './roomMessages'

type Props = {
  /** Where the room's camera is in the story. */
  progress: MotionValue<number>
  /** True while the room is on screen, in place of the video. */
  active: boolean
  picked: number | null
  focus: { current: number | null }
  /** Seconds the room's lights have been coming up in the video when the room takes over. */
  arrival: { current: number | null }
  onReady: () => void
  onPick: (i: number) => void
  /** The room can't run here (no background drawing, or WebGL failed); the recorded stills stay in its place. */
  onFail: () => void
}

/** Families the room's labels are lettered in. */
const ROOM_FONTS = new Set(['Charger Pro Extended', 'Trueno', 'Literata Variable', 'DM Mono'])
const POINTER = ['pointermove', 'pointerdown', 'pointerup', 'click', 'pointerleave', 'pointercancel'] as const

/** The page's font faces, read from its style sheets, so the room thread can load the same files. */
function fontSources(): FontSource[] {
  const out: FontSource[] = []
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList
    try {
      rules = sheet.cssRules
    } catch {
      continue
    }
    for (const rule of Array.from(rules)) {
      if (!(rule instanceof CSSFontFaceRule)) continue
      const s = rule.style
      const family = s.getPropertyValue('font-family').replace(/["']/g, '').trim()
      const url = /url\(["']?([^"')]+)/.exec(s.getPropertyValue('src'))?.[1]
      const range = s.getPropertyValue('unicode-range') || undefined
      // only the Latin set of each font: the room's labels are in English
      if (!url || !ROOM_FONTS.has(family) || (range && !/U\+0000-00FF/i.test(range))) continue
      out.push({
        family,
        url: new URL(url, sheet.href ?? location.href).href,
        weight: s.getPropertyValue('font-weight') || 'normal',
        style: s.getPropertyValue('font-style') || 'normal',
        range,
      })
    }
  }
  return out
}

/** Whether this browser can hand a canvas to a background thread and draw WebGL there. */
function canDrawInBackground() {
  try {
    return 'transferControlToOffscreen' in HTMLCanvasElement.prototype && !!new OffscreenCanvas(1, 1).getContext('webgl2')
  } catch {
    return false
  }
}

/**
 * The live 3D room with the sample boxes, drawn in a background thread (room.worker.ts, roomThread.tsx). The page only passes
 * on the story's state and the pointer, so building and drawing the room never holds up scrolling or the video.
 * While the video is on top, the room keeps running a few frames a second underneath, ready to take over.
 */
export function LiveRoom({ progress, active, picked, focus, arrival, onReady, onPick, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const worker = useRef<Worker | null>(null)
  const [onPage, setOnPage] = useState(true)
  const said = useRef<{ focus?: number | null }>({})
  const callbacks = useRef({ onReady, onPick, onFail })
  callbacks.current = { onReady, onPick, onFail }

  const post = (message: ToRoom, transfer: Transferable[] = []) => worker.current?.postMessage(message, transfer)

  // start the thread and hand it a canvas (made here: a canvas can be handed over only once)
  useEffect(() => {
    if (!canDrawInBackground()) {
      callbacks.current.onFail()
      return
    }
    const el = document.createElement('canvas')
    el.setAttribute('aria-hidden', 'true')
    host.current!.append(el)
    const w = new Worker(new URL('./room.worker.ts', import.meta.url), { type: 'module' })
    worker.current = w
    w.onmessage = (e: MessageEvent<ToPage>) => {
      const m = e.data
      if (m.type === 'ready') callbacks.current.onReady()
      else if (m.type === 'pick') callbacks.current.onPick(m.i)
      else if (m.type === 'cursor') el.style.cursor = m.on ? 'pointer' : ''
      else if (m.type === 'error') {
        console.warn('Live room unavailable:', m.message)
        callbacks.current.onFail()
      }
    }
    w.onerror = (e) => {
      console.warn('Live room unavailable:', e.message, e.filename, e.lineno)
      callbacks.current.onFail()
    }
    const offscreen = el.transferControlToOffscreen()
    w.postMessage(
      {
        type: 'init',
        canvas: offscreen,
        width: el.clientWidth || 1,
        height: el.clientHeight || 1,
        dpr: window.devicePixelRatio,
        level: quality.level,
        calm: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        fonts: fontSources(),
      } satisfies ToRoom,
      [offscreen],
    )
    w.postMessage({ type: 'progress', value: progress.get() } satisfies ToRoom)

    // the canvas's size, the mouse for the camera's lean, and clicks and pointing for the boxes
    const resize = new ResizeObserver(() => post({ type: 'size', width: el.clientWidth || 1, height: el.clientHeight || 1 }))
    resize.observe(el)
    const mouse = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') post({ type: 'mouse', x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 })
    }
    window.addEventListener('pointermove', mouse, { passive: true })
    const forward = (name: string) => (e: Event) => {
      const p = e as PointerEvent
      post({
        type: 'pointer',
        name,
        event: { offsetX: p.offsetX, offsetY: p.offsetY, clientX: p.clientX, clientY: p.clientY, button: p.button, buttons: p.buttons, pointerId: p.pointerId ?? 1, pointerType: p.pointerType ?? 'mouse' },
      })
    }
    const handlers = POINTER.map((name) => [name, forward(name)] as const)
    handlers.forEach(([name, fn]) => el.addEventListener(name, fn, { passive: true }))
    const stop = progress.on('change', (value) => post({ type: 'progress', value }))
    return () => {
      stop()
      resize.disconnect()
      window.removeEventListener('pointermove', mouse)
      handlers.forEach(([name, fn]) => el.removeEventListener(name, fn))
      w.terminate()
      worker.current = null
      el.remove()
    }
    // the thread is started once; later changes arrive as messages
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // rest entirely once the story has scrolled away
  useEffect(() => {
    const section = host.current?.closest('section')
    if (!section) return
    const watch = new IntersectionObserver(([entry]) => setOnPage(entry.isIntersecting))
    watch.observe(section)
    return () => watch.disconnect()
  }, [])

  useEffect(() => {
    post({ type: 'pace', mode: active ? 'live' : onPage ? 'idle' : 'off' })
    // the page sets the lights' head start as it hands over, in the same moment; send it once that is done
    if (active) queueMicrotask(() => post({ type: 'arrival', value: arrival.current }))
  }, [active, onPage, arrival])

  useEffect(() => {
    post({ type: 'picked', value: picked })
  }, [picked])

  // the item lifted out of an open box, set by the page on every render
  useEffect(() => {
    if (said.current.focus === focus.current) return
    said.current.focus = focus.current
    post({ type: 'focus', value: focus.current })
  })

  return (
    <div ref={host} className="journey__canvas" />
  )
}
