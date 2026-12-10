import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

const FRAMES = 60
const REST = 28 // the open box, items showing
const W = 900
const H = 700

const src = (i: number) => `/media/turn/explorer-${String(((i % FRAMES) + FRAMES) % FRAMES).padStart(2, '0')}.webp`

/**
 * The red box on the sign-in panel. Move the pointer across the panel and the box turns with it; left alone it drifts
 * slowly. With reduced motion it is a still frame. The frames are the same pre-rendered turntable the Plans page uses.
 */
export default function AuthBox({ className }: { className?: string }) {
  const reduce = useReducedMotion() ?? false
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return

    const images: (HTMLImageElement | null)[] = Array(FRAMES).fill(null)
    let drawn = -1
    const paint = (frame: number) => {
      // nearest frame that has loaded, so the box never blinks out while the rest arrive
      for (let d = 0; d < FRAMES; d++) {
        for (const i of [frame - d, frame + d]) {
          const img = images[((i % FRAMES) + FRAMES) % FRAMES]
          if (img) {
            if (drawn === frame) return
            drawn = frame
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
        images[i] = img
        paint(Math.round(pos))
      }
      img.src = src(i)
    }

    let pos = REST
    load(REST)
    if (reduce) return

    // the rest of the turn loads in the background, nearest the resting frame first
    const order = Array.from({ length: FRAMES }, (_, i) => i).filter((i) => i !== REST).sort((a, b) => Math.abs(a - REST) - Math.abs(b - REST))
    const timer = window.setTimeout(() => order.forEach(load), 250)

    let target = REST
    let lastMove = 0
    let raf = 0
    let visible = true
    const stage = el.closest<HTMLElement>('[data-auth-stage]') ?? el

    const move = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect()
      const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
      target = REST + (x - 0.5) * FRAMES * 0.9
      lastMove = performance.now()
    }
    stage.addEventListener('pointermove', move)

    const tick = () => {
      if (visible && !document.hidden) {
        if (performance.now() - lastMove > 2200) target += 0.12 // idle drift
        pos += (target - pos) * 0.12
        paint(Math.round(pos))
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
    io.observe(el)

    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
      stage.removeEventListener('pointermove', move)
      io.disconnect()
    }
  }, [reduce])

  return <canvas ref={canvas} className={className} width={W} height={H} role="img" aria-label="An open red Marlowby box holding a map, a bottle of hot sauce, a box of pecan pralines and a bag of coffee" />
}
