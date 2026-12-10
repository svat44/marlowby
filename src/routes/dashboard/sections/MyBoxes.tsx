import { useState } from 'react'
import { PAST_BOXES } from '../../../data/pastBoxes'
import { productsForCity } from '../../../data/cityProducts'
import { CITIES, RECEIVED, type CityInfo } from '../data'
import { IconLock, Modal, SectionHead } from '../ui'

const art = (c: CityInfo) => ({ ['--city' as string]: c.accent })

function CityCard({ c, onOpen }: { c: CityInfo; onOpen: () => void }) {
  const got = !!c.received
  return (
    <li>
      <button type="button" className={`bcard${got ? ' is-open' : ' is-locked'}`} style={art(c)} onClick={onOpen} aria-label={got ? `${c.city}, received ${c.received}. See what was inside.` : `${c.city}, locked. Not unlocked yet.`}>
        <span className="bcard__art" aria-hidden="true">
          {c.photo && <img src={`/media/cities/${c.photo}-480.webp`} alt="" loading="lazy" width="480" height="320" />}
          <span className="bcard__emoji">{c.emoji}</span>
        </span>
        {!got && <span className="bcard__lock" aria-hidden="true"><IconLock className="dicon" /></span>}
        <span className="bcard__info">
          <strong>{c.city}</strong>
          <span>{got ? `Received ${c.received}` : '🔒 Not unlocked yet'}</span>
        </span>
      </button>
    </li>
  )
}

function BoxModal({ c, onClose }: { c: CityInfo; onClose: () => void }) {
  const got = !!c.received
  const photo = PAST_BOXES.find((p) => p.city === c.city)?.photo
  const products = c.photo ? productsForCity(c.photo) : null
  if (!got) {
    return (
      <Modal onClose={onClose} title="Still a mystery" className="bmodal">
        <div className="bmodal__lock" aria-hidden="true"><IconLock className="dicon" /></div>
        <p className="bmodal__lede">This city is still locked. It could be your next box, or the one after. Every month is a fresh roll of the dice.</p>
        <p className="dcard__text">Boxes are picked at random from the cities you have not received yet, so the only way to find out is to wait for the box.</p>
        <button type="button" className="dbtn dbtn--ink" onClick={onClose}>Keep guessing</button>
      </Modal>
    )
  }
  return (
    <Modal onClose={onClose} title={`${c.city} box`} wide className="bmodal" >
      <p className="dcard__eyebrow">Received {c.received} · {c.state}</p>
      <p className="bmodal__lede">{c.line}</p>
      {products ? (
        <ul className="bmodal__items">
          {products.map((p) => (
            <li key={p.id} style={art(c)}>
              <img src={p.image} alt="" width="120" height="120" loading="lazy" />
              <div><strong>{p.name}</strong><p>{p.detail}</p></div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="bmodal__items">
          {c.items.map((it) => (
            <li key={it} style={art(c)}><span className="bmodal__emoji" aria-hidden="true">{c.emoji}</span><div><strong>{it}</strong></div></li>
          ))}
        </ul>
      )}
      <p className="bmodal__fine">{products ? 'Illustrative concept artwork. Final products and partners have not been selected.' : 'Sample items'} </p>
      {photo && <p className="bmodal__fine">Photo: {photo.author}, <a href={photo.license.url} target="_blank" rel="noreferrer">{photo.license.name}</a>, via <a href={photo.source} target="_blank" rel="noreferrer">Wikimedia Commons</a></p>}
    </Modal>
  )
}

export default function MyBoxes() {
  const [open, setOpen] = useState<CityInfo | null>(null)
  return (
    <div className="dsec">
      <SectionHead eyebrow="12 mystery cities" title={`${RECEIVED.length} of ${CITIES.length} boxes unlocked`} text="Each month a random city is picked for your box, so you never know which one is next. Open a card to see what was inside." />
      <ul className="bgrid">
        {CITIES.map((c) => <CityCard key={c.id} c={c} onOpen={() => setOpen(c)} />)}
      </ul>
      {open && <BoxModal c={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
