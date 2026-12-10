import { useEffect, useRef } from 'react'

export const W = 800
export const H = 500

/**
 * Runs a fixed-size (W×H logical px) canvas game loop, crisp on retina and scaled to its container.
 * `step(ctx, dt, t)` is called every frame with dt in seconds (clamped so tab switches don't teleport things).
 */
export function useCanvasLoop(step: (ctx: CanvasRenderingContext2D, dt: number, t: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null)
  const stepRef = useRef(step)
  stepRef.current = step
  useEffect(() => {
    const c = ref.current!
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    c.width = W * dpr
    c.height = H * dpr
    const ctx = c.getContext('2d')!
    ctx.scale(dpr, dpr)
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      stepRef.current(ctx, dt, now / 1000)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return ref
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

export const rand = (a: number, b: number) => a + Math.random() * (b - a)

/** Tiny WebAudio blips so games feel alive without shipping sound files. Silent if muted or unsupported. */
let actx: AudioContext | null = null
export function blip(freq = 600, dur = 0.08, type: OscillatorType = 'square', vol = 0.04) {
  if (localStorage.getItem('marlowby:sound') === 'off') return
  try {
    actx ??= new AudioContext()
    const o = actx.createOscillator()
    const g = actx.createGain()
    o.type = type
    o.frequency.value = freq
    g.gain.setValueAtTime(vol, actx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur)
    o.connect(g).connect(actx.destination)
    o.start()
    o.stop(actx.currentTime + dur)
  } catch {
    /* no audio */
  }
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
