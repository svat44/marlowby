import { useCallback, useEffect, useRef, useState } from 'react'
import { useMotionValueEvent, useTransform, motion, type MotionValue } from 'motion/react'
import { CHAPTERS, PLAY_SECONDS, storyAt, storyTime } from './story'

const chapterAt = (p: number) => CHAPTERS.reduce((found, c, i) => (p >= c.from ? i : found), 0)

/** The dots down the side: where you are in the story, and a way to jump to any part of it. */
export function Rail({ p, onJump }: { p: MotionValue<number>; onJump: (at: number) => void }) {
  const [now, setNow] = useState(() => chapterAt(p.get()))
  useMotionValueEvent(p, 'change', (x) => setNow(chapterAt(x)))
  const filled = useTransform(p, [0, 0.93], [0, 1])
  return (
    <>
      <motion.div className="journey__progress" style={{ scaleX: filled }} aria-hidden="true" />
      <nav className="journey__rail" aria-label="Story chapters">
        <ol>
          {CHAPTERS.map((c, i) => (
            <li key={c.name}>
              <button type="button" aria-label={c.name} aria-current={now === i ? 'step' : undefined} onClick={() => onJump(c.at)}>
                <span>{c.name}</span>
                <i aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </>
  )
}

/**
 * Scrolls the page through the story at a steady, filmed pace, so it can be presented hands-free.
 * Any scroll, touch, click or key press hands control straight back.
 */
export function usePlayStory(
  section: { current: HTMLElement | null },
  /** Progress through the 3D story, 0 to 1. */
  p: MotionValue<number>,
  /** The real footage that opens the section: its share of the scroll, and how long Play spends on it. */
  lead = { share: 0, seconds: 0 },
) {
  const [playing, setPlaying] = useState(false)
  const frame = useRef(0)

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current)
    setPlaying(false)
  }, [])

  const play = useCallback(
    (fromStart: boolean) => {
      const el = section.current!
      // negative time is the footage lead-in; from 0 on, the story's own timing takes over
      let time = fromStart || p.get() <= 0 ? -lead.seconds : storyTime(p.get())
      let before = performance.now()
      const at = (t: number) =>
        t < 0 ? lead.share * (1 + t / lead.seconds) : lead.share + (1 - lead.share) * storyAt(t)
      const tick = (now: number) => {
        time += Math.min((now - before) / 1000, 0.1)
        before = now
        window.scrollTo({ top: el.offsetTop + (el.offsetHeight - window.innerHeight) * at(time), behavior: 'instant' })
        if (time < PLAY_SECONDS) frame.current = requestAnimationFrame(tick)
        else setPlaying(false)
      }
      cancelAnimationFrame(frame.current)
      setPlaying(true)
      frame.current = requestAnimationFrame(tick)
    },
    [section, p, lead.share, lead.seconds],
  )

  useEffect(() => {
    if (!playing) return
    const interrupt = (e: Event) => {
      if (e.target instanceof Element && e.target.closest('[data-play]')) return
      stop()
    }
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown']
    events.forEach((name) => window.addEventListener(name, interrupt, { passive: true }))
    return () => events.forEach((name) => window.removeEventListener(name, interrupt))
  }, [playing, stop])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  return { playing, play, stop }
}
