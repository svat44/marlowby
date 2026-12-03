import { useRef } from 'react'
import { motion, useMotionValueEvent, useTransform, type MotionValue } from 'motion/react'

/** Fog colour of the 3D city's first look, so the real footage dissolves straight into it. */
const HAZE = '#c4887a'

/**
 * The real NYC footage, scrubbed by scroll, that hands over to the 3D drone shot.
 * `intro` runs 0 → 1 across the footage section and keeps climbing past 1 for the handoff.
 */
export function Footage({ intro }: { intro: MotionValue<number> }) {
  const video = useRef<HTMLVideoElement>(null)
  const pending = useRef<number | null>(null)

  // push in toward the skyline, then wash out into the 3D city's haze
  const scale = useTransform(intro, [0, 0.55, 1], [1, 1.06, 1.32])
  const opacity = useTransform(intro, [0.78, 1], [1, 0])
  const visibility = useTransform(opacity, (o) => (o < 0.01 ? 'hidden' : 'visible'))
  const veil = useTransform(intro, [0, 0.35], [0.55, 0.12])
  const haze = useTransform(intro, [0.55, 0.95, 1.18], [0, 0.85, 0])
  const blur = useTransform(intro, [0.7, 1], ['blur(0px)', 'blur(6px)'])

  // Seek one frame at a time: if the video is still busy, keep only the latest request.
  const seek = (t: number) => {
    const v = video.current
    if (!v || !v.duration) return
    if (v.seeking) pending.current = t
    else v.currentTime = t
  }
  const onSeeked = () => {
    if (pending.current === null) return
    const t = pending.current
    pending.current = null
    seek(t)
  }
  useMotionValueEvent(intro, 'change', (x) => {
    const v = video.current
    if (!v || !v.duration) return
    seek(Math.min(Math.max(x, 0), 1) * (v.duration - 0.05))
  })

  return (
    <>
      <motion.div className="journey__footage" style={{ opacity, scale, visibility, filter: blur }} aria-hidden="true">
        <video
          ref={video}
          muted
          playsInline
          preload="auto"
          poster="/media/nyc-poster.jpg"
          onSeeked={onSeeked}
          onLoadedMetadata={() => seek(Math.min(Math.max(intro.get(), 0), 1) * (video.current!.duration - 0.05))}
        >
          <source src="/media/nyc-scrub-small.mp4" type="video/mp4" media="(max-width: 700px)" />
          <source src="/media/nyc-scrub.mp4" type="video/mp4" />
        </video>
        <motion.div className="journey__footage-veil" style={{ opacity: veil }} />
      </motion.div>
      <motion.div className="journey__cut" style={{ opacity: haze, backgroundColor: HAZE }} aria-hidden="true" />
    </>
  )
}
