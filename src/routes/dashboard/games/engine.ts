import { useEffect, useRef } from 'react'
import { soundOn } from '../store'

/** Every canvas game draws in an 800×500 logical space; CSS scales it to the dialog. */
export const W = 800
export const H = 500

export const rand = (a: number, b: number) => a + Math.random() * (b - a)
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]

/** The device setting or the dashboard's own "Reduce motion" switch. */
export const reducedMotion = () =>
  document.documentElement.classList.contains('dash-reduced') || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Runs the frame loop for a W×H canvas, sharp on high-density screens.
 * `step(ctx, dt, t)` gets dt in seconds, capped so a stalled frame never teleports anything.
 */
export function useCanvasLoop(step: (ctx: CanvasRenderingContext2D, dt: number, t: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null)
  const stepRef = useRef(step)
  stepRef.current = step
  useEffect(() => {
    const c = ref.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    c.width = Math.round(W * dpr)
    c.height = Math.round(H * dpr)
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000))
      last = now
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      stepRef.current(ctx, dt, now / 1000)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return ref
}

/** Calls pause() when the tab is hidden or the window loses focus, so nobody loses a run to a notification. */
export function useAutoPause(pause: () => void) {
  const r = useRef(pause)
  r.current = pause
  useEffect(() => {
    const vis = () => { if (document.hidden) r.current() }
    const blur = () => r.current()
    document.addEventListener('visibilitychange', vis)
    window.addEventListener('blur', blur)
    return () => {
      document.removeEventListener('visibilitychange', vis)
      window.removeEventListener('blur', blur)
    }
  }, [])
}

/** Window key handlers for a game. Space and Enter on a focused button stay with the button. */
export function useGameKeys(down: (e: KeyboardEvent) => void, up?: (e: KeyboardEvent) => void) {
  const d = useRef(down)
  const u = useRef(up)
  d.current = down
  u.current = up
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if ((e.key === ' ' || e.key === 'Enter') && t?.closest?.('button, a, input, textarea, select, [role="application"]')) return
      d.current(e)
    }
    const onUp = (e: KeyboardEvent) => u.current?.(e)
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [])
}

const rgbCache = new Map<string, [number, number, number]>()
const rgb = (hex: string) => {
  let v = rgbCache.get(hex)
  if (!v) {
    const n = parseInt(hex.slice(1), 16)
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    rgbCache.set(hex, v)
  }
  return v
}
/** Blend two #rrggbb colors. */
export function mix(a: string, b: string, t: number) {
  if (t <= 0) return a
  if (t >= 1) return b
  const x = rgb(a)
  const y = rgb(b)
  return `rgb(${Math.round(x[0] + (y[0] - x[0]) * t)},${Math.round(x[1] + (y[1] - x[1]) * t)},${Math.round(x[2] + (y[2] - x[2]) * t)})`
}

type Part = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; grav: number; chip: boolean; rot: number; vr: number }
type Pop = { x: number; y: number; text: string; color: string; life: number; size: number }

/** Bursts, score pops and screen shake. With reduced motion: fewer bits and no shake. */
export class Fx {
  parts: Part[] = []
  pops: Pop[] = []
  shake = 0
  calm = reducedMotion()

  burst(x: number, y: number, color: string, n = 14, speed = 220, opts: { grav?: number; chip?: boolean; up?: number } = {}) {
    const count = this.calm ? Math.ceil(n / 3) : n
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2
      const v = speed * (0.3 + Math.random() * 0.7)
      this.parts.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - (opts.up ?? speed * 0.35),
        life: 0,
        max: 0.45 + Math.random() * 0.55,
        size: 2.5 + Math.random() * 4.5,
        color,
        grav: opts.grav ?? 520,
        chip: !!opts.chip,
        rot: Math.random() * 6,
        vr: rand(-10, 10),
      })
    }
  }

  trail(x: number, y: number, color: string, size = 6, vx = -120) {
    this.parts.push({ x, y, vx: vx + rand(-20, 20), vy: rand(-20, 20), life: 0, max: 0.45, size, color, grav: -30, chip: false, rot: 0, vr: 0 })
  }

  pop(x: number, y: number, text: string, color = '#fffaf0', size = 22) {
    this.pops.push({ x, y, text, color, life: 0, size })
  }

  kick(n: number) {
    if (!this.calm) this.shake = Math.max(this.shake, n)
  }

  update(dt: number) {
    for (const p of this.parts) {
      p.life += dt
      p.vy += p.grav * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.rot += p.vr * dt
    }
    if (this.parts.length) this.parts = this.parts.filter((p) => p.life < p.max)
    for (const p of this.pops) {
      p.life += dt
      p.y -= 46 * dt
    }
    if (this.pops.length) this.pops = this.pops.filter((p) => p.life < 0.95)
    this.shake = Math.max(0, this.shake - 45 * dt)
  }

  /** Call right before drawing the world. */
  begin(ctx: CanvasRenderingContext2D) {
    if (this.shake > 0.2) ctx.translate(rand(-this.shake, this.shake), rand(-this.shake, this.shake))
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const p of this.parts) {
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.max)
      ctx.fillStyle = p.color
      if (p.chip) {
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66)
        ctx.restore()
      } else {
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size / 2 + p.life * 6, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
    if (!this.pops.length) return
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    for (const p of this.pops) {
      const k = p.life / 0.95
      ctx.globalAlpha = k < 0.65 ? 1 : Math.max(0, 1 - (k - 0.65) / 0.35)
      const grow = this.calm ? 1 : Math.min(1, 0.6 + p.life * 5)
      ctx.font = `700 ${Math.round(p.size * grow)}px "Work Sans Variable", "Work Sans", system-ui, sans-serif`
      ctx.lineWidth = 5
      ctx.strokeStyle = 'rgba(12,18,14,.8)'
      ctx.strokeText(p.text, p.x, p.y)
      ctx.fillStyle = p.color
      ctx.fillText(p.text, p.x, p.y)
    }
    ctx.globalAlpha = 1
  }
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

export function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

/* ---------- sound: small synthesized blips, no audio files ---------- */
let actx: AudioContext | null = null
function audio() {
  if (!soundOn()) return null
  try {
    actx ??= new AudioContext()
    if (actx.state === 'suspended') void actx.resume()
    return actx
  } catch {
    return null
  }
}

export function tone(freq: number, dur = 0.08, type: OscillatorType = 'square', vol = 0.04, slideTo?: number, delay = 0) {
  const a = audio()
  if (!a) return
  try {
    const t0 = a.currentTime + delay
    const o = a.createOscillator()
    const g = a.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t0)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    o.connect(g).connect(a.destination)
    o.start(t0)
    o.stop(t0 + dur + 0.03)
  } catch {
    /* no audio */
  }
}

const arp = (notes: number[], step = 0.07, type: OscillatorType = 'triangle', vol = 0.05, dur = 0.12) =>
  notes.forEach((f, i) => tone(f, dur, type, vol, undefined, i * step))

export const sfx = {
  lift: () => tone(420, 0.09, 'triangle', 0.045, 640),
  point: () => tone(880, 0.05, 'square', 0.022),
  coin: () => { tone(988, 0.06, 'square', 0.03); tone(1319, 0.13, 'square', 0.03, undefined, 0.06) },
  power: () => arp([523, 659, 784, 1047]),
  level: () => arp([392, 523, 659, 784], 0.09, 'triangle', 0.05, 0.16),
  hit: () => tone(220, 0.38, 'sawtooth', 0.055, 45),
  shield: () => tone(260, 0.24, 'triangle', 0.06, 980),
  miss: () => tone(300, 0.16, 'triangle', 0.035, 190),
  flip: () => tone(540, 0.05, 'triangle', 0.03, 760),
  match: () => { tone(660, 0.08, 'triangle', 0.05); tone(990, 0.16, 'triangle', 0.05, undefined, 0.07) },
  win: () => arp([523, 659, 784, 1047, 1319], 0.08, 'triangle', 0.05, 0.18),
  tick: () => tone(1250, 0.03, 'square', 0.018),
  gust: () => tone(170, 0.6, 'sine', 0.05, 80),
  dash: () => tone(300, 0.12, 'sawtooth', 0.025, 900),
  drop: () => tone(760, 0.14, 'triangle', 0.05, 320),
  pin: () => { tone(880, 0.05, 'triangle', 0.04); tone(660, 0.09, 'triangle', 0.04, undefined, 0.05) },
}
