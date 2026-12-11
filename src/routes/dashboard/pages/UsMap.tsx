import { useMemo } from 'react'
import { geoAlbersUsa, geoPath } from 'd3-geo'
import { feature, mesh } from 'topojson-client'
import type { Topology } from 'topojson-specification'
import atlas from 'us-atlas/states-albers-10m.json'
import { parseCoords } from '../../../data/geo'
import type { CityState } from '../collection'

/** us-atlas states (already projected to 975×610) with a marker per sample city: filled when open, hollow when sealed. */
export const PROJ = geoAlbersUsa().scale(1300).translate([487.5, 305])

export function useUsShapes() {
  return useMemo(() => {
    const topo = atlas as unknown as Topology
    const path = geoPath()
    const states = feature(topo, topo.objects.states as never) as unknown as GeoJSON.FeatureCollection
    return {
      land: states.features.map((f) => path(f) ?? '').join(' '),
      borders: path(mesh(topo, topo.objects.states as never, (a, b) => a !== b)) ?? '',
    }
  }, [])
}

export default function UsMap({ cities, selected, onSelect }: { cities: CityState[]; selected?: string; onSelect: (slug: string) => void }) {
  const { land, borders } = useUsShapes()
  const dots = useMemo(
    () => cities.map((c) => {
      const { lat, lon } = parseCoords(c.guide.box.coords)
      const p = PROJ([lon, lat]) ?? [0, 0]
      return { c, x: p[0], y: p[1] }
    }),
    [cities],
  )
  return (
    <svg className="usmap" viewBox="0 0 975 610" role="group" aria-label="Map of the six sample cities">
      <path d={land} className="usmap__land" />
      <path d={borders} className="usmap__borders" />
      {dots.map(({ c, x, y }) => {
        const g = c.guide
        const right = x > 760
        return (
          <g
            key={g.slug}
            className={`usmap__dot${c.owned ? ' is-open' : ''}${selected === g.slug ? ' is-selected' : ''}`}
            transform={`translate(${x} ${y})`}
            role="button"
            tabIndex={0}
            aria-pressed={selected === g.slug}
            aria-label={`${g.name}, ${c.owned ? 'open' : 'sealed'}`}
            onClick={() => onSelect(g.slug)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(g.slug) } }}
          >
            <circle r="26" className="usmap__hit" />
            <circle r="11" className="usmap__core" />
            <text x={right ? -18 : 18} y="5" textAnchor={right ? 'end' : 'start'} className="usmap__label">{g.name}</text>
          </g>
        )
      })}
    </svg>
  )
}
