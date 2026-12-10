import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { usePageTitle } from '../components/page/usePageTitle'
import { WatermelonCarousel } from '../components/references/WatermelonCarousel'
import { PAST_BOXES } from '../data/pastBoxes'
import { CITY_ITEM_DETAILS } from '../data/cityItemDetails'
import './Cities.css'

export default function Cities() {
  usePageTitle('Where to next?')
  const [params, setParams] = useSearchParams()
  const requested = PAST_BOXES.findIndex(box => box.photo.file === params.get('city'))
  const index = requested < 0 ? 2 : requested
  const city = PAST_BOXES[index]
  const reduce = useReducedMotion()
  const expanded = params.has('detail') ? Number(params.get('detail')) : -1
  const select = (next: number) => setParams(previous => {
    const updated = new URLSearchParams(previous)
    updated.set('city', PAST_BOXES[next].photo.file)
    updated.delete('detail')
    return updated
  }, { preventScrollReset: true })

  return <div className="city-editorial">
    <header className="city-editorial__header">
      <div><p className="editorial-index">The city collection / 6 places to begin</p><h1>Where to next?</h1></div>
      <p>A change of scenery.<br /><em>No plane ticket required.</em></p>
    </header>
    <WatermelonCarousel cities={PAST_BOXES} index={index} onSelect={select} />
    <section className="city-editorial__inside" aria-labelledby="city-inside">
      <div><p className="editorial-index">A little of what’s inside</p><h2 id="city-inside">Get a taste<br />of <em>{city.city}.</em></h2><p className="city-editorial__line">{city.line}</p><Link className="editorial-button" to={`/experience?city=${city.photo.file}`}>Try an unboxing ↗</Link></div>
      <ol className="city-contents">{city.items.map((item, i) => <li key={item}>
        <button type="button" id={`contents-label-${i}`} aria-expanded={expanded === i} aria-controls={expanded === i ? `contents-detail-${i}` : undefined} onClick={() => setParams(previous => {
          const next = new URLSearchParams(previous)
          if (expanded === i) next.delete('detail')
          else next.set('detail', String(i))
          return next
        }, { preventScrollReset: true })}><span>0{i + 1}</span><span>{item}</span><span aria-hidden="true">{expanded === i ? '−' : '+'}</span></button>
        <AnimatePresence initial={false}>{expanded === i && <motion.div className="city-contents__detail" id={`contents-detail-${i}`} role="region" aria-labelledby={`contents-label-${i}`} initial={{ opacity: 0, y: reduce ? 0 : -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : .2 }}><p>{CITY_ITEM_DETAILS[city.photo.file]?.[i]}</p></motion.div>}</AnimatePresence>
      </li>)}</ol>
    </section>
    <p className="editorial-note city-editorial__credit">Photo: <a href={city.photo.source}>{city.photo.author}</a> / <a href={city.photo.license.url}>{city.photo.license.name}</a>. Sample destinations and contents. <Link to="/credits">All credits</Link>.</p>
    <section className="city-editorial__end"><span className="editorial-index">Six cities, one month each.</span><h2>Same doorstep.<br /><em>Different world.</em></h2><Link className="editorial-button" to="/plans">Find your first box ↗</Link></section>
  </div>
}
