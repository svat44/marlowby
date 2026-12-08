import { useEffect, useMemo, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { CityPhoto as Photo } from '../../data/pastBoxes'
import { EASE_OUT } from './motion'

const SHIFT = 6 // the most the photo moves with the pointer, in px

type Props = {
  photo: Photo
  /** CSS sizes for the browser's pick among the 480, 960 and 1600px files */
  sizes?: string
  className?: string
  loading?: 'lazy' | 'eager'
}

/**
 * A city's street photo with its credit underneath. A new photo cross-fades over the last one, and with a fine
 * pointer and motion allowed the picture shifts up to 6px with the pointer. The credit is always shown, as the
 * photos' licenses ask.
 */
export function CityPhoto({ photo, sizes = '(max-width: 860px) 100vw, 90vw', className, loading = 'eager' }: Props) {
  const reduce = useReducedMotion()
  const frame = useRef<HTMLDivElement>(null)
  const fine = useMemo(() => window.matchMedia('(hover: hover) and (pointer: fine)').matches, [])
  const src = (w: number) => `/media/cities/${photo.file}-${w}.webp`

  useEffect(() => {
    const el = frame.current
    if (!el || !fine || reduce) return
    let raf = 0
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const x = ((e.clientX - r.left) / r.width - 0.5) * 2
      const y = ((e.clientY - r.top) / r.height - 0.5) * 2
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--shift-x', `${(-x * SHIFT).toFixed(1)}px`)
        el.style.setProperty('--shift-y', `${(-y * SHIFT).toFixed(1)}px`)
      })
    }
    const leave = () => {
      cancelAnimationFrame(raf)
      el.style.removeProperty('--shift-x')
      el.style.removeProperty('--shift-y')
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      leave()
    }
  }, [fine, reduce])

  return (
    <figure className={`city-photo${className ? ` ${className}` : ''}`}>
      <div className="city-photo__frame" ref={frame}>
        <AnimatePresence initial={false}>
          <motion.img
            key={photo.file}
            className="city-photo__img"
            src={src(960)}
            srcSet={`${src(480)} 480w, ${src(960)} 960w, ${src(1600)} 1600w`}
            sizes={sizes}
            alt={photo.alt}
            width={1600}
            height={1067}
            loading={loading}
            decoding="async"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.6, ease: EASE_OUT }}
          />
        </AnimatePresence>
      </div>
      <figcaption className="city-photo__credit">
        Photo:{' '}
        <a href={photo.source} target="_blank" rel="noreferrer">
          {photo.author}
        </a>
        ,{' '}
        <a href={photo.license.url} target="_blank" rel="noreferrer">
          {photo.license.name}
        </a>
        , via Wikimedia Commons. Resized.
      </figcaption>
    </figure>
  )
}
