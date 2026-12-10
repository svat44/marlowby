import { useMemo } from 'react'
import { geoAlbersUsa, geoPath } from 'd3-geo'
import { feature, mesh } from 'topojson-client'
import type { Topology } from 'topojson-specification'
import atlas from 'us-atlas/states-albers-10m.json'
import { parseCoords } from '../../../data/geo'
import { CITIES, type CityInfo } from '../data'

/** Simple US map (us-atlas, pre-projected) with a dot per city. Unreceived cities are hollow. */
export default function UsMap({ selected, onSelect }: { selected?: string; onSelect?: (c: CityInfo) => void }) {
  const { land, borders, dots } = useMemo(() => {
    const topo = atlas as unknown as Topology
    const path = geoPath()
    const states = feature(topo, topo.objects.states as never) as unknown as GeoJSON.FeatureCollection
    const proj = geoAlbersUsa().scale(1300).translate([487.5, 305])
    return {
      land: states.features.map((f) => path(f) ?? '').join(' '),
      borders: path(mesh(topo, topo.objects.states as never, (a, b) => a !== b)) ?? '',
      dots: CITIES.map((c) => {
        const { lat, lon } = parseCoords(c.coords)
        const p = proj([lon, lat])
        return { c, x: p?.[0] ?? 0, y: p?.[1] ?? 0 }
      }),
    }
  }, [])
  return (
    <svg className="usmap" viewBox="0 0 975 610" role="group" aria-label="Map of the twelve Marlowby cities">
      <path d={land} className="usmap__land" />
      <path d={borders} className="usmap__borders" />
      {dots.map(({ c, x, y }) => {
        const got = !!c.received
        const label = got ? `${c.city}, received ${c.received}` : 'Mystery city (locked)'
        return (
          <g key={c.id} className={`usmap__dot${got ? ' is-got' : ''}${selected === c.id ? ' is-selected' : ''}`} transform={`translate(${x} ${y})`} style={{ ['--city' as string]: c.accent }}
            role={onSelect ? 'button' : 'img'} tabIndex={onSelect ? 0 : undefined} aria-label={onSelect ? c.city + (got ? ', received' : ', still a mystery') : label}
            onClick={onSelect ? () => onSelect(c) : undefined}
            onKeyDown={onSelect ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(c) } } : undefined}>
            <circle r="26" className="usmap__hit" />
            {got && <circle r="20" className="usmap__pulse" />}
            <circle r="11" className="usmap__core" />
            {!onSelect && <title>{label}</title>}
          </g>
        )
      })}
    </svg>
  )
}
