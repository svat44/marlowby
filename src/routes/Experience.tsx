import { useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Link, useSearchParams } from 'react-router-dom'
import { usePageTitle } from '../components/page/usePageTitle'
import { UnboxingScene } from '../components/page/UnboxingScene'
import { ProductChapters } from '../components/page/ProductChapters'
import { cityImage, citySrcSet } from '../data/cityMedia'
import Magnet from '../components/references/Magnet'
import { cityFromSlug, productsForCity } from '../data/cityProducts'
import './Experience.css'

export function ExperienceScene({ heading: Heading = 'h2' }: { heading?: 'h1' | 'h2' }) {
  const [params, setParams] = useSearchParams()
  const city = cityFromSlug(params.get('city'))
  const items = productsForCity(city.photo.file)
  const open = params.get('open') !== '0'
  const index = Math.max(0, items.findIndex(item => item.id === params.get('item')))
  const item = items[index]
  const reduce = useReducedMotion()
  const tabs = useRef<HTMLDivElement>(null)
  const select = (id: string) => setParams(previous => {
    const next = new URLSearchParams(previous)
    next.set('item', id); next.set('open', '1')
    return next
  }, { preventScrollReset: true })
  const toggle = () => setParams(previous => {
    const next = new URLSearchParams(previous)
    next.set('open', open ? '0' : '1')
    return next
  }, { preventScrollReset: true })

  return <div className="experience-editorial experience-editorial--continuous" id="inside-the-box">
    {!reduce ? <ProductChapters city={city} items={items} Heading={Heading} /> :
    <section className="experience-editorial__hero" aria-labelledby="experience-title">
      <div className="experience-city-window" aria-hidden="true"><img src={cityImage(city.photo.file)} srcSet={citySrcSet(city.photo.file)} sizes="100vw" alt="" /></div>
      <header><p className="editorial-index">The unboxing / {city.city} edition</p><Heading className="experience-title" id="experience-title">Meet your next <br /><em>obsession.</em></Heading></header>
      <div className="experience-editorial__art"><UnboxingScene open={open} items={items} city={city.city} selected={item.id} onSelect={select} contentsId="experience-products" /></div>
      <div className="experience-editorial__details">
        <p className="editorial-index">0{index + 1} / Inside the box</p>
        <div role="tabpanel" id="product-detail" aria-labelledby={`tab-${item.id}`} tabIndex={0}>
          <motion.div key={item.id} initial={{ opacity: reduce ? 1 : 0, y: reduce ? 0 : 60, rotate: reduce ? 0 : 3 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: reduce ? 0 : .7, ease: [.22, 1, .36, 1] }}>
            <h2><em>{item.name}.</em></h2>
            <p className="experience-editorial__description">{item.detail}</p>
          </motion.div>
        </div>
        <Magnet maxOffset={9} tilt={3} disabled={!!reduce}><Link className="editorial-button editorial-button--paper" to="/plans">Find your first box ↗</Link></Magnet>
      </div>
      <div className="experience-editorial__bottom">
        <button type="button" className="experience-editorial__toggle" aria-expanded={open} aria-controls="experience-products" onClick={toggle}>{open ? 'Close the lid' : 'Open the lid'}<span aria-hidden="true">{open ? '↙' : '↗'}</span></button>
        <div className="experience-editorial__tabs" role="tablist" aria-label="Explore the sample products" ref={tabs}>
          {items.map((product, i) => <button key={product.id} type="button" role="tab" id={`tab-${product.id}`} aria-controls="product-detail" aria-selected={index === i} tabIndex={index === i ? 0 : -1}
            onClick={() => select(product.id)} onKeyDown={event => {
              let next: number
              if (event.key === 'ArrowRight') next = (index + 1) % items.length
              else if (event.key === 'ArrowLeft') next = (index + items.length - 1) % items.length
              else if (event.key === 'Home') next = 0
              else if (event.key === 'End') next = items.length - 1
              else return
              event.preventDefault()
              select(items[next].id)
              tabs.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus()
            }}><span>0{i + 1}</span>{product.label}</button>)}
        </div>
        <span className="experience-editorial__scroll">A little of {city.city}<br />Scroll to look inside.</span>
      </div>
      <p className="visually-hidden" role="status">{open ? `Box open. Selected: ${item.label}.` : 'Box closed. Lift the lid to explore.'}</p>
    </section>}

    <section className="city-discoveries" aria-labelledby="city-story-title">
      <div><p className="editorial-index">A place behind every little thing</p><h2 id="city-story-title">A little of<br /><em>{city.city}.</em></h2><p>{city.line}</p><Link to={`/cities?city=${city.photo.file}`}>Explore the city collection ↗</Link></div>
      <div className="city-discoveries__contents">{items.map((product, i) => <details key={product.id}><summary><span>0{i + 1}</span>{product.label}<span aria-hidden="true">+</span></summary><div><img src={product.image} width="627" height="627" alt={product.label} loading="lazy" /><p>{product.detail}</p></div></details>)}</div>
    </section>
    <section className="experience-editorial__finale" id="experience-finale"><span className="editorial-index">Collect moments. Keep the good stuff.</span><h2>More than things.<br /><em>A place to begin.</em></h2><Link className="editorial-button editorial-button--paper" to="/plans">Choose your plan ↗</Link><p className="editorial-note">Photo: <a href={city.photo.source}>{city.photo.author}</a> · <a href={city.photo.license.url}>{city.photo.license.name}</a> · Resized. AI-created sample artwork for the Marlowby student concept. Products are illustrative. <Link to="/credits">View credits</Link>.</p></section>
  </div>
}

export default function Experience() {
  usePageTitle("Meet your next obsession.")
  return <div className="experience-direct"><ExperienceScene heading="h1" /></div>
}
