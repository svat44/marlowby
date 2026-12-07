import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { motion, useMotionValueEvent, useTransform, type MotionValue } from 'motion/react'
import { SEQ } from './introTimeline'

/** The box's 3D scene is a separate chunk: it loads while the footage is still playing. */
const BoxStage = lazy(() => import('./BoxStage'))

/**
 * The homepage opening: the New York drone footage plays in full, slowly, then the city is drawn into the
 * Marlowby box, which turns to face you and is dived into until its logo fills the screen.
 *
 * `playhead` (0 to 1 over the whole opening, see introTimeline.ts) is written here. It runs on its own clock;
 * `scroll` (0 to 1 over the stretch of page given to the opening) can only push it ahead, so scrolling plays it
 * faster and never stalls it, and scrolling back up rewinds it. `wake` (0 to 1) fades the box away onto the
 * story that follows.
 */
/** How many times faster than real time scrolling can push the opening through the stretch where the light pours in. */
const PUSH = 3

export function Intro({ playhead, scroll, wake, hold }: { playhead: MotionValue<number>; scroll: MotionValue<number>; wake: MotionValue<number>; hold: MotionValue<boolean> }) {
  const video = useRef<HTMLVideoElement>(null)

  // the clock, and the footage that follows it
  useEffect(() => {
    const v = video.current
    if (!v) return
    let raf = 0
    let last = performance.now()
    let clock = scroll.get() * SEQ.total
    let lastScroll = scroll.get()
    let drivenAt = -1e9
    let pending: number | null = null
    let starting = false
    let canPlay = true
    let shown = -1

    const seek = (t: number) => {
      if (!v.duration) return
      if (v.seeking) pending = t
      else v.currentTime = t
    }
    const onSeeked = () => {
      if (pending === null) return
      const t = pending
      pending = null
      seek(t)
    }
    v.addEventListener('seeked', onSeeked)

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      const sc = scroll.get()
      const pushed = sc * SEQ.total
      const back = sc < lastScroll - 1e-5
      lastScroll = sc
      // the visitor can pause the about tour: the clock then stands still, and only scrolling moves it
      const held = hold.get() && clock >= SEQ.aboutFrom * SEQ.total
      const next = held ? clock : clock + dt
      // scrolling can hurry the city's light into the box, but not skip it: through that stretch it pushes at most
      // PUSH times faster than real time, so the streaks always have a few seconds on screen
      const from = SEQ.raysFrom * SEQ.total
      const to = SEQ.panFrom * SEQ.total
      const reach = pushed <= from || clock >= to ? pushed : clock < from ? from : Math.min(pushed, clock + dt * PUSH)
      if (back) {
        clock = Math.min(clock, pushed)
        drivenAt = now
      } else if (reach > next) {
        clock = reach
        drivenAt = now
      } else {
        clock = next
      }
      clock = Math.min(clock, SEQ.total)
      if (clock / SEQ.total !== shown) {
        shown = clock / SEQ.total
        playhead.set(shown)
      }

      if (!v.duration) return
      const length = v.duration - 0.04
      if (clock >= SEQ.footage) {
        if (!v.paused) v.pause()
        if (Math.abs(v.currentTime - length) > 0.05) seek(length)
        return
      }
      const target = (clock / SEQ.footage) * length
      if (now - drivenAt < 250 || !canPlay) {
        // the scroll is moving it (or the browser won't play by itself): show the frame for this moment
        if (!v.paused) v.pause()
        seek(target)
      } else {
        v.playbackRate = v.duration / SEQ.footage
        if (v.paused && !starting) {
          starting = true
          v.play().catch(() => (canPlay = false)).finally(() => (starting = false))
        }
        if (Math.abs(v.currentTime - target) > 0.25) seek(target)
      }
    }
    raf = requestAnimationFrame(tick)
    playhead.set(clock / SEQ.total)
    return () => {
      cancelAnimationFrame(raf)
      v.removeEventListener('seeked', onSeeked)
    }
  }, [playhead, scroll, hold])

  // the box scene loads once the page is up, and draws only from just before it is needed to just after it is gone
  const [mountBox, setMountBox] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setMountBox(true), 1500)
    return () => window.clearTimeout(timer)
  }, [])
  const [live, setLive] = useState(() => playhead.get() > SEQ.boxFrom - 0.04 && playhead.get() < SEQ.aboutFrom + 0.01 && wake.get() < 1)
  const update = () => setLive(playhead.get() > SEQ.boxFrom - 0.04 && playhead.get() < SEQ.aboutFrom + 0.01 && wake.get() < 1)
  useMotionValueEvent(playhead, 'change', update)
  useMotionValueEvent(wake, 'change', update)

  const veil = useTransform(playhead, [0, 0.1], [0.55, 0.12])
  // the real city warms to gold and fades into the sunset behind it (a frame of the 3D city at evening), and the
  // sunset goes dark as the box takes the last of the light: the city has gone into the box
  const warm = useTransform(playhead, [SEQ.raysFrom, SEQ.fadeFrom], [0, 0.55])
  const film = useTransform(playhead, [SEQ.fadeFrom, SEQ.absorbFrom], [1, 0])
  const sunset = useTransform(playhead, [SEQ.fadeFrom, SEQ.absorbFrom, SEQ.absorbFrom + (SEQ.panFrom - SEQ.absorbFrom) * 0.6, SEQ.panFrom + 0.03], [0, 1, 1, 0])
  const drift = useTransform(playhead, [SEQ.fadeFrom, SEQ.panFrom], [1, 1.08])
  // the logo fills the screen, then the picture goes to black before the plane's clouds come up
  const black = useTransform(playhead, [SEQ.splashFrom, SEQ.aboutFrom], [0, 1])
  const opacity = useTransform(wake, [0, 1], [1, 0])
  const visibility = useTransform(opacity, (o) => (o < 0.01 ? 'hidden' : 'visible'))

  return (
    <motion.div className="journey__intro" style={{ opacity, visibility }} aria-hidden="true">
      <motion.div className="journey__intro-sunset" style={{ opacity: sunset }}>
        <motion.picture style={{ scale: drift }}>
          <source media="(max-aspect-ratio: 4/5)" srcSet="/media/intro-plate-tall.webp" />
          <img src="/media/intro-plate-wide.webp" alt="" />
        </motion.picture>
        <div className="journey__intro-sun" />
      </motion.div>
      <motion.div className="journey__intro-film" style={{ opacity: film }}>
        <video ref={video} muted playsInline preload="auto" poster="/media/nyc-poster.jpg">
          <source src="/media/nyc-play-small.mp4" type="video/mp4" media="(max-width: 700px)" />
          <source src="/media/nyc-play.mp4" type="video/mp4" />
        </video>
        <motion.div className="journey__footage-veil" style={{ opacity: veil }} />
        <motion.div className="journey__intro-gold" style={{ opacity: warm }} />
      </motion.div>
      {mountBox && (
        <div className="journey__intro-boxwrap">
          <Suspense fallback={null}>
            <BoxStage playhead={playhead} active={live} />
          </Suspense>
        </div>
      )}
      <motion.div className="journey__intro-black" style={{ opacity: black }} />
    </motion.div>
  )
}
