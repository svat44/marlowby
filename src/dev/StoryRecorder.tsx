import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react'
import { motionValue } from 'motion/react'
import type { RecordHandle } from '../components/journey/JourneyScene'
import { FILMED_SECONDS, PLAY_SECONDS, VIDEO, storyAt } from '../components/journey/story'
import '../components/journey/Journey.css'

const JourneyCanvas = lazy(() => import('../components/journey/JourneyScene'))

/*
 * Development only (/__record-story): the 3D story, stepped one frame at a time so scripts/record-story.mjs can
 * film it. Open it with ?quality=high. It puts window.__story on the page; the script does the rest.
 */

type Api = {
  /** The filming plan, from story.ts. */
  plan: { frames: number; filmed: number; played: number }
  /** Story position at `time` seconds into the filmed story. */
  at: (time: number) => number
  /** Draw a frame at `time` seconds on the scene clock, at story position `p`, and return it as a data URL. */
  frame: (time: number, p: number, shoot: boolean) => Promise<string | null>
  /** Open a box (or none), and lift an item out of it (or none). */
  choose: (picked: number | null, item: number | null) => Promise<void>
}

declare global {
  interface Window {
    __story?: Api
  }
}

export default function StoryRecorder() {
  const progress = useMemo(() => motionValue(0), [])
  const focus = useMemo(() => ({ current: null as number | null }), [])
  const [picked, setPicked] = useState<number | null>(null)
  const [handle, setHandle] = useState<RecordHandle | null>(null)
  const record = useCallback((h: RecordHandle) => setHandle(h), [])

  useEffect(() => {
    document.documentElement.classList.add('recording')
    return () => document.documentElement.classList.remove('recording')
  }, [])

  useEffect(() => {
    if (!handle) return
    window.__story = {
      plan: { frames: VIDEO.frames, filmed: FILMED_SECONDS, played: PLAY_SECONDS },
      at: storyAt,
      async frame(time, p, shoot) {
        progress.set(p)
        handle.step(time)
        if (!shoot) return null
        // the scene is drawn at twice the size; scale it down here for smooth, film-like edges
        const out = document.createElement('canvas')
        out.width = window.innerWidth
        out.height = window.innerHeight
        const ctx = out.getContext('2d')!
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(handle.canvas, 0, 0, out.width, out.height)
        return out.toDataURL('image/png')
      },
      async choose(box, item) {
        setPicked(box)
        focus.current = item
        // let React hand the new box to the scene
        await new Promise((r) => setTimeout(r, 50))
      },
    }
  }, [handle, progress, focus])

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999 }}>
      <Suspense fallback={null}>
        <JourneyCanvas progress={progress} picked={picked} focus={focus} onPick={() => undefined} onReady={() => undefined} record={record} />
      </Suspense>
    </div>
  )
}
