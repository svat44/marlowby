/*
 * The homepage's live 3D room, drawn in a background thread (a Web Worker) onto a canvas the page hands over.
 * Everything heavy (building the room, compiling its shaders, drawing it) happens here, so the page's scrolling
 * and the story video never wait for it. The page sends the story's state; this sends back clicks and "ready".
 * See LiveRoom.tsx for the page's side, and room.worker.ts for how this thread starts.
 */
import { useState } from 'react'
import * as THREE from 'three'
import { advance, createEvents, createRoot, extend, useThree, type EventManager, type ReconcilerRoot, type RootState } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { motionValue } from 'motion/react'
import { Stage } from './JourneyScene'
import { env } from './lib/env'
import { lighter, quality, setLevel, type Level } from './lib/quality'
import type { FontSource, ToPage, ToRoom } from './roomMessages'

const send = (message: ToPage) => postMessage(message)

/* ---------- stand-ins for what a page would provide ---------- */

// pictures arrive as bitmaps, since there is no <img> here; turned over to match how three.js flips them on a page
THREE.ImageLoader.prototype.load = function (this: THREE.ImageLoader, url, onLoad, _onProgress, onError) {
  const path = this.manager.resolveURL((this.path ?? '') + url)
  const cached = THREE.Cache.get(path)
  if (cached) {
    onLoad?.(cached)
    return cached
  }
  this.manager.itemStart(path)
  fetch(path)
    .then((r) => r.blob())
    .then((blob) => createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
    .then((bitmap) => {
      THREE.Cache.add(path, bitmap)
      onLoad?.(bitmap as unknown as HTMLImageElement)
      this.manager.itemEnd(path)
    })
    .catch((e) => {
      onError?.(e)
      this.manager.itemError(path)
    })
  return {} as HTMLImageElement
}

env.cursor = (on) => send({ type: 'cursor', on })

// the model loader checks WebP support by loading a tiny picture; every browser that can run this thread has it
;(self as unknown as { Image: unknown }).Image = class {
  width = 1
  height = 1
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  set src(_: string) {
    queueMicrotask(() => this.onload?.())
  }
}

/** The labels in the room are lettered in the site's fonts, so load the same faces here. */
async function loadFonts(faces: FontSource[]) {
  const fonts = (self as unknown as { fonts: FontFaceSet }).fonts
  await Promise.all(
    faces.map((f) => {
      const face = new FontFace(f.family, `url(${f.url})`, { weight: f.weight, style: f.style, unicodeRange: f.range })
      fonts.add(face)
      return face.load().catch(() => undefined)
    }),
  )
}

/** Clicks and pointing, passed on from the page's canvas. */
type Listener = (e: unknown) => void
const listeners = new Map<string, Set<Listener>>()
const EVENTS: Record<string, string> = {
  onClick: 'click',
  onPointerDown: 'pointerdown',
  onPointerUp: 'pointerup',
  onPointerMove: 'pointermove',
  onPointerLeave: 'pointerleave',
  onPointerCancel: 'pointercancel',
}
function pointerEvents(store: Parameters<typeof createEvents>[0]): EventManager<HTMLElement> {
  const { handlePointer } = createEvents(store)
  return {
    priority: 1,
    enabled: true,
    compute(event, state) {
      const e = event as { offsetX: number; offsetY: number }
      state.pointer.set((e.offsetX / state.size.width) * 2 - 1, -(e.offsetY / state.size.height) * 2 + 1)
      state.raycaster.setFromCamera(state.pointer, state.camera)
    },
    connected: undefined,
    handlers: Object.fromEntries(Object.keys(EVENTS).map((key) => [key, handlePointer(key)])) as EventManager<HTMLElement>['handlers'],
    connect() {
      const { events } = store.getState()
      for (const [key, handler] of Object.entries(events.handlers ?? {})) {
        const name = EVENTS[key]
        if (!name) continue
        if (!listeners.has(name)) listeners.set(name, new Set())
        listeners.get(name)!.add(handler as Listener)
      }
    },
    disconnect() {
      listeners.clear()
    },
  }
}

/* ---------- the room ---------- */

const progress = motionValue(0)
const focus = { current: null as number | null }
const arrival = { current: null as number | null }
let picked: number | null = null
let root: ReconcilerRoot<OffscreenCanvas> | null = null
/** How often to draw: every frame while the room is on screen, a few times a second while the video plays over it. */
let mode: 'live' | 'idle' | 'off' = 'idle'
let size = { width: 1, height: 1, top: 0, left: 0, updateStyle: false }
let idleTimer = 0

function Room() {
  const [level, setLevelShown] = useState(quality.level)
  const sharpness = useThree((s: RootState) => s.viewport.dpr)
  const setDpr = useThree((s: RootState) => s.setDpr)
  // slower devices first get a slightly softer picture, then lighter effects, instead of a choppy room
  const decline = () => {
    if (sharpness > quality.dpr * 0.75) return setDpr(Math.max(quality.dpr * 0.7, sharpness - 0.15))
    const next = lighter()
    if (next) {
      setLevelShown(next.level)
      setDpr(next.dpr)
    }
  }
  return (
    <>
      <PerformanceMonitor bounds={() => [45, 58]} flipflops={4} onDecline={decline} />
      <Stage
        progress={progress}
        picked={picked}
        focus={focus}
        arrival={arrival}
        level={level}
        onPick={(i) => send({ type: 'pick', i })}
        onReady={() => {
          ready = true
          send({ type: 'ready' })
        }}
      />
    </>
  )
}

function draw() {
  root?.render(<Room />)
}

/** The room has loaded and drawn its first picture, and told the page it can take over. */
let ready = false
/** Frames to draw once ready, while the video is on top, to finish sending its pictures to the graphics card. */
let settleFrames = 8

/** Sets the drawing pace. While the video is on top, the room draws a few frames a second only until it has
 *  loaded and is ready (the page waits for that before handing over), then a few more, then rests: on a laptop's
 *  built-in graphics, drawing it underneath the video slowed the video to a few frames a second. It runs freely
 *  while it is on screen. */
function pace(next: typeof mode) {
  mode = next
  self.clearInterval(idleTimer)
  root?.configure({ frameloop: mode === 'live' ? 'always' : 'never', size })
  if (mode === 'idle' && settleFrames > 0)
    idleTimer = self.setInterval(() => {
      advance(performance.now())
      if (ready && --settleFrames <= 0) self.clearInterval(idleTimer)
    }, 250)
}

async function start(init: Extract<ToRoom, { type: 'init' }>) {
  const { canvas, width, height, dpr, level, calm, fonts } = init
  env.calm = calm
  setLevel(level as Level)
  size = { width, height, top: 0, left: 0, updateStyle: false }
  // three.js and React Three Fiber look for a few page things on the canvas
  Object.assign(canvas, {
    style: { touchAction: 'none' },
    clientWidth: width,
    clientHeight: height,
    ownerDocument: canvas,
    getBoundingClientRect: () => ({ ...size, x: 0, y: 0, right: size.width, bottom: size.height }),
    setPointerCapture() {},
    releasePointerCapture() {},
    addEventListener() {},
    removeEventListener() {},
  })
  await loadFonts(fonts)
  extend(THREE)
  root = createRoot(canvas)
  root.configure({
    events: pointerEvents,
    size,
    dpr: Math.min(dpr, quality.dpr),
    frameloop: 'never',
    shadows: quality.shadows ? { type: quality.level === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap } : false,
    gl: { antialias: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping },
    camera: { position: [-83.3, 1.5, -66.8], fov: 48, near: 0.05, far: 1500 },
  })
  draw()
  pace(mode)
}

/** Handles one message from the page (room.worker.ts passes them on). */
export function handle(m: ToRoom) {
  switch (m.type) {
    case 'init':
      start(m).catch((e) => send({ type: 'error', message: String(e?.message ?? e) }))
      break
    case 'size':
      size = { ...size, width: m.width, height: m.height }
      root?.configure({ size })
      break
    case 'progress':
      progress.set(m.value)
      break
    case 'picked':
      picked = m.value
      draw()
      break
    case 'focus':
      focus.current = m.value
      break
    case 'arrival':
      arrival.current = m.value
      break
    case 'pace':
      pace(m.mode)
      break
    case 'mouse':
      env.mouse(m.x, m.y)
      break
    case 'pointer':
      listeners.get(m.name)?.forEach((fn) => fn({ ...m.event, preventDefault() {}, stopPropagation() {} }))
      break
  }
}

self.addEventListener('error', (e) => send({ type: 'error', message: e.message }))
