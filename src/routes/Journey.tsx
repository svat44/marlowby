import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { Link } from 'react-router-dom'
import { CITIES, T } from '../components/journey/data'
import { Rail, usePlayStory } from '../components/journey/StoryControls'
import { Footage } from '../components/journey/Footage'
import { StoryVideo } from '../components/journey/StoryVideo'
import { LiveRoom } from '../components/journey/LiveRoom'
import { FILMED_SECONDS, storyAtVideo, storyTime, videoAtStory } from '../components/journey/story'
import '../components/journey/Journey.css'

/**
 * Start the live 3D room once the page has loaded. It is built and drawn in a background thread
 * (components/journey/LiveRoom.tsx), so it never holds up scrolling or the video.
 */
function useLoadLater() {
  const [go, setGo] = useState(false)
  useEffect(() => {
    let timer = 0
    const start = () => {
      timer = window.setTimeout(() => setGo(true), 300)
    }
    if (document.readyState === 'complete') start()
    else window.addEventListener('load', start, { once: true })
    return () => {
      window.removeEventListener('load', start)
      window.clearTimeout(timer)
    }
  }, [])
  return go
}

/** Seconds into the filmed story when the room's lights begin to come up (the scene's own rule). */
const LIGHTS_FROM = storyTime(T.insideAt + 0.014)

/** The official BPA slogan, verbatim (PRODUCT.md). It introduces the product, above the plain promise. */
const SLOGAN = 'Marlowby: Explore Your City, One Box at a Time.'
/** What the product is, in one line: the homepage h1. */
const PROMISE = 'A different U.S. city, delivered every month.'

/** Where each tagline over the story shows, as story positions [from, to]. */
const CAPTIONS = {
  imagine: [0.098, 0.19],
  marlowby: [0.196, 0.29],
  air: [T.explainEnd + 0.03, T.drop + 0.052],
  road: [T.planeEnd + 0.036, T.driveEnd - 0.012],
  door: [T.driveEnd + 0.008, T.landAt + 0.026],
} as const satisfies Record<string, readonly [number, number]>

/** How much slower the story moves under the scroll while a tagline is fully up, so there is time to read it. */
const LINGER = 2.5

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

/**
 * How the scroll moves through the video: evenly, except that it eases down to 1/LINGER speed while a tagline is up
 * and back again after. `scroll` is the share of the story's scroll passed at each step of the video (`STEPS` even steps).
 */
const pacing = (() => {
  const STEPS = 600
  const weight = (share: number) => {
    const p = storyAtVideo(share)
    const up = Math.max(...Object.values(CAPTIONS).map(([from, to]) => smooth(from + 0.004, from + 0.02, p) * (1 - smooth(to - 0.02, to - 0.004, p))))
    return 1 + (LINGER - 1) * up
  }
  const scroll = [0]
  for (let i = 1; i <= STEPS; i++) scroll.push(scroll[i - 1] + weight((i - 0.5) / STEPS))
  const total = scroll[STEPS]
  return { steps: STEPS, scroll: scroll.map((x) => x / total), stretch: total / STEPS }
})()

/** Share of the video shown at a share of the story's scroll (both 0 to 1). */
function videoAtScroll(x: number) {
  const { steps, scroll } = pacing
  if (x <= 0) return 0
  if (x >= 1) return 1
  let low = 0
  let high = steps
  while (high - low > 1) {
    const mid = (low + high) >> 1
    if (scroll[mid] <= x) low = mid
    else high = mid
  }
  return (low + (x - scroll[low]) / (scroll[high] - scroll[low])) / steps
}

/** The reverse: share of the story's scroll at a share of the video. */
function scrollAtVideo(v: number) {
  const { steps, scroll } = pacing
  const at = Math.min(Math.max(v, 0), 1) * steps
  const i = Math.min(Math.floor(at), steps - 1)
  return scroll[i] + (scroll[i + 1] - scroll[i]) * (at - i)
}

/** The section's scroll, in screen heights: the opening footage, then the story, longer by the taglines' extra time. */
const FOOTAGE_SCREENS = 0.3
const STORY_SCREENS = 2.7 * pacing.stretch
/** Share of the scroll given to the real footage before the 3D journey starts. */
const INTRO = FOOTAGE_SCREENS / (FOOTAGE_SCREENS + STORY_SCREENS)
/** Height of the section: the scroll, plus the screen it is seen through. */
const SECTION_HEIGHT = `${Math.round((1 + FOOTAGE_SCREENS + STORY_SCREENS) * 100)}vh`
/** "Play the story" runs the whole thing in this many seconds. */
const PLAY_SECONDS = 3
/** Scroll position (0 to 1 down the section) for a point in the 3D story. */
const toScroll = (story: number) => INTRO + (1 - INTRO) * scrollAtVideo(videoAtStory(story))

/** A caption tied to a stretch of the scroll. Its words animate in each time it arrives. */
function Beat({ p, from, to, ready = true, className = '', children }: { p: MotionValue<number>; from: number; to: number; ready?: boolean; className?: string; children: React.ReactNode }) {
  const opacity = useTransform(p, [from, from + 0.014, to - 0.014, to], [0, 1, 1, 0])
  const y = useTransform(p, [from, from + 0.02, to - 0.02, to], [18, 0, 0, -18])
  const visibility = useTransform(opacity, (o) => (o < 0.02 ? 'hidden' : 'visible'))
  const inside = (x: number) => x > from + 0.003 && x < to - 0.006
  const [on, setOn] = useState(() => inside(p.get()))
  useMotionValueEvent(p, 'change', (x) => setOn(inside(x)))
  return (
    <motion.div className={`journey__beat ${className}${on && ready ? ' is-on' : ''}`} style={{ opacity, y, visibility }}>
      {children}
    </motion.div>
  )
}

/** Words that rise into place one after another. */
function Words({ text, after = 0 }: { text: string; after?: number }) {
  return (
    <>
      {text.split(' ').map((word, i) => (
        <Fragment key={i}>
          <span className="journey__word">
            <span style={{ transitionDelay: `${after + i * 75}ms` }}>{word}</span>
          </span>{' '}
        </Fragment>
      ))}
    </>
  )
}

/** Downloaded models, credited as their licences ask. */
const CC = 'CC BY 4.0'
const MODELS = [
  { title: 'New York (Brooklyn, Lower Manhattan), USA', author: 'jack.simmons', source: 'https://sketchfab.com/3d-models/new-york-brooklyn-lower-manhattan-usa-54cebe9b2c1745dca59bbb0c4e4b24a0', change: 'simplified, with new surfaces, streets and water', license: CC },
  { title: 'Dirty_car_061220', author: '3D Error 404', source: 'https://sketchfab.com/3d-models/dirty-car-061220-890c5f098d8e4edfaf67aa837705fd99', change: 'textures made smaller', license: CC },
  { title: 'Yellow Taxi/Cab - PS1 Car', author: 'MoiDev', source: 'https://sketchfab.com/3d-models/yellow-taxicab-ps1-car-056735b2dc7349938089d57ee9fde738', change: 'unchanged', license: 'CC BY-SA 4.0' },
  { title: 'Airplane | aircraft', author: 'Best top', source: 'https://sketchfab.com/3d-models/airplane-aircraft-6fb9a186c8884e679e56189d486169e8', change: 'repainted', license: CC },
  { title: 'Ration cardboard box', author: 'Sousinho', source: 'https://sketchfab.com/3d-models/ration-cardboard-box-29e117f496344efca7ae99ad69a11468', change: 'printing removed and relabelled', license: CC },
  { title: 'Truck', author: 'ROY', source: 'https://sketchfab.com/3d-models/truck-eda924f23ba04cd5b1e5160abf2320fa', change: 'shortened and repainted, with a new load box that opens', license: CC },
  { title: 'Wooden box', author: 'PrafullSingh', source: 'https://sketchfab.com/3d-models/wooden-box-fcfae1d44a6f4b75b5f393dd374f21bf', change: 'mesh and textures made lighter', license: CC },
]

function Title({ chapter, text }: { chapter: string; text: string }) {
  return (
    <div>
      <p className="journey__chapter">{chapter}</p>
      <h2 className="journey__title"><Words text={text} after={120} /></h2>
    </div>
  )
}

/** The homepage scroll story: real footage, the 3D journey (as a recorded video), then the sample boxes. */
export default function Journey() {
  const ref = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  // glides after the scroll, and settles all the way so it never snaps the last little bit
  const spring = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.5, restDelta: 0.00005, restSpeed: 0.0005 })
  const still = useMotionValue(0.93)
  // the real footage plays out over the first stretch; the recorded story gets the rest, a frame per step of scroll
  const intro = useTransform(spring, (s) => s / INTRO)
  const film = useTransform(spring, (s) => videoAtScroll((s - INTRO) / (1 - INTRO)))
  const end = useMotionValue(1)
  const share = reduced ? end : film
  // where the story is, for the captions, the chapter rail and the boxes at the end
  const story = useTransform(film, storyAtVideo)
  const p = reduced ? still : story
  // the live room is parked just before the boxes, so it is ready to take over from the video there
  const roomP = useTransform(p, (x) => Math.max(x, T.chooseAt - 0.03))
  const [choosing, setChoosing] = useState(!!reduced)
  const [picked, setPicked] = useState<number | null>(null)
  const pickedNow = useRef<number | null>(null)
  pickedNow.current = picked
  /** The city buttons, so closing a box can hand focus back to the one that opened it. */
  const cityButtons = useRef<(HTMLButtonElement | null)[]>([])
  const [jumping, setJumping] = useState(false)
  const jumpTimer = useRef(0)
  /** Which item card is being pointed at, so the box can show that item lifted out. */
  const [lifted, setLifted] = useState<number | null>(null)
  const focus3d = useRef<number | null>(null)
  focus3d.current = lifted
  // the live 3D room: started after the page loads, in a background thread, and kept running a few frames a
  // second under the video, so it is ready the moment the boxes come up. If it can't run, the stills stay.
  const load3d = useLoadLater()
  const [ready3d, setReady3d] = useState(false)
  const [failed3d, setFailed3d] = useState(false)
  const onReady3d = useCallback(() => setReady3d(true), [])
  const onFail3d = useCallback(() => setFailed3d(true), [])
  const live = ready3d && !failed3d && choosing
  /** Hands the video's moment to the live room as it takes over, so lamps and boxes match. */
  const arrival = useRef<number | null>(null)
  useEffect(() => {
    if (live) arrival.current = Math.max(0, share.get() * FILMED_SECONDS - LIGHTS_FROM)
  }, [live, share])
  const { playing, play, stop } = usePlayStory(ref, PLAY_SECONDS)

  useMotionValueEvent(p, 'change', (x) => {
    const on = x >= T.chooseAt - 0.02
    setChoosing(on)
    if (!on) setPicked(null)
  })

  // closing puts the lid back down and returns focus to that box's button
  const closeBox = useCallback(() => {
    const was = pickedNow.current
    if (was === null) return
    setPicked(null)
    cityButtons.current[was]?.focus()
  }, [])

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') closeBox() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [closeBox])

  // jumping dips through a dark frame, so it reads as an edit and not a glitch
  const jump = (at: number) => {
    stop()
    window.clearTimeout(jumpTimer.current)
    setJumping(true)
    jumpTimer.current = window.setTimeout(() => {
      const s = ref.current!
      const to = toScroll(at)
      window.scrollTo({ top: s.offsetTop + (s.offsetHeight - window.innerHeight) * to, behavior: 'instant' })
      spring.jump(to)
      jumpTimer.current = window.setTimeout(() => setJumping(false), 90)
    }, 240)
  }
  useEffect(() => () => window.clearTimeout(jumpTimer.current), [])
  useEffect(() => setLifted(null), [picked])

  const togglePlay = () => {
    if (playing) return stop()
    if (p.get() < 0.9) return play()
    // from the end, cut back to the opening and run it again
    setJumping(true)
    jumpTimer.current = window.setTimeout(() => {
      window.scrollTo({ top: ref.current!.offsetTop, behavior: 'instant' })
      spring.jump(0)
      setJumping(false)
      play()
    }, 240)
  }

  const city = picked === null ? null : CITIES[picked]
  // widescreen bars slide in for the story and away again when it is the visitor's turn
  const bars = useTransform(p, [0.015, 0.06, T.chooseAt - 0.07, T.chooseAt - 0.025], [0, 1, 1, 0])

  return (
    <section ref={ref} className={`journey${reduced ? ' journey--still' : ''}${choosing ? ' journey--choosing' : ''}`} style={reduced ? undefined : { height: SECTION_HEIGHT }} aria-label="How a city gets to your door">
      {/* the nav's "The box" link lands on the sample boxes */}
      <span id="box" className="journey__anchor" aria-hidden="true" />
      <div className="journey__stage">
        <StoryVideo share={share} picked={picked} lifted={lifted} stills={!live} />
        {/* at the boxes, the video gives way to the live 3D room, so the boxes can really be opened */}
        {load3d && !failed3d && (
          <div className={`journey__live${live ? ' is-on' : ''}`}>
            <LiveRoom
              progress={roomP}
              active={live}
              picked={picked}
              focus={focus3d}
              arrival={arrival}
              onReady={onReady3d}
              onFail={onFail3d}
              onPick={(i) => { if (p.get() >= T.chooseAt - 0.02) setPicked(i) }}
            />
          </div>
        )}

        {!reduced && (
          <>
            <Footage intro={intro} />
            <motion.div className="journey__bar journey__bar--top" style={{ scaleY: bars }} aria-hidden="true" />
            <motion.div className="journey__bar journey__bar--bottom" style={{ scaleY: bars }} aria-hidden="true" />
            <Beat p={p} from={-0.02} to={0.062} className="journey__beat--top journey__beat--opening">
              <div>
                <p className="journey__chapter">{SLOGAN}</p>
                <h1 className="journey__title"><Words text={PROMISE} after={900} /></h1>
              </div>
            </Beat>
            <Beat p={p} from={-0.02} to={0.045} className="journey__beat--low">
              <p className="journey__cue">Local goods and a cultural experience, from one city’s small businesses</p>
            </Beat>
            <Beat p={p} from={CAPTIONS.imagine[0]} to={CAPTIONS.imagine[1]} className="journey__beat--top">
              <h2 className="journey__title"><Words text="Imagine all of this in one box." /></h2>
            </Beat>
            <Beat p={p} from={CAPTIONS.marlowby[0]} to={CAPTIONS.marlowby[1]} className="journey__beat--left">
              <div className="journey__panel">
                <h2><Words text="That’s Marlowby." /></h2>
                <p>A subscription box that brings you a different U.S. city every month.</p>
              </div>
            </Beat>
            <Beat p={p} from={CAPTIONS.air[0]} to={CAPTIONS.air[1]} className="journey__beat--top"><Title chapter="One · In the air" text="A city, on its way." /></Beat>
            <Beat p={p} from={CAPTIONS.road[0]} to={CAPTIONS.road[1]} className="journey__beat--top"><Title chapter="Two · On the road" text="Across town." /></Beat>
            <Beat p={p} from={CAPTIONS.door[0]} to={CAPTIONS.door[1]} className="journey__beat--top"><Title chapter="Three · At your door" text="Special delivery." /></Beat>
          </>
        )}

        {choosing && (
          <div className={`journey__chooser${city ? ' journey__chooser--open' : ''}`}>
            {/* keyed by city, so the words arrive again each time a different box is opened */}
            {/* with Reduced Motion the opening caption never plays, so the slogan becomes the page's h1 here */}
            {reduced && city && <h1 className="sr-only">{PROMISE}</h1>}
            <header key={city ? city.label.name : 'all'} className="journey__heading">
              {city ? (
                <>
                  <p className="journey__chapter">A sample box from</p>
                  <h2 className="journey__title">{city.label.name}</h2>
                  <p className="journey__hint">{city.label.coords}</p>
                </>
              ) : reduced ? (
                <>
                  <p className="journey__chapter">{SLOGAN}</p>
                  <h1 className="journey__title">{PROMISE}</h1>
                  <p className="journey__hint">Peek inside a sample box: choose one and lift the lid.</p>
                </>
              ) : (
                <>
                  <p className="journey__chapter">Yours to open</p>
                  <h2 className="journey__title">Peek inside a sample box.</h2>
                  <p className="journey__hint">Choose a box and lift the lid.</p>
                </>
              )}
            </header>
            {city && (
              <div key={`in-${city.label.name}`} className="journey__contents" aria-live="polite">
                <ul>
                  {city.items.map((item, i) => (
                    <li key={item} style={{ '--n': i } as React.CSSProperties}>
                      {/* pointing, tapping or tabbing to an item lifts the real one out of the box */}
                      <button
                        type="button"
                        className="journey__item"
                        onClick={() => setLifted(i)}
                        onPointerEnter={() => setLifted(i)}
                        onPointerLeave={() => setLifted(null)}
                        onFocus={() => setLifted(i)}
                        onBlur={() => setLifted(null)}
                      >
                        {item}
                      </button>
                    </li>
                  ))}
                </ul>
                <p>Point at or tap a card to lift it out. Sample ideas for illustration; we choose each month’s city.</p>
              </div>
            )}
            <div className="journey__buttons">
              {CITIES.map((c, i) => (
                <button
                  key={c.label.name}
                  ref={(b) => { cityButtons.current[i] = b }}
                  type="button"
                  className="btn journey__city"
                  aria-pressed={picked === i}
                  onClick={() => setPicked(i)}
                >
                  {c.label.name}
                </button>
              ))}
              {city && <button type="button" className="btn btn--ghost" onClick={closeBox}>Close box</button>}
              <Link to="/subscribe" className="btn btn--primary">Subscribe</Link>
            </div>
          </div>
        )}

        {!reduced && (
          <>
            <Rail p={p} onJump={jump} />
            <div className="journey__transport">
              {!choosing && (
                <>
                  <button type="button" className="journey__play" data-play onClick={togglePlay}>
                    <i aria-hidden="true" className={playing ? 'is-pause' : ''} />
                    {playing ? 'Pause' : 'Play the story'}
                  </button>
                  <button type="button" className="journey__skip" onClick={() => jump(0.93)}>See a sample box</button>
                </>
              )}
            </div>
            <div className={`journey__jump${jumping ? ' is-on' : ''}`} aria-hidden="true" />
          </>
        )}
        <details className="journey__credits">
          <summary>3D credits</summary>
          <ul>
            {MODELS.map((m) => (
              <li key={m.source}>
                <a href={m.source} target="_blank" rel="noreferrer">“{m.title}”</a> by {m.author}, {m.change} ({m.license}).
              </li>
            ))}
          </ul>
          <p>
            Ground seen from the air: aerial photographs from the{' '}
            <a href="https://www.usgs.gov/programs/national-geospatial-program/national-map" target="_blank" rel="noreferrer">USGS National Map</a>{' '}
            (public domain), cropped and toned for evening. Road, pavement, grass, stucco, stone and roof surfaces: photographs from{' '}
            <a href="https://polyhaven.com/textures" target="_blank" rel="noreferrer">Poly Haven</a> and{' '}
            <a href="https://ambientcg.com/" target="_blank" rel="noreferrer">ambientCG</a> (CC0).
          </p>
          <p>
            Licence texts: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>,{' '}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.
          </p>
        </details>
      </div>
    </section>
  )
}
