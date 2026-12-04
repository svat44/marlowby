import { useMemo } from 'react'
import { motion, useTransform, type MotionValue } from 'motion/react'
import { LOWER_48, albers } from '../../data/usOutline'

export type MapStop = { name: string; lat: number; lon: number; label: 'n' | 's' | 'e' | 'w' }

type Props = {
  stops: MapStop[]
  /** Where the box is on its trip: 0 at the first stop, 1 at the second, and so on, in between while travelling. */
  travel: MotionValue<number>
  /** The stop the page is showing. */
  current: number
}

const PAD = 0.035

/**
 * The lower 48 with the box's route drawn across it. Each leg is a gentle arc; the part already travelled is solid,
 * the rest dashed, and the coral dot (the city mark) rides the arc as the page scrolls. Decorative: the city names
 * and the order are in the page text too.
 */
export function RouteMap({ stops, travel, current }: Props) {
  const { outline, points, legs, box } = useMemo(() => {
    const land = LOWER_48.map(([lon, lat]) => albers(lon, lat))
    const xs = land.map((p) => p[0])
    const ys = land.map((p) => p[1])
    const minX = Math.min(...xs)
    const minY = Math.min(...ys)
    const w = Math.max(...xs) - minX
    const h = Math.max(...ys) - minY
    // 1000 units wide, whatever the projection's own scale
    const k = 1000 / w
    const at = ([x, y]: [number, number]): [number, number] => [(x - minX) * k, (y - minY) * k]
    const pts = stops.map((s) => at(albers(s.lon, s.lat)))
    const arcs = pts.slice(0, -1).map((a, i) => {
      const b = pts[i + 1]
      const dx = b[0] - a[0]
      const dy = b[1] - a[1]
      const len = Math.hypot(dx, dy)
      // bow the arc to the left of travel, a fifth of its length, like a flight path
      const c: [number, number] = [(a[0] + b[0]) / 2 + (dy / len) * len * 0.2, (a[1] + b[1]) / 2 - (dx / len) * len * 0.2]
      return { a, b, c, d: `M${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}` }
    })
    const pad = 1000 * PAD
    return {
      outline: 'M' + land.map((p) => at(p).map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z',
      points: pts,
      legs: arcs,
      box: `${-pad} ${-pad} ${1000 + pad * 2} ${(h * k + pad * 2).toFixed(0)}`,
    }
  }, [stops])

  // the dot: a point on the current leg's arc
  const dot = useTransform(travel, (v) => {
    const i = Math.min(Math.max(Math.floor(v), 0), legs.length - 1)
    const t = Math.min(Math.max(v - i, 0), 1)
    const { a, b, c } = legs[i]
    const u = 1 - t
    return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]
  })
  const cx = useTransform(dot, (p) => p[0])
  const cy = useTransform(dot, (p) => p[1])

  return (
    <svg className="route-map" viewBox={box} role="img" aria-label={`Map of the box's route: ${stops.map((s) => s.name).join(', then ')}`}>
      <path className="route-map__land" d={outline} />
      {legs.map((leg, i) => (
        <g key={i}>
          <path className="route-map__leg" d={leg.d} />
          <Leg d={leg.d} travel={travel} i={i} />
        </g>
      ))}
      {points.map(([x, y], i) => (
        <g key={stops[i].name} className={`route-map__stop${i === current ? ' is-current' : ''}${i < current ? ' is-past' : ''}`}>
          <circle cx={x} cy={y} r={7} />
          <text {...labelAt(x, y, stops[i].label)}>{stops[i].name}</text>
        </g>
      ))}
      <motion.circle className="route-map__ring" cx={cx} cy={cy} r={20} />
      <motion.circle className="route-map__dot" cx={cx} cy={cy} r={10} />
    </svg>
  )
}

function Leg({ d, travel, i }: { d: string; travel: MotionValue<number>; i: number }) {
  const drawn = useTransform(travel, (v) => Math.min(Math.max(v - i, 0), 1))
  return <motion.path className="route-map__trail" d={d} style={{ pathLength: drawn }} />
}

function labelAt(x: number, y: number, side: MapStop['label']) {
  const gap = 18
  if (side === 'n') return { x, y: y - gap - 4, textAnchor: 'middle' as const }
  if (side === 's') return { x, y: y + gap + 22, textAnchor: 'middle' as const }
  if (side === 'e') return { x: x + gap, y: y + 9, textAnchor: 'start' as const }
  return { x: x - gap, y: y + 9, textAnchor: 'end' as const }
}
