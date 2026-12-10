import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

const FRAMES = 60
const W = 900
const H = 700
const src = (i: number) => `/media/turn/explorer-${String(((i % FRAMES) + FRAMES) % FRAMES).padStart(2, '0')}.webp`

/**
 * The red box, turned to a chosen frame of the pre-rendered turntable. Change `frame` and the box rolls there
 * (shortest way round, eased); with reduced motion it simply shows the new frame.
 */
export default function TurnStage({ frame, label, className, style, still = false }: { frame: number; label: string; className?: string; style?: React.CSSProperties; still?: boolean }) {
  const reduce = useReducedMotion() ?? false
  const canvas = useRef<HTMLCanvasElement>(null)
  const target = useRef(frame)
  target.current = frame
  const poke = useRef<() => void>(() => {})

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    const images: (HTMLImageElement | null)[] = Array(FRAMES).fill(null)
    let pos = target.current
    let drawnImg: HTMLImageElement | null = null
    let dead = false
    let raf = 0

    const paint = (f: number) => {
      const idx = ((f % FRAMES) + FRAMES) % FRAMES
      for (let d = 0; d < FRAMES; d++) {
        for (const i of [idx - d, idx + d]) {
          const img = images[((i % FRAMES) + FRAMES) % FRAMES]
          if (img) {
            if (drawnImg === img) return
            drawnImg = img
            ctx.clearRect(0, 0, W, H)
            ctx.drawImage(img, 0, 0, W, H)
            return
          }
        }
      }
    }
    const load = (i: number) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => {
        if (dead) return
        images[i] = img
        paint(Math.round(pos))
      }
      img.src = src(i)
    }
    load(((Math.round(pos) % FRAMES) + FRAMES) % FRAMES)
    // a still box needs only its own frame; a turning one loads the rest in the background
    const timer = window.setTimeout(() => {
      if (still) return
      for (let i = 0; i < FRAMES; i++) if (!images[i]) load(i)
    }, 200)

    const step = () => {
      // take the short way round the 60-frame circle
      let delta = target.current - pos
      delta = ((((delta + FRAMES / 2) % FRAMES) + FRAMES) % FRAMES) - FRAMES / 2
      if (reduce || Math.abs(delta) < 0.05) {
        pos = target.current
        paint(Math.round(pos))
        raf = 0
        return
      }
      pos += delta * 0.1
      paint(Math.round(pos))
      raf = requestAnimationFrame(step)
    }
    poke.current = () => {
      if (!raf) raf = requestAnimationFrame(step)
    }
    poke.current()
    return () => {
      dead = true
      images.length = 0
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [reduce, still])

  useEffect(() => poke.current(), [frame])

  return <canvas ref={canvas} className={className} style={style} width={W} height={H} role="img" aria-label={label} />
}
