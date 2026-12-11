import { useState } from 'react'
import { IconCheck } from '../../../../components/Icons'
import type { CityState } from '../../collection'
import { useDash } from '../../ctx'
import { award, toggleIn, update, useStore } from '../../store'
import { IconPin } from '../../ui'
import { itemPhrase } from '../../guides'

const TRIED_XP = 10

export default function BoxTab({ city, onShowSpot }: { city: CityState; onShowSpot: (spot: string) => void }) {
  const g = city.guide
  const s = useStore()
  const { toast } = useDash()
  const tried = new Set(s.tried[g.slug] ?? [])
  const [fact, setFact] = useState(0)

  function toggle(id: string, label: string) {
    let on = false
    update((d) => { on = toggleIn(d.tried, g.slug, id) })
    if (on) {
      const got = award(TRIED_XP, `Tried ${itemPhrase(label).slice(4)}`, `tried:${g.slug}:${id}`)
      if (got) toast(`Marked as tried. +${got} XP`)
    }
  }

  return (
    <div className="boxtab">
      <div className="tabhead">
        <h2 className="tabhead__title">Four finds from {g.name}</h2>
        <p className="tabhead__text">{g.intro}</p>
      </div>
      <ul className="items">
        {g.products.map((p, i) => {
          const on = tried.has(p.id)
          const spot = g.spots.find((x) => x.id === g.pairs[i])
          return (
            <li key={p.id}>
              <article className={`item${on ? ' is-tried' : ''}`}>
                <div className="item__art">
                  <img src={p.image} alt="" loading="lazy" style={{ rotate: `${p.rotation / 3}deg` }} />
                </div>
                <div className="item__body">
                  <h3 className="item__name">{p.name}</h3>
                  <p className="item__text">{p.detail}</p>
                  <div className="item__actions">
                    <button type="button" className={`btn btn--sm ${on ? 'btn--forest' : 'btn--ghost'}`} aria-pressed={on} onClick={() => toggle(p.id, p.name)}>
                      {on ? <><IconCheck className="dicon" />Tried it</> : 'Mark as tried'}
                    </button>
                    {spot && (
                      <button type="button" className="btn btn--sm btn--quiet" onClick={() => onShowSpot(spot.id)}>
                        <IconPin className="dicon" />Goes with {spot.name}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            </li>
          )
        })}
      </ul>
      <p className="dpage__note">{g.products[0]?.note}</p>

      <section className="facts" aria-labelledby="facts-title">
        <h2 id="facts-title" className="tabhead__title">Did you know</h2>
        <div className="facts__card">
          <p className="facts__text" aria-live="polite"><span key={fact} className="marlowby-state">{g.facts[fact]}</span></p>
          <div className="facts__nav">
            <span className="facts__count">{fact + 1} of {g.facts.length}</span>
            <button type="button" className="btn btn--sm btn--ghost" onClick={() => setFact((f) => (f + 1) % g.facts.length)}>Next fact</button>
          </div>
        </div>
      </section>
    </div>
  )
}
