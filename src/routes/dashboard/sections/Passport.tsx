import { lazy, Suspense, useMemo } from 'react'
import { milesBetween, parseCoords } from '../../../data/geo'
import { CITIES, RECEIVED, type CityInfo } from '../data'
import { SectionHead } from '../ui'

const UsMap = lazy(() => import('./UsMap'))
const ROT = [-7, 5, -3, 8, -9, 4, -5, 7, -2, 6, -8, 3]
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const YEAR = 2026 // sample

export function Stamp({ c, n }: { c: CityInfo; n: number }) {
  const got = !!c.received
  const style = { ['--city' as string]: c.accent, ['--rot' as string]: `${ROT[n % ROT.length]}deg` }
  if (!got) {
    return (
      <li className="pstamp is-empty" style={style}>
        <span className="pstamp__ghost" aria-hidden="true">?</span>
        <span className="visually-hidden">Locked: not yet stamped</span>
      </li>
    )
  }
  const mon = MON[['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].indexOf(c.received as string)] ?? ''
  return (
    <li className="pstamp is-stamped" style={style}>
      <span className="pstamp__ink" aria-hidden="true">
        <span className="pstamp__top">Marlowby · Arrived</span>
        <strong>{c.city}</strong>
        <span className="pstamp__date">{mon} {YEAR}</span>
        <span className="pstamp__state">{c.state}</span>
      </span>
      <span className="visually-hidden">{c.city}, stamped {c.received}</span>
    </li>
  )
}

export default function Passport({ name }: { name: string }) {
  const stats = useMemo(() => {
    let miles = 0
    for (let i = 1; i < RECEIVED.length; i++) miles += milesBetween(parseCoords(RECEIVED[i - 1].coords), parseCoords(RECEIVED[i].coords))
    return { cities: RECEIVED.length, states: new Set(RECEIVED.map((c) => c.state)).size, miles: Math.round(miles / 10) * 10 }
  }, [])
  return (
    <div className="dsec">
      <SectionHead eyebrow="City passport" title={`${stats.cities} of ${CITIES.length} cities stamped`} text="Every box you receive earns an ink stamp. Dotted pages are cities still waiting to be discovered." />
      <ul className="pstats" aria-label="Passport stats">
        <li><strong>{stats.cities}</strong><span>Cities stamped</span></li>
        <li><strong>{stats.states}</strong><span>States</span></li>
        <li><strong>{stats.miles.toLocaleString()}</strong><span>Miles travelled (sample)</span></li>
      </ul>

      <svg width="0" height="0" className="visually-hidden" aria-hidden="true" focusable="false">
        <filter id="ink"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" /><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.5" result="m" /><feComposite in="SourceGraphic" in2="m" operator="in" result="t" /><feDisplacementMap in="t" in2="n" scale="1.6" /></filter>
      </svg>

      <div className="pbook">
        <div className="pbook__page pbook__page--cover">
          <p className="pbook__crest" aria-hidden="true">M</p>
          <p className="dcard__eyebrow">Marlowby</p>
          <h3>Explorer’s Passport</h3>
          <dl>
            <div><dt>Holder</dt><dd>{name}</dd></div>
            <div><dt>Stamps</dt><dd>{stats.cities} / {CITIES.length}</dd></div>
          </dl>
          <div className="pbook__map">
            <Suspense fallback={<p className="dcard__text">Loading map…</p>}><UsMap /></Suspense>
          </div>
        </div>
        <div className="pbook__page pbook__page--stamps">
          <ul className="pbook__grid">
            {CITIES.map((c, n) => <Stamp key={c.id} c={c} n={n} />)}
          </ul>
        </div>
      </div>
    </div>
  )
}
