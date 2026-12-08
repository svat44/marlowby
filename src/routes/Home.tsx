import { Link, useSearchParams } from 'react-router-dom'
import { ScrollVoyage } from '../components/page/ScrollVoyage'
import { usePageTitle } from '../components/page/usePageTitle'
import { ExperienceScene } from './Experience'
import { PAST_BOXES } from '../data/pastBoxes'
import { cityFromSlug, productsForCity } from '../data/cityProducts'
import './Home.css'

export default function Home() {
  usePageTitle('Open a new world.')
  const [params, setParams] = useSearchParams()
  const city = cityFromSlug(params.get('city'))
  const choose = (slug: string) => setParams(previous => {
    const next = new URLSearchParams(previous)
    next.set('city', slug)
    next.delete('item'); next.delete('open')
    return next
  }, { preventScrollReset: true })
  const surprise = () => {
    const options = PAST_BOXES.filter(option => option !== city)
    choose(options[Math.floor(Math.random() * options.length)].photo.file)
  }
  const controls = <div className="destination-picker">
    <label htmlFor="destination">Your next destination</label>
    <div><select id="destination" value={city.photo.file} onChange={event => choose(event.target.value)}>{PAST_BOXES.map(option => <option key={option.photo.file} value={option.photo.file}>{option.city}</option>)}</select><button type="button" onClick={surprise}>Surprise me ↗</button></div>
    <p role="status">{city.coords}</p>
    <span className="destination-picker__hint">Scroll to open {city.city} ↓</span>
  </div>
  return <div className="editorial-home unified-home">
    <ScrollVoyage city={city} items={productsForCity(city.photo.file)} controls={controls} />
    <ExperienceScene />
    <section className="journey-colophon"><span>Six cities. A different perspective.</span><Link to="/cities">Explore the collection ↗</Link><a href="#choose-destination">Change your city ↑</a><Link to="/credits">Artwork & photography credits</Link></section>
  </div>
}
