import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { usePageTitle } from '../components/page/usePageTitle';
import { WatermelonCarousel } from '../components/references/WatermelonCarousel';
import { PAST_BOXES } from '../data/pastBoxes';
import { CITY_ITEM_DETAILS } from '../data/cityItemDetails';
import './Cities.css';
export default function Cities() {
    usePageTitle('Where to next?');
    const [city_query, set_city_query] = useSearchParams();
    const requested_city = PAST_BOXES.findIndex(box => box.photo.file === city_query.get('city'));
    const city_index = requested_city < 0 ? 2 : requested_city;
    const selected_city = PAST_BOXES[city_index];
    const reduce_motion = useReducedMotion();
    const open_product = city_query.has('detail') ? Number(city_query.get('detail')) : -1;
    const select_city = (next: number) => set_city_query(previous => {
        const updated = new URLSearchParams(previous);
        updated.set('city', PAST_BOXES[next].photo.file);
        updated.delete('detail');
        return updated;
    }, { preventScrollReset: true });
    return <div className="city-editorial">
    <header className="city-editorial__header">
      <div><p className="editorial-index">The city collection / 6 places to begin</p><h1>Where to next?</h1></div>
      <p>A change of scenery.<br /><em>No plane ticket required.</em></p>
    </header>
    <WatermelonCarousel cities={PAST_BOXES} index={city_index} onSelect={select_city}/>
    <section className="city-editorial__inside" aria-labelledby="city-inside">
      <div><p className="editorial-index">A little of what’s inside</p><h2 id="city-inside">Get a taste<br />of <em>{selected_city.city}.</em></h2><p className="city-editorial__line">{selected_city.line}</p><Link className="editorial-button" to={`/experience?city=${selected_city.photo.file}`}>Try an unboxing ↗</Link></div>
      <ol className="city-contents">{selected_city.items.map((item, i) => <li key={item}>
        <button type="button" id={`contents-label-${i}`} aria-expanded={open_product === i} aria-controls={`contents-detail-${i}`} onClick={() => set_city_query(previous => {
                const next = new URLSearchParams(previous);
                if (open_product === i)
                    next.delete('detail');
                else
                    next.set('detail', String(i));
                return next;
            }, { preventScrollReset: true })}><span>0{i + 1}</span><span>{item}</span><span aria-hidden="true">{open_product === i ? '−' : '+'}</span></button>
        <AnimatePresence initial={false}>{open_product === i && <motion.div className="city-contents__detail" id={`contents-detail-${i}`} role="region" aria-labelledby={`contents-label-${i}`} initial={{ opacity: 0, y: reduce_motion ? 0 : -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduce_motion ? 0 : .2 }}><p>{CITY_ITEM_DETAILS[selected_city.photo.file]?.[i]}</p></motion.div>}</AnimatePresence>
      </li>)}</ol>
    </section>
    <p className="editorial-note city-editorial__credit">Photo: <a href={selected_city.photo.source}>{selected_city.photo.author}</a> / <a href={selected_city.photo.license.url}>{selected_city.photo.license.name}</a>. Sample destinations and contents. <Link to="/credits">All credits</Link>.</p>
    <section className="city-editorial__end"><span className="editorial-index">Six cities. Countless discoveries.</span><h2>Same doorstep.<br /><em>Different world.</em></h2><Link className="editorial-button" to="/plans">Find your first box ↗</Link></section>
  </div>;
}
