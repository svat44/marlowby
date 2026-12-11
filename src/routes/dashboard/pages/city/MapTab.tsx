import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { geoMercator } from 'd3-geo'
import { IconCheck } from '../../../../components/Icons'
import type { CityState } from '../../collection'
import { useDash } from '../../ctx'
import { KIND_GLYPH, KIND_LABEL, WHEN_LABEL, itemPhrase, type When } from '../../guides'
import { award, toggleIn, update, useStore } from '../../store'
import { IconExternal, IconHeart, IconMinus, IconPlus, IconRefresh } from '../../ui'

const W = 720
const H = 540
const PAD = 64
const MAX_ZOOM = 4
const VISIT_XP = 15
const ORDER: When[] = ['morning', 'afternoon', 'evening']
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

type View = { x: number; y: number; k: number }
const fit = (v: View): View => ({ k: v.k, x: clamp(v.x, 0, W - W / v.k), y: clamp(v.y, 0, H - H / v.k) })

/** Roughly half the drawn width of an uppercase, letter-spaced water label at 13px. */
const halfLabel = (label: string) => (label.length * 13 * 0.8) / 2

export default function MapTab({ city }: { city: CityState }) {
  const g = city.guide
  const s = useStore()
  const { toast } = useDash()
  const [params, setParams] = useSearchParams()
  const selectedId = params.get('spot')
  const [when, setWhen] = useState<When | 'all'>('all')
  const [route, setRoute] = useState(false)
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 })
  const [hover, setHover] = useState<string | null>(null)
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<{ x: number; y: number; v: View; moved: boolean } | null>(null)

  const map = useMemo(() => {
    const pts: [number, number][] = [...g.spots.map((p) => [p.lon, p.lat] as [number, number]), ...g.water.map((w) => [w.lon, w.lat] as [number, number])]
    const proj = geoMercator().fitExtent([[PAD, PAD], [W - PAD, H - PAD]], { type: 'MultiPoint', coordinates: pts })
    const at = (lon: number, lat: number) => proj([lon, lat]) ?? [0, 0]
    const spots = g.spots.map((p) => { const [x, y] = at(p.lon, p.lat); return { ...p, x, y } })
    const water = g.water.map((w) => { const [x, y] = at(w.lon, w.lat); return { ...w, x, y } })
    const [lon0, lat0] = proj.invert?.([0, H]) ?? [0, 0]
    const [lon1, lat1] = proj.invert?.([W, 0]) ?? [0, 0]
    const span = Math.max(lon1 - lon0, lat1 - lat0)
    const step = span > 0.14 ? 0.02 : span > 0.07 ? 0.01 : 0.005
    const vlines: number[] = []
    const hlines: number[] = []
    for (let lon = Math.ceil(lon0 / step) * step; lon < lon1; lon += step) vlines.push(at(lon, lat0)[0])
    for (let lat = Math.ceil(lat0 / step) * step; lat < lat1; lat += step) hlines.push(at(lon0, lat)[1])
    const [mlon, mlat] = proj.invert?.([W / 2, H / 2]) ?? [0, 0]
    const perMile = at(mlon + 1 / (69.172 * Math.cos((mlat * Math.PI) / 180)), mlat)[0] - at(mlon, mlat)[0]
    const ordered = ORDER.flatMap((w) => spots.filter((p) => p.when === w))
    return { spots, water, vlines, hlines, perMile, ordered }
  }, [g])

  const visited = new Set(s.visited[g.slug] ?? [])
  const want = new Set(s.want[g.slug] ?? [])
  const sel = map.spots.find((p) => p.id === selectedId) ?? null
  const itemFor = (id: string) => { const i = g.pairs.indexOf(id); return i >= 0 ? g.products[i] : undefined }

  const select = (id: string | null) => {
    setParams((p) => {
      const n = new URLSearchParams(p)
      if (id) n.set('spot', id)
      else n.delete('spot')
      return n
    }, { replace: true, preventScrollReset: true })
  }

  // keep a chosen place in view when zoomed in
  useEffect(() => {
    if (!sel) return
    setView((v) => (v.k === 1 ? v : fit({ k: v.k, x: sel.x - W / v.k / 2, y: sel.y - H / v.k / 2 })))
  }, [sel?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  function zoom(factor: number, cx?: number, cy?: number) {
    setView((v) => {
      const k = clamp(v.k * factor, 1, MAX_ZOOM)
      const px = cx ?? v.x + W / v.k / 2
      const py = cy ?? v.y + H / v.k / 2
      const rx = (px - v.x) / (W / v.k)
      const ry = (py - v.y) / (H / v.k)
      return fit({ k, x: px - rx * (W / k), y: py - ry * (H / k) })
    })
  }

  function toSvg(e: { clientX: number; clientY: number }) {
    const r = svg.current!.getBoundingClientRect()
    return { x: view.x + ((e.clientX - r.left) / r.width) * (W / view.k), y: view.y + ((e.clientY - r.top) / r.height) * (H / view.k) }
  }

  function down(e: RPointerEvent<SVGSVGElement>) {
    if ((e.target as Element).closest('.pin')) return
    drag.current = { x: e.clientX, y: e.clientY, v: view, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e: RPointerEvent<SVGSVGElement>) {
    const d = drag.current
    if (!d) return
    const r = svg.current!.getBoundingClientRect()
    const dx = ((e.clientX - d.x) / r.width) * (W / d.v.k)
    const dy = ((e.clientY - d.y) / r.height) * (H / d.v.k)
    if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) d.moved = true
    if (d.v.k > 1) setView(fit({ k: d.v.k, x: d.v.x - dx, y: d.v.y - dy }))
  }
  function up() {
    const d = drag.current
    drag.current = null
    if (d && !d.moved) select(null)
  }

  function toggleVisited(id: string, name: string) {
    let on = false
    update((d) => { on = toggleIn(d.visited, g.slug, id) })
    if (on) {
      const got = award(VISIT_XP, `Visited ${name}`, `spot:${g.slug}:${id}`)
      toast(got ? `${name} added to your places. +${got} XP` : `${name} added to your places.`)
    }
  }
  const toggleWant = (id: string) => update((d) => { toggleIn(d.want, g.slug, id) })

  const dim = (w: When) => when !== 'all' && w !== when
  const routeD = map.ordered.filter((p) => !dim(p.when)).map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const inv = 1 / view.k
  // a scale bar between about 70 and 160 pixels long at the current zoom
  const miles = [0.1, 0.25, 0.5, 1, 2, 5].find((m) => m * map.perMile * view.k >= 70) ?? 5

  return (
    <div className="maptab">
      <div className="tabhead tabhead--row">
        <div>
          <h2 className="tabhead__title">Places in {g.name}</h2>
          <p className="tabhead__text">{visited.size} of {g.spots.length} visited · {want.size} on your list</p>
        </div>
        <div className="mapbar" role="group" aria-label="Show places by time of day">
          {(['all', ...ORDER] as const).map((w) => (
            <button key={w} type="button" className="pill" aria-pressed={when === w} onClick={() => setWhen(w)}>{w === 'all' ? 'All day' : WHEN_LABEL[w]}</button>
          ))}
          <button type="button" className="pill pill--route" aria-pressed={route} onClick={() => setRoute((r) => !r)}>Day route</button>
        </div>
      </div>

      <div className="maptab__grid">
        <div className="spotmap">
          <svg
            ref={svg}
            className={`spotmap__svg${view.k > 1 ? ' is-zoomed' : ''}`}
            viewBox={`${view.x} ${view.y} ${W / view.k} ${H / view.k}`}
            role="group"
            aria-label={`Map of ${g.spots.length} places in ${g.name}. Use the list beside it to browse them too.`}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => { drag.current = null }}
            onDoubleClick={(e) => { const p = toSvg(e); zoom(2, p.x, p.y) }}
          >
            <rect className="spotmap__paper" x={0} y={0} width={W} height={H} />
            <g className="spotmap__grid" aria-hidden="true">
              {map.vlines.map((x) => <line key={`v${x}`} x1={x} x2={x} y1={0} y2={H} />)}
              {map.hlines.map((y) => <line key={`h${y}`} y1={y} y2={y} x1={0} x2={W} />)}
            </g>
            <g aria-hidden="true">
              {map.water.map((w) => (
                <text key={w.label} className="spotmap__water" x={Math.min(W - 12 - halfLabel(w.label), Math.max(12 + halfLabel(w.label), w.x))} y={w.y} fontSize={13 * inv} textAnchor="middle">{w.label}</text>
              ))}
            </g>
            {route && <path className="spotmap__route" d={routeD} strokeWidth={2.5 * inv} strokeDasharray={`${6 * inv} ${6 * inv}`} aria-hidden="true" />}
            {map.spots.map((p) => {
              const on = visited.has(p.id)
              const isSel = sel?.id === p.id
              const order = map.ordered.filter((q) => !dim(q.when)).findIndex((q) => q.id === p.id)
              const label = `${p.name}, ${KIND_LABEL[p.kind].toLowerCase()}, ${WHEN_LABEL[p.when].toLowerCase()}${on ? ', visited' : ''}${want.has(p.id) ? ', on your list' : ''}`
              return (
                <g
                  key={p.id}
                  className={`pin pin--${p.kind}${on ? ' is-visited' : ''}${isSel ? ' is-selected' : ''}${dim(p.when) ? ' is-dim' : ''}${want.has(p.id) ? ' is-wanted' : ''}`}
                  transform={`translate(${p.x} ${p.y}) scale(${inv})`}
                  role="button"
                  tabIndex={0}
                  aria-label={label}
                  aria-pressed={isSel}
                  onClick={() => select(isSel ? null : p.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(isSel ? null : p.id) } }}
                  onPointerEnter={() => setHover(p.id)}
                  onPointerLeave={() => setHover((h) => (h === p.id ? null : h))}
                >
                  <circle className="pin__hit" r={22} />
                  <path className="pin__shape" d="M0 0c-6-8-13-13.5-13-22a13 13 0 0 1 26 0c0 8.5-7 14-13 22z" />
                  <text className="pin__glyph" y={-18} textAnchor="middle">{route && order >= 0 ? order + 1 : on ? '✓' : KIND_GLYPH[p.kind]}</text>
                  {(isSel || hover === p.id || view.k >= 2) && (
                    <text className="pin__label" x={16} y={-20}>{p.name}</text>
                  )}
                </g>
              )
            })}
            <g className="spotmap__compass" transform={`translate(${view.x + (W / view.k) - 36 * inv} ${view.y + 40 * inv}) scale(${inv})`} aria-hidden="true">
              <circle r={17} />
              <path d="M0-12 5 4 0 0-5 4z" />
              <text y={-20} textAnchor="middle">N</text>
            </g>
            <g className="spotmap__scale" transform={`translate(${view.x + 20 * inv} ${view.y + (H / view.k) - 24 * inv})`} aria-hidden="true">
              <line x1={0} x2={miles * map.perMile} y1={0} y2={0} strokeWidth={3 * inv} />
              <text x={0} y={-8 * inv} fontSize={12 * inv}>{miles} mi</text>
            </g>
          </svg>
          <div className="spotmap__zoom" role="group" aria-label="Zoom">
            <button type="button" className="iconbtn iconbtn--paper" aria-label="Zoom in" disabled={view.k >= MAX_ZOOM} onClick={() => zoom(1.6)}><IconPlus className="dicon" /></button>
            <button type="button" className="iconbtn iconbtn--paper" aria-label="Zoom out" disabled={view.k <= 1} onClick={() => zoom(1 / 1.6)}><IconMinus className="dicon" /></button>
            <button type="button" className="iconbtn iconbtn--paper" aria-label="Reset the map" disabled={view.k === 1} onClick={() => setView({ x: 0, y: 0, k: 1 })}><IconRefresh className="dicon" /></button>
          </div>
          <p className="spotmap__hint">Drag to move when zoomed. Double-click to zoom in.</p>
        </div>

        <aside className="spotpanel" aria-label="Place details" aria-live="polite">
          {sel ? (
            <article className="spot">
              <h3 className="spot__name">{sel.name}</h3>
              <p className="spot__meta"><span className="spot__glyph" aria-hidden="true">{KIND_GLYPH[sel.kind]}</span>{KIND_LABEL[sel.kind]} · {sel.area} · best in the {sel.when}</p>
              <p className="spot__text">{sel.text}</p>
              {itemFor(sel.id) && <p className="spot__pair">Goes with {itemPhrase(itemFor(sel.id)!.name)} in your box.</p>}
              <div className="spot__actions">
                <button type="button" className={`btn btn--sm ${visited.has(sel.id) ? 'btn--forest' : 'btn--ghost'}`} aria-pressed={visited.has(sel.id)} onClick={() => toggleVisited(sel.id, sel.name)}>
                  {visited.has(sel.id) ? <><IconCheck className="dicon" />Been here</> : 'I’ve been here'}
                </button>
                <button type="button" className={`btn btn--sm ${want.has(sel.id) ? 'btn--mustard' : 'btn--ghost'}`} aria-pressed={want.has(sel.id)} onClick={() => toggleWant(sel.id)}>
                  <IconHeart className="dicon" />{want.has(sel.id) ? 'On your list' : 'Want to go'}
                </button>
              </div>
              <a className="spot__osm" href={`https://www.openstreetmap.org/?mlat=${sel.lat}&mlon=${sel.lon}#map=17/${sel.lat}/${sel.lon}`} target="_blank" rel="noreferrer">
                Open in OpenStreetMap<IconExternal className="dicon" /><span className="visually-hidden"> (opens in a new tab)</span>
              </a>
              <button type="button" className="btn btn--quiet btn--sm spot__back" onClick={() => select(null)}>All places</button>
            </article>
          ) : (
            <div className="spotlist">
              {ORDER.map((w) => (
                <section key={w} className={dim(w) ? 'is-dim' : ''}>
                  <h3 className="spotlist__when">{WHEN_LABEL[w]}</h3>
                  <ul>
                    {map.spots.filter((p) => p.when === w).map((p) => (
                      <li key={p.id}>
                        <button type="button" className="spotrow" onClick={() => select(p.id)}>
                          <span className={`spotrow__glyph spotrow__glyph--${p.kind}`} aria-hidden="true">{KIND_GLYPH[p.kind]}</span>
                          <span className="spotrow__name">{p.name}<small>{p.area}</small></span>
                          {visited.has(p.id) && <span className="spotrow__done"><IconCheck className="dicon" /><span className="visually-hidden">Visited</span></span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </aside>
      </div>
      <p className="dpage__note">Positions are approximate. Places are public landmarks named for orientation only; check opening hours before you go.</p>
    </div>
  )
}
