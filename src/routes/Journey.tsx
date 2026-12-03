import { Fragment, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { Link } from 'react-router-dom'
import { useProgress } from '@react-three/drei'
import { CITIES, T } from '../components/journey/data'
import { Rail, usePlayStory } from '../components/journey/StoryControls'
import { Footage } from '../components/journey/Footage'
import '../components/journey/Journey.css'

const JourneyCanvas = lazy(() => import('../components/journey/JourneyScene'))

/** The official slogan, shown as the homepage h1. */
const SLOGAN = 'Explore Your City, One Box at a Time'

/** Share of the scroll given to the real footage before the 3D journey starts. */
const INTRO = 0.1
/** Scroll position (0 to 1 down the section) for a point in the 3D story. */
const toScroll = (story: number) => INTRO + (1 - INTRO) * story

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

/** The homepage scroll story: real footage, the 3D journey, then the sample boxes. */
export default function Journey() {
  const ref = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const { progress: loaded } = useProgress()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  // glides after the scroll, and settles all the way so it never snaps the last little bit
  const spring = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.5, restDelta: 0.00005, restSpeed: 0.0005 })
  const still = useMotionValue(0.93)
  // the real footage plays out over the first stretch; the 3D story gets the rest, on its own timings
  const intro = useTransform(spring, (s) => s / INTRO)
  const story = useTransform(spring, (s) => Math.min(Math.max((s - INTRO) / (1 - INTRO), 0), 1))
  const p = reduced ? still : story
  // the 3D eases the scroll itself, frame by frame, so it gets the raw position
  const raw = useTransform(scrollYProgress, (s) => Math.min(Math.max((s - INTRO) / (1 - INTRO), 0), 1))
  const scene = reduced ? still : raw
  // the loading screen waits behind the footage, and only shows if the 3D isn't ready once the footage ends
  const [inFootage, setInFootage] = useState(!reduced)
  useMotionValueEvent(intro, 'change', (x) => setInFootage(!reduced && x < 0.95))
  const [choosing, setChoosing] = useState(!!reduced)
  const [picked, setPicked] = useState<number | null>(null)
  const pickedNow = useRef<number | null>(null)
  pickedNow.current = picked
  /** The city buttons, so closing a box can hand focus back to the one that opened it. */
  const cityButtons = useRef<(HTMLButtonElement | null)[]>([])
  const [ready, setReady] = useState(false)
  const [jumping, setJumping] = useState(false)
  const jumpTimer = useRef(0)
  /** Which item card is being pointed at, so the real item in the box can answer. */
  const focus = useRef<number | null>(null)
  const { playing, play, stop } = usePlayStory(ref, p, { share: INTRO, seconds: 2.6 })
  const onReady = useCallback(() => setReady(true), [])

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
  useEffect(() => { focus.current = null }, [picked])

  const togglePlay = () => {
    if (playing) return stop()
    if (p.get() < 0.9) return play(false)
    // from the end, cut back to the opening and run it again
    setJumping(true)
    jumpTimer.current = window.setTimeout(() => {
      window.scrollTo({ top: ref.current!.offsetTop, behavior: 'instant' })
      spring.jump(0)
      setJumping(false)
      play(true)
    }, 240)
  }

  const city = picked === null ? null : CITIES[picked]
  // widescreen bars slide in for the story and away again when it is the visitor's turn
  const bars = useTransform(p, [0.015, 0.06, T.chooseAt - 0.07, T.chooseAt - 0.025], [0, 1, 1, 0])

  return (
    <section ref={ref} className={`journey${reduced ? ' journey--still' : ''}${choosing ? ' journey--choosing' : ''}`} aria-label="How a city gets to your door">
      {/* the nav's "The box" link lands on the sample boxes */}
      <span id="box" className="journey__anchor" aria-hidden="true" />
      <div className="journey__stage">
        <div className={`journey__loading${ready || inFootage ? ' is-done' : ''}`} role="status" aria-hidden={ready || inFootage}>
          <p>Building the city… {Math.round(loaded)}%</p>
          <i style={{ '--load': loaded / 100 } as React.CSSProperties} />
        </div>
        <Suspense fallback={null}>
          <JourneyCanvas progress={scene} picked={picked} focus={focus} onReady={onReady} onPick={(i) => { if (p.get() >= T.chooseAt - 0.02) setPicked(i) }} />
        </Suspense>

        {!reduced && (
          <>
            <Footage intro={intro} />
            <motion.div className="journey__bar journey__bar--top" style={{ scaleY: bars }} aria-hidden="true" />
            <motion.div className="journey__bar journey__bar--bottom" style={{ scaleY: bars }} aria-hidden="true" />
            <Beat p={p} from={-0.02} to={0.062} ready={ready || inFootage} className="journey__beat--top journey__beat--opening">
              <div>
                <p className="journey__chapter">Marlowby</p>
                <h1 className="journey__title"><Words text={SLOGAN} after={900} /></h1>
              </div>
            </Beat>
            <Beat p={p} from={-0.02} to={0.045} ready={ready || inFootage} className="journey__beat--low">
              <p className="journey__cue">Scroll, or press Play</p>
            </Beat>
            <Beat p={p} from={0.098} to={0.19} className="journey__beat--top">
              <h2 className="journey__title"><Words text="Imagine all of this in one box." /></h2>
            </Beat>
            <Beat p={p} from={0.196} to={0.29} className="journey__beat--left">
              <div className="journey__panel">
                <h2><Words text="That’s Marlowby." /></h2>
                <p>A subscription box that brings you a different U.S. city every month.</p>
                <ol>
                  <li>We pick the month’s city.</li>
                  <li>We fill a box from its local businesses.</li>
                  <li>It arrives at your door.</li>
                </ol>
              </div>
            </Beat>
            <Beat p={p} from={T.explainEnd + 0.03} to={T.drop + 0.052} className="journey__beat--top"><Title chapter="One · In the air" text="A city, on its way." /></Beat>
            <Beat p={p} from={T.planeEnd + 0.036} to={T.driveEnd - 0.012} className="journey__beat--top"><Title chapter="Two · On the road" text="Across town." /></Beat>
            <Beat p={p} from={T.driveEnd + 0.008} to={T.landAt + 0.026} className="journey__beat--top"><Title chapter="Three · At your door" text="Special delivery." /></Beat>
          </>
        )}

        {choosing && (
          <div className={`journey__chooser${city ? ' journey__chooser--open' : ''}`}>
            {/* keyed by city, so the words arrive again each time a different box is opened */}
            {/* with Reduced Motion the opening caption never plays, so the slogan becomes the page's h1 here */}
            {reduced && city && <h1 className="sr-only">{SLOGAN}</h1>}
            <header key={city ? city.label.name : 'all'} className="journey__heading">
              {city ? (
                <>
                  <p className="journey__chapter">A sample box from</p>
                  <h2 className="journey__title">{city.label.name}</h2>
                  <p className="journey__hint">{city.label.coords}</p>
                </>
              ) : reduced ? (
                <>
                  <p className="journey__chapter">Marlowby</p>
                  <h1 className="journey__title">{SLOGAN}</h1>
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
                        onClick={() => { focus.current = i }}
                        onPointerEnter={() => { focus.current = i }}
                        onPointerLeave={() => { focus.current = null }}
                        onFocus={() => { focus.current = i }}
                        onBlur={() => { focus.current = null }}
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
                  <button type="button" className="journey__skip" onClick={() => jump(0.93)}>Skip to boxes</button>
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
            Licence texts: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>,{' '}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.
          </p>
        </details>
      </div>
    </section>
  )
}
