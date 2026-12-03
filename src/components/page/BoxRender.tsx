import { useEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'

/*
 * The wooden box from the homepage story, as still pictures (drawn by src/dev/BoxStudio.tsx). Stepping
 * through the frames opens the lid; with a fine pointer the shut box can turn to follow the cursor.
 * With Reduce Motion it simply shows the box open or shut.
 */

const OPEN_FRAMES = 24
const TURN_FRAMES = 16
/** The turn frame that matches the angle the opening frames are drawn at. */
const RESTING_TURN = 3
/** Seconds to open, and to close. */
const OPENING = 0.9
const CLOSING = 0.6

const frame = (kind: 'open' | 'turn', i: number, width: number) => `/media/box/${kind}-${String(i).padStart(2, '0')}-${width}.webp`

type Props = {
  /** Width of the picture, any CSS length. */
  size: string
  open?: boolean
  /** Opens while pointed at (fine pointers only). */
  openOnHover?: boolean
  /** The shut box turns a little toward the cursor (fine pointers only). */
  follow?: boolean
  /** Moves the box sideways, as a fraction of its width, as if sliding off to be shipped. */
  slide?: number
  className?: string
}

export function BoxRender({ size, open = false, openOnHover = false, follow = false, slide = 0, className = '' }: Props) {
  const reduce = useReducedMotion()
  const fine = useMemo(() => window.matchMedia('(hover: hover) and (pointer: fine)').matches, [])
  const host = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(480)
  const [pointed, setPointed] = useState(false)
  const [opened, setOpened] = useState(open ? 1 : 0)
  const [turn, setTurn] = useState(RESTING_TURN)
  const progress = useRef(open ? 1 : 0)
  const wanted = open || (openOnHover && fine && pointed)

  // the sharper pictures only where they will be seen
  useEffect(() => {
    const el = host.current
    if (!el) return
    setWidth(el.clientWidth * window.devicePixelRatio > 520 ? 960 : 480)
  }, [])

  // fetch the frames once the box is close to the screen, so opening never waits on the network
  useEffect(() => {
    const el = host.current
    if (!el || reduce) return
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      seen.disconnect()
      for (let i = 0; i < OPEN_FRAMES; i++) new Image().src = frame('open', i, width)
      if (follow && fine) for (let i = 0; i < TURN_FRAMES; i++) new Image().src = frame('turn', i, width)
    }, { rootMargin: '300px' })
    seen.observe(el)
    return () => seen.disconnect()
  }, [width, follow, fine, reduce])

  // lid: run the frames toward open or shut
  useEffect(() => {
    const target = wanted ? 1 : 0
    if (reduce) {
      progress.current = target
      setOpened(target)
      return
    }
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      const step = dt / (target ? OPENING : CLOSING)
      progress.current = target ? Math.min(1, progress.current + step) : Math.max(0, progress.current - step)
      setOpened(progress.current)
      if (progress.current !== target) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [wanted, reduce])

  // turning toward the cursor, only while shut
  useEffect(() => {
    if (!follow || !fine || reduce) return
    const move = (e: PointerEvent) => {
      const el = host.current
      if (!el) return
      const box = el.getBoundingClientRect()
      const across = (e.clientX - (box.left + box.width / 2)) / Math.max(window.innerWidth / 2, 1)
      const k = Math.min(Math.max((across + 1) / 2, 0), 1)
      setTurn(Math.round(k * (TURN_FRAMES - 1)))
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [follow, fine, reduce])

  const src = opened > 0 || !follow ? frame('open', Math.round(opened * (OPEN_FRAMES - 1)), width) : frame('turn', turn, width)

  return (
    <div
      ref={host}
      className={`box-render ${className}`}
      style={{ width: size, transform: slide ? `translateX(${slide * 100}%)` : undefined }}
      onPointerEnter={() => setPointed(true)}
      onPointerLeave={() => setPointed(false)}
      aria-hidden="true"
    >
      <img src={src} alt="" width={960} height={720} draggable={false} decoding="async" />
    </div>
  )
}
