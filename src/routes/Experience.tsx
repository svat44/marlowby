import { useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePageTitle } from '../components/page/usePageTitle';
import { UnboxingScene } from '../components/page/UnboxingScene';
import { cityImage, citySrcSet } from '../data/cityMedia';
import { cityFromSlug, productsForCity } from '../data/cityProducts';
import './Experience.css';
export function ExperienceScene({ standalone = false }: {
    standalone?: boolean;
}) {
    const Title = standalone ? 'h1' : 'h2';
    const [box_query, set_box_query] = useSearchParams();
    const box_city = cityFromSlug(box_query.get('city'));
    const box_products = productsForCity(box_city.photo.file);
    const lid_open = box_query.get('open') !== '0';
    const product_index = Math.max(0, box_products.findIndex(item => item.id === box_query.get('item')));
    const selected_product = box_products[product_index];
    const reduce_motion = useReducedMotion();
    const product_tabs = useRef<HTMLDivElement>(null);
    const select_product = (id: string) => set_box_query(previous => {
        const next = new URLSearchParams(previous);
        next.set('item', id);
        next.set('open', '1');
        return next;
    }, { preventScrollReset: true });
    const toggle_lid = () => set_box_query(previous => {
        const next = new URLSearchParams(previous);
        next.set('open', lid_open ? '0' : '1');
        return next;
    }, { preventScrollReset: true });
    return <div className="experience-editorial experience-editorial--continuous" id="inside-the-box">
    <section className="experience-editorial__hero" aria-labelledby="experience-title">
      <div className="experience-city-window" aria-hidden="true"><img src={cityImage(box_city.photo.file)} srcSet={citySrcSet(box_city.photo.file)} sizes="100vw" alt=""/></div>
      <header><p className="editorial-index">The unboxing / {box_city.city} edition</p><Title className="experience-title" id="experience-title">Inside your<br /><em>{box_city.city} box.</em></Title></header>
      <div className="experience-editorial__art"><UnboxingScene open={lid_open} items={box_products} city={box_city.city} selected={selected_product.id} onSelect={select_product} contentsId="experience-products"/></div>
      <div className="experience-editorial__details">
        <p className="editorial-index">Item {product_index + 1} of {box_products.length}</p>
        <div role="tabpanel" id="product-detail" aria-labelledby={`tab-${selected_product.id}`} tabIndex={0}>
          <motion.div key={selected_product.id} initial={{ opacity: reduce_motion ? 1 : 0, y: reduce_motion ? 0 : 60, rotate: reduce_motion ? 0 : 3 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: reduce_motion ? 0 : .7, ease: [.22, 1, .36, 1] }}>
            <h2><em>{selected_product.name}.</em></h2>
            <p className="experience-editorial__description">{selected_product.detail}</p>
          </motion.div>
        </div>
        <Link className="editorial-button editorial-button--paper" to="/plans">Compare box sizes ↗</Link>
      </div>
      <div className="experience-editorial__bottom">
        <button type="button" className="experience-editorial__toggle" aria-expanded={lid_open} aria-controls="experience-products" onClick={toggle_lid}>{lid_open ? 'Close the lid' : 'Unpack your curiosity'}<span aria-hidden="true">{lid_open ? '↙' : '↗'}</span></button>
        <div className="experience-editorial__tabs" role="tablist" aria-label="Explore the sample products" ref={product_tabs}>
          {box_products.map((product, i) => <button key={product.id} type="button" role="tab" id={`tab-${product.id}`} aria-controls="product-detail" aria-selected={product_index === i} tabIndex={product_index === i ? 0 : -1} onClick={() => select_product(product.id)} onKeyDown={event => {
                let next: number;
                if (event.key === 'ArrowRight')
                    next = (product_index + 1) % box_products.length;
                else if (event.key === 'ArrowLeft')
                    next = (product_index + box_products.length - 1) % box_products.length;
                else if (event.key === 'Home')
                    next = 0;
                else if (event.key === 'End')
                    next = box_products.length - 1;
                else
                    return;
                event.preventDefault();
                select_product(box_products[next].id);
                product_tabs.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
            }}><span>0{i + 1}</span>{product.label}</button>)}
        </div>
        <span className="experience-editorial__scroll">A little of {box_city.city}<br />Yours to discover.</span>
      </div>
      <p className="visually-hidden" role="status">{lid_open ? `Box open. Selected: ${selected_product.label}.` : 'Box closed. Lift the lid to explore.'}</p>
    </section>

    <section className="city-discoveries" aria-labelledby="city-story-title">
      <div><p className="editorial-index">The sample contents</p><h2 id="city-story-title">A little of<br /><em>{box_city.city}.</em></h2><p>{box_city.line}</p><Link to={`/cities?city=${box_city.photo.file}`}>Explore the city collection ↗</Link></div>
      <div className="city-discoveries__contents">{box_products.map((product, i) => <details key={product.id}><summary><span>0{i + 1}</span>{product.label}<span aria-hidden="true">+</span></summary><div><img src={product.image} width="627" height="627" alt={product.label} loading="lazy"/><p>{product.detail}</p></div></details>)}</div>
    </section>
    <section className="experience-editorial__finale" id="experience-finale"><span className="editorial-index">A different U.S. city each month</span><h2>Choose your box.<br /><em>We’ll pick the city.</em></h2><Link className="editorial-button editorial-button--paper" to="/plans">Choose your plan ↗</Link><p className="editorial-note">Photo: <a href={box_city.photo.source}>{box_city.photo.author}</a> · <a href={box_city.photo.license.url}>{box_city.photo.license.name}</a> · Resized. AI-created sample artwork for the Marlowby student concept. Products are illustrative. <Link to="/credits">View credits</Link>.</p></section>
  </div>;
}
export default function Experience() {
    usePageTitle("Inside the box");
    return <div className="experience-direct"><ExperienceScene standalone/></div>;
}
