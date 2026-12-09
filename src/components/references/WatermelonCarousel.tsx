// Adapted from Watermelon UI's MIT Carousel Slider: drag threshold, tilt and
// spring motion. A continuous repeated track replaces independent enter/exit cards.
import { useLayoutEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo, type AnimationPlaybackControls } from 'motion/react'
import type { PastBox } from '../../data/pastBoxes'
import { cityImage, citySrcSet } from '../../data/cityMedia'

export function WatermelonCarousel({ cities, index, onSelect }: { cities: PastBox[]; index: number; onSelect: (index: number) => void }) {
  const viewport = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const dragOffset = useMotionValue(0)
  const tilt = useTransform(dragOffset, [-250, 250], reduce ? [0, 0] : [-3, 3])
  const controls = useRef<AnimationPlaybackControls>()
  const cursor = useRef(cities.length + index)
  const [active, setActive] = useState(cursor.current)
  const [width, setWidth] = useState(0)
  const previousWidth = useRef(0)
  const dragged = useRef(false)
  const panel = width * (width <= 760 ? .88 : .78)
  const gap = width * .025
  const step = panel + gap
  const margin = (width - panel) / 2
  const count = cities.length

  useLayoutEffect(() => {
    const element = viewport.current
    if (!element) return
    setWidth(element.getBoundingClientRect().width)
    const observer = new ResizeObserver(entries => setWidth(entries[0].contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!width || !count) return
    controls.current?.stop()
    const current = ((cursor.current % count) + count) % count
    let delta = index - current
    if (delta > count / 2) delta -= count
    if (delta < -count / 2) delta += count
    cursor.current += delta
    setActive(cursor.current)
    const target = margin - cursor.current * step
    const normalize = () => {
      if (cursor.current >= count && cursor.current < count * 2) return
      cursor.current = count + index
      x.set(margin - cursor.current * step)
      setActive(cursor.current)
    }
    if (reduce || previousWidth.current !== width) {
      x.set(target)
      normalize()
    } else {
      controls.current = animate(x, target, { type: 'spring', stiffness: 150, damping: 27, mass: 1, onComplete: normalize })
    }
    previousWidth.current = width
    return () => controls.current?.stop()
  }, [index, width, count, margin, step, reduce, x])

  if (!count) return <p>New destinations are on the way.</p>
  const go = (target: number) => {
    const normalized = ((target % count) + count) % count
    if (normalized === index) {
      controls.current?.stop()
      controls.current = animate(x, margin - cursor.current * step, { duration: reduce ? 0 : .45, ease: [.22, 1, .36, 1] })
    } else onSelect(normalized)
  }
  const release = (_: unknown, info: PanInfo) => {
    animate(dragOffset, 0, { duration: reduce ? 0 : .3 })
    const threshold = Math.min(100, panel * .18)
    if (info.offset.x < -threshold || info.velocity.x < -450) go(index + 1)
    else if (info.offset.x > threshold || info.velocity.x > 450) go(index - 1)
    else go(index)
  }

  return <section className="city-carousel" aria-roledescription="carousel" aria-label="Explore six sample cities">
    <div className="city-carousel__stage" ref={viewport} tabIndex={0} role="group" aria-label="City gallery. Drag sideways or use the left and right arrow keys."
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return
        if (event.key === 'ArrowRight') { event.preventDefault(); go(index + 1) }
        if (event.key === 'ArrowLeft') { event.preventDefault(); go(index - 1) }
      }}>
      <motion.div className="city-carousel__track" style={{ x, gap }} drag="x" dragMomentum={false}
        dragConstraints={{ left: margin - (count * 3 - 1) * step, right: margin }} dragElastic={.08}
        onDragStart={() => { controls.current?.stop(); dragged.current = true }}
        onDrag={(_, info) => dragOffset.set(info.offset.x)} onDragEnd={release}
        onPointerDownCapture={() => { dragged.current = false }}
        onClickCapture={event => { if (dragged.current) { event.preventDefault(); event.stopPropagation() } }}>
        {Array.from({ length: count * 3 }, (_, position) => {
          const city = cities[position % count]
          const selected = position === active
          return <motion.article className="city-carousel__card" key={position} style={{ width: panel || '78vw' }}
            aria-hidden={!selected} animate={{ scale: selected || reduce ? 1 : .94, rotate: reduce || selected ? 0 : position < active ? -3 : 3 }}
            transition={{ duration: reduce ? 0 : .55, ease: [.22, 1, .36, 1] }}>
            <motion.div className="city-carousel__drag" style={{ rotate: selected ? tilt : 0 }}>
              <img className="city-carousel__photo" src={selected ? cityImage(city.photo.file) : `/media/cities/${city.photo.file}-960.webp`}
                srcSet={selected ? citySrcSet(city.photo.file) : undefined} sizes="80vw" width="1600" height="1067" alt={selected ? city.photo.alt : ''} draggable={false} loading={selected ? 'eager' : 'lazy'} />
              <div className="city-carousel__photo-shade" />
              <span className="city-carousel__coordinates">{city.coords}</span>
              {selected && <div className="city-carousel__postcard" aria-hidden="true"><span>Wish you<br />were here.</span><i>✳</i><small>MARLOWBY / {city.no}</small></div>}
              <h2 className={`city-carousel__title ${city.city.length > 10 ? 'city-carousel__title--long' : ''}`}>{city.city}</h2>
              {selected && <a className="city-carousel__explore" href="#city-inside">Explore<br />the box <span aria-hidden="true">↗</span></a>}
              {selected && <p className="city-carousel__credit"><a href={city.photo.source}>{city.photo.author}</a> · <a href={city.photo.license.url}>{city.photo.license.name}</a></p>}
            </motion.div>
          </motion.article>
        })}
      </motion.div>
    </div>
    <div className="city-carousel__controls">
      <p><span className="city-carousel__count">0{index + 1} / 0{count}</span><span>Drag to change your scenery</span></p>
      <div className="city-carousel__arrows"><button type="button" aria-label="Previous city" onClick={() => go(index - 1)}>←</button><button type="button" aria-label="Next city" onClick={() => go(index + 1)}>→</button></div>
    </div>
    <div className="city-carousel__destinations" aria-label="Choose a city">
      {cities.map((city, i) => <button type="button" key={city.city} aria-pressed={i === index} onClick={() => go(i)}><span>0{i + 1}</span>{city.city}</button>)}
    </div>
    <p className="visually-hidden" role="status">{cities[index].city}, city {index + 1} of {count}.</p>
  </section>
}
