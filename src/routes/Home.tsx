import { Link, useSearchParams } from 'react-router-dom';
import { ScrollVoyage } from '../components/page/ScrollVoyage';
import { usePageTitle } from '../components/page/usePageTitle';
import { ExperienceScene } from './Experience';
import { PAST_BOXES } from '../data/pastBoxes';
import { cityFromSlug, productsForCity } from '../data/cityProducts';
import './Home.css';
export default function Home() {
    usePageTitle('Open a new world.');
    const [box_query, set_box_query] = useSearchParams();
    const preview_city = cityFromSlug(box_query.get('city'));
    const choose_city = (slug: string) => set_box_query(previous => {
        const next = new URLSearchParams(previous);
        next.set('city', slug);
        next.delete('item');
        next.delete('open');
        return next;
    }, { preventScrollReset: true });
    const surprise_city = () => {
        const other_cities = PAST_BOXES.filter(option => option !== preview_city);
        choose_city(other_cities[Math.floor(Math.random() * other_cities.length)].photo.file);
    };
    const city_picker = <div className="destination-picker">
    <label htmlFor="destination">Preview a city box</label>
    <div><select id="destination" value={preview_city.photo.file} onChange={event => choose_city(event.target.value)}>{PAST_BOXES.map(option => <option key={option.photo.file} value={option.photo.file}>{option.city}</option>)}</select><button type="button" onClick={surprise_city}>Surprise me ↗</button></div>
    <p role="status">{preview_city.coords}</p>
    <span className="destination-picker__hint">Scroll to open {preview_city.city} ↓</span>
  </div>;
    return <div className="editorial-home unified-home">
    <ScrollVoyage city={preview_city} items={productsForCity(preview_city.photo.file)} controls={city_picker}/>
    <ExperienceScene />
    <section className="journey-colophon"><span>Explore six sample city boxes.</span><Link to="/cities">Explore the collection ↗</Link><a href="#choose-destination">Change your city ↑</a><Link to="/credits">Artwork & photography credits</Link></section>
  </div>;
}
