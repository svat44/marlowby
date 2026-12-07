import { useEffect, useMemo, useRef } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, type MotionValue } from 'motion/react'
import { CITIES } from './data'

/** Phones held upright get the video filmed for a tall screen; everything else the 16:9 one. */
function useShape() {
  return useMemo(() => (window.matchMedia('(max-aspect-ratio: 4/5)').matches ? 'tall' : 'wide'), [])
}

const DIR = '/media/story'

/**
 * The 3D story, as a video recorded from it (scripts/record-story.mjs). It only moves while the page scrolls:
 * each scroll position is one frame, so it stops when you stop. At the end, stills recorded from the same scene
 * show the box you open and each item lifted out of it, until the live 3D room is ready to take over.
 */
export function StoryVideo({
  share,
  picked,
  lifted,
  stills = true,
}: {
  share: MotionValue<number>
  picked: number | null
  lifted: number | null
  /** Show the recorded box stills; off while the live 3D room has taken over. */
  stills?: boolean
}) {
  const shape = useShape()
  const video = useRef<HTMLVideoElement>(null)
  const pending = useRef<number | null>(null)

  // seek one frame at a time: if the video is still busy, keep only the latest request
  const seek = (t: number) => {
    const v = video.current
    if (!v || !v.duration) return
    if (v.seeking) pending.current = t
    else v.currentTime = t
  }
  const to = (x: number) => {
    const v = video.current
    if (v?.duration) seek(Math.min(Math.max(x, 0), 1) * (v.duration - 0.02))
  }
  useMotionValueEvent(share, 'change', to)

  // the box stills load once the story is near the room, so they are ready by the time a box is opened
  const near = share.get() > 0.7
  useEffect(() => {
    let done = false
    const load = () => {
      if (done) return
      done = true
      CITIES.forEach((c, box) => {
        new Image().src = `${DIR}/open-${box}-${shape}.webp`
        c.items.forEach((_, item) => (new Image().src = `${DIR}/item-${box}-${item}-${shape}.webp`))
      })
    }
    if (near) load()
    return share.on('change', (x) => x > 0.7 && load())
  }, [share, shape, near])

  const still = !stills || picked === null ? null : lifted === null ? `open-${picked}` : `item-${picked}-${lifted}`

  return (
    <div className="journey__video" aria-hidden="true">
      <video
        ref={video}
        muted
        playsInline
        preload="auto"
        poster={`${DIR}/poster-${shape}.webp`}
        src={`${DIR}/story-${shape}.mp4`}
        onSeeked={() => {
          if (pending.current === null) return
          const t = pending.current
          pending.current = null
          seek(t)
        }}
        onLoadedMetadata={() => to(share.get())}
      />
      <AnimatePresence initial={false}>
        {still && (
          <motion.img
            key={still}
            src={`${DIR}/${still}-${shape}.webp`}
            alt=""
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
