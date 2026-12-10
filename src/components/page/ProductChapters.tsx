import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import Magnet from '../references/Magnet'
import { cityImage, citySrcSet } from '../../data/cityMedia'
import type { CityProduct } from '../../data/cityProducts'
import type { PastBox } from '../../data/pastBoxes'
import './ProductChapters.css'

/**
 * The second section. The first section already opened the box and revealed the city, so this one never
 * shows the carton again: it follows the box through its first week, one product per day, scrubbed by scroll.
 * If /media/showcase/marlowby-week.mp4 exists, it plays as a scroll-scrubbed backdrop.
 */
const VIDEO_SRC = '/media/showcase/marlowby-week.mp4'
const DAYS = [1, 3, 5, 7]
const MOMENTS = ['Open it first', 'Share it at the table', 'Keep it close', 'Take it outside']
const INTRO = 0.1

export function ProductChapters({ city, items, Heading }: { city: PastBox; items: CityProduct[]; Heading: 'h1' | 'h2' }) {
  const section = useRef<HTMLElement>(null)
  const { scrollYProgress: raw } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const p = useSpring(raw, { stiffness: 150, damping: 28, mass: 0.3 })
  const slot = (1 - INTRO) / items.length
  const [active, setActive] = useState(0)
  const [video, setVideo] = useState<HTMLVideoElement | null>(null)
  const [hasVideo, setHasVideo] = useState(false)
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width: 820px)').matches)
  useEffect(() => {
    const m = window.matchMedia('(max-width: 820px)')
    const on = () => setPhone(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])

  useEffect(() => {
    let live = true
    fetch(VIDEO_SRC, { method: 'HEAD' }).then((r) => live && setHasVideo(r.ok && (r.headers.get('content-type') ?? '').includes('video'))).catch(() => {})
    return () => { live = false }
  }, [])

  useMotionValueEvent(p, 'change', (v) => {
    const i = Math.min(items.length - 1, Math.max(0, Math.floor((v - INTRO) / slot)))
    setActive((a) => (a === i ? a : i))
    if (video && video.duration) video.currentTime = Math.min(video.duration - 0.05, v * video.duration)
  })

  const goTo = (i: number) => {
    const el = section.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    const span = el.offsetHeight - window.innerHeight
    window.scrollTo({ top: top + span * (INTRO + slot * (i + 0.45)), behavior: 'smooth' })
  }

  // Title docks to the corner once the week starts.
  const titleScale = useTransform(p, [0, INTRO], [1, phone ? 0.9 : 0.46])
  const titleY = useTransform(p, [0, INTRO], ['0vh', phone ? '-6vh' : '-25vh'])
  const titleX = useTransform(p, [0, INTRO], ['0vw', phone ? '0vw' : '-24vw'])
  const titleOpacity = useTransform(p, [0, INTRO * 0.5, INTRO], [1, 1, phone ? 0 : 1])
  const leadOpacity = useTransform(p, [0, INTRO * 0.6], [1, 0])
  const photoScale = useTransform(p, [0, 1], [1.15, 1])
  const photoX = useTransform(p, [0, 1], ['3%', '-3%'])
  const fill = useTransform(p, [INTRO, 1], [0, 1])
  const chromeOpacity = useTransform(p, [INTRO * 0.5, INTRO], [0, 1])

  return (
    <section ref={section} className="chapters" aria-labelledby="experience-title" style={{ height: `${items.length * 110 + 80}vh` }}>
      <div className="chapters__stage">
        <motion.div className="chapters__photo" style={{ scale: photoScale, x: photoX }} aria-hidden="true">
          <img src={cityImage(city.photo.file)} srcSet={citySrcSet(city.photo.file)} sizes="100vw" alt="" />
        </motion.div>
        {hasVideo && <video ref={setVideo} className="chapters__video" src={VIDEO_SRC} muted playsInline preload="auto" aria-hidden="true" />}
        <div className="chapters__veil" aria-hidden="true" />

        <motion.header className="chapters__title" style={{ scale: titleScale, y: titleY, x: titleX, opacity: titleOpacity }}>
          <Heading className="experience-title" id="experience-title">Meet your next <br /><em>obsession.</em></Heading>
          <motion.p className="chapters__lead" style={{ opacity: leadOpacity }}>
            Seven days, four small finds from {city.city}.
          </motion.p>
        </motion.header>

        {items.map((it, i) => (
          <Chapter key={it.id} it={it} i={i} n={items.length} p={p} start={INTRO + i * slot} slot={slot} active={active === i} city={city.city} Title={Heading === 'h1' ? 'h2' : 'h3'} />
        ))}

        <motion.nav className="chapters__week" style={{ opacity: chromeOpacity }} aria-label="Jump to a day">
          <ol>
            {items.map((it, i) => (
              <li key={it.id}>
                <button type="button" className={i === active ? 'is-on' : i < active ? 'is-done' : undefined} aria-current={i === active ? 'step' : undefined} onClick={() => goTo(i)}>
                  <b>Day {DAYS[i] ?? i + 1}</b><span>{it.label}</span>
                </button>
              </li>
            ))}
          </ol>
          <span className="chapters__week-track" aria-hidden="true"><motion.i style={{ scaleY: fill }} /></span>
        </motion.nav>

        <motion.div className="chapters__cta" style={{ opacity: chromeOpacity }}>
          <Magnet maxOffset={9} tilt={3}><Link className="editorial-button editorial-button--paper" to="/plans">Find your first box ↗</Link></Magnet>
        </motion.div>
      </div>
    </section>
  )
}

function Chapter({ it, i, n, p, start, slot, active, city, Title }: { it: CityProduct; i: number; n: number; p: MotionValue<number>; start: number; slot: number; active: boolean; city: string; Title: 'h2' | 'h3' }) {
  const last = i === n - 1
  const s = start, e = last ? 3 : start + slot
  const inEnd = s + slot * 0.28, outStart = last ? 2 : s + slot * 0.78
  const first = i === 0

  // Product: swings in from the right edge, idles with a slow turn, then lifts off the top.
  const x = useTransform(p, [s - slot * 0.1, inEnd, outStart, e], ['38vw', '0vw', '-2vw', '-6vw'])
  const y = useTransform(p, [s - slot * 0.1, inEnd, outStart, e + slot * 0.1], ['20vh', '0vh', '-3vh', '-85vh'])
  const rot = useTransform(p, [s - slot * 0.1, inEnd, outStart, e], [it.rotation * 3, it.rotation * 0.4, -it.rotation * 0.4, -28])
  const scale = useTransform(p, [s - slot * 0.1, inEnd, outStart], [0.55, 1, 1.06])
  const opacity = useTransform(p, first ? [0, INTRO * 0.6, outStart, e] : [s - slot * 0.12, s, outStart, e], first ? [0, 1, 1, 0] : [0, 1, 1, 0])

  // Giant name behind the product, sliding the opposite way.
  const wordX = useTransform(p, [s - slot * 0.2, e + slot * 0.2], ['30%', '-45%'])
  const wordOpacity = useTransform(p, [s - slot * 0.05, s + slot * 0.2, outStart, e], [0, 0.11, 0.11, 0])

  // Copy and callouts.
  const copyOpacity = useTransform(p, [s + slot * 0.12, inEnd, outStart, e - slot * 0.05], [0, 1, 1, 0])
  const copyY = useTransform(p, [s + slot * 0.12, inEnd, outStart, e - slot * 0.05], [50, 0, 0, -40])
  const line = useTransform(p, [inEnd - slot * 0.05, inEnd + slot * 0.18], [0, 1])
  const tagOpacity = useTransform(p, [inEnd + slot * 0.08, inEnd + slot * 0.22, outStart, e - slot * 0.05], [0, 1, 1, 0])
  const dayNum = useTransform(p, [s, inEnd], [i === 0 ? 0 : DAYS[i - 1] ?? i, DAYS[i] ?? i + 1])
  const [day, setDay] = useState(0)
  useMotionValueEvent(dayNum, 'change', (v) => setDay(Math.round(v)))

  const [lead] = it.detail.split(/(?<=\.)\s/)
  const tags = [`From ${city}`, MOMENTS[i] ?? 'One for later']

  return (
    <div className={`chapter${active ? ' is-active' : ''}`} aria-hidden={!active}>
      <motion.span className="chapter__word" style={{ x: wordX, opacity: wordOpacity }} aria-hidden="true">{it.label}</motion.span>

      <motion.figure className="chapter__product" style={{ x, y, rotate: rot, scale, opacity }}>
        <img src={it.image} alt={active ? it.label : ''} width="627" height="627" />
        <svg className="chapter__lines" viewBox="0 0 400 400" aria-hidden="true">
          <motion.path d="M285 80 C 292 55, 296 30, 298 2" style={{ pathLength: line }} />
          <motion.path d="M250 330 C 254 355, 257 372, 258 392" style={{ pathLength: line }} />
        </svg>
        {tags.map((t, k) => (
          <motion.span key={t} className={`chapter__tag chapter__tag--${k}`} style={{ opacity: tagOpacity }}>{t}</motion.span>
        ))}
      </motion.figure>

      <motion.article className="chapter__copy" style={{ opacity: copyOpacity, y: copyY }}>
        <p className="chapter__day"><span>Day</span><b>{day}</b></p>
        <Title className="chapter__name"><em>{it.name}.</em></Title>
        <p className="chapter__lede">{lead}</p>
      </motion.article>
    </div>
  )
}
