import { useEffect, type CSSProperties } from 'react'
import { motion, useMotionTemplate, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react'
import KraftBox from '../KraftBox'
import '../BoxScene.css'

/** Where up to five goods stand inside the box, as fractions of its width and depth, and how tall they are. */
const SLOTS = [
  { x: 0.06, z: -0.28, w: 0.24, h: 0.62 },
  { x: 0.33, z: -0.3, w: 0.22, h: 0.78 },
  { x: 0.58, z: -0.18, w: 0.15, h: 0.62 },
  { x: 0.74, z: -0.3, w: 0.2, h: 0.86 },
  { x: 0.16, z: 0.02, w: 0.34, h: 0.46 },
]
const TONES = ['cream', 'teal', 'kraft', 'coral', 'map']

const SPRING = { stiffness: 150, damping: 20, mass: 0.7 }

function Good({ label, i, lift }: { label: string; i: number; lift: MotionValue<number> }) {
  const s = SLOTS[i]
  // each good rises a beat after the one before it
  const own = useTransform(lift, [i * 0.12, 0.52 + i * 0.12], [0, 1], { clamp: true })
  const transform = useMotionTemplate`translateX(calc(var(--w) * ${s.x})) translateZ(calc(var(--d) * ${s.z})) translateY(calc(var(--h) * ((1 - ${s.h}) - ((1 - ${s.h}) + 0.55 * ${s.h}) * ${own})))`
  return (
    <motion.div
      className={`box__good box__good--${TONES[i]}`}
      style={{ transform, width: `calc(var(--w) * ${s.w})`, height: `calc(var(--h) * ${s.h})` }}
    >
      <span>{label}</span>
    </motion.div>
  )
}

export type MiniBoxProps = {
  /** Box width, any CSS length. Height and depth follow from it. */
  size: string
  open?: boolean
  /** Printed label: box number, city line and the small line under it. */
  no: string
  city: string
  coords: string
  /** Written inside the lid, shown when open. */
  greeting?: string
  /** Up to five goods that rise out of the box when it is open. */
  goods?: string[]
  /** Tissue paper colour inside the box. */
  accent?: string
  /** Turn of the box in degrees, and how far it slides sideways (as a fraction of its width). */
  spin?: number
  slide?: number
  className?: string
}

/**
 * The Marlowby box from the homepage, small enough to sit beside content.
 * Every change (lid, turn, slide, goods) springs, so a new state reads as the same box moving.
 */
export function MiniBox({ size, open = false, no, city, coords, greeting, goods = [], accent, spin = -28, slide = 0, className = '' }: MiniBoxProps) {
  const reduce = useReducedMotion()
  const lid = useSpring(open ? 22 : -90, SPRING)
  const turn = useSpring(spin, SPRING)
  const shift = useSpring(slide, SPRING)
  const lift = useSpring(open && goods.length ? 1 : 0, { stiffness: 90, damping: 20 })

  useEffect(() => {
    const set = (v: MotionValue<number>, to: number) => (reduce ? v.jump(to) : v.set(to))
    set(lid, open ? 22 : -90)
    set(turn, spin)
    set(shift, slide)
    set(lift, open && goods.length ? 1 : 0)
  }, [open, spin, slide, goods.length, reduce, lid, turn, shift, lift])

  const boxTransform = useMotionTemplate`translateX(calc(var(--w) * ${shift})) rotateX(-20deg) rotateY(${turn}deg)`
  const lidTransform = useMotionTemplate`translateZ(calc(var(--d) / -2)) rotateX(${lid}deg)`

  const style = { '--w': size, ...(accent ? { '--city-accent': accent } : {}) } as CSSProperties
  return (
    <div className={`mini-box ${className}`} style={style} aria-hidden="true">
      <KraftBox no={no} city={city} coords={coords} greeting={greeting} boxTransform={boxTransform} lidTransform={lidTransform}>
        {goods.slice(0, 5).map((g, i) => (
          <Good key={g} label={g} i={i} lift={lift} />
        ))}
      </KraftBox>
      <div className="box__shadow" />
    </div>
  )
}
