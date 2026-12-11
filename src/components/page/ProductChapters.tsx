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
 * shows the carton again: it presents one product at a time, scrubbed by scroll.
 * If /media/showcase/marlowby-week.mp4 exists, it plays as a scroll-scrubbed backdrop.
 */
const VIDEO_SRC = '/media/showcase/marlowby-week.mp4'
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
        </motion.header>

        {items.map((it, i) => (
          <Chapter key={it.id} it={it} i={i} n={items.length} p={p} start={INTRO + i * slot} slot={slot} active={active === i} Title={Heading === 'h1' ? 'h2' : 'h3'} />
        ))}

        <motion.nav className="chapters__week" style={{ opacity: chromeOpacity }} aria-label="Explore products">
          <ol>
            {items.map((it, i) => (
              <li key={it.id}>
                <button type="button" className={i === active ? 'is-on' : i < active ? 'is-done' : undefined} aria-current={i === active ? 'step' : undefined} onClick={() => goTo(i)}>
                  <span>{it.label}</span>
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

function Chapter({ it, i, n, p, start, slot, active, Title }: { it: CityProduct; i: number; n: number; p: MotionValue<number>; start: number; slot: number; active: boolean; Title: 'h2' | 'h3' }) {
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

  const [lead, ...story] = it.detail.split(/(?<=\.)\s/)

  return (
    <div className={`chapter${active ? ' is-active' : ''}`} aria-hidden={!active}>
      <motion.span className="chapter__word" style={{ x: wordX, opacity: wordOpacity }} aria-hidden="true">{it.label}</motion.span>

      <motion.figure className="chapter__product" style={{ x, y, rotate: rot, scale, opacity }}>
        <img src={it.image} alt={active ? it.label : ''} width="627" height="627" />
      </motion.figure>

      <motion.article className="chapter__copy" style={{ opacity: copyOpacity, y: copyY }}>
        <Title className="chapter__name"><em>{it.name}.</em></Title>
        <p className="chapter__lede">{lead}</p>
        <p className="chapter__detail">{story.join(' ')}</p>
        <p className="chapter__benefit">{it.benefit}</p>
      </motion.article>
    </div>
  )
}
