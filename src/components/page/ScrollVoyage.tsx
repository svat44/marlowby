import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll } from 'motion/react';
import { createTimeline } from 'animejs';
import { CartonPart } from './CartonPart';
import { cityImage, citySrcSet } from '../../data/cityMedia';
import { cityFromSlug, productsForCity, type CityProduct } from '../../data/cityProducts';
import type { PastBox } from '../../data/pastBoxes';
import './ScrollVoyage.css';
export function ScrollVoyage({ city = cityFromSlug('chicago'), items = productsForCity('chicago'), controls }: {
    city?: PastBox;
    items?: CityProduct[];
    controls?: ReactNode;
}) {
    const voyage_section = useRef<HTMLElement>(null);
    const box_stage = useRef<HTMLDivElement>(null);
    const reduce_motion = useReducedMotion();
    const [story_chapter, set_story_chapter] = useState(0);
    const [choosing_city, set_choosing_city] = useState(true);
    const { scrollYProgress } = useScroll({ target: voyage_section, offset: ['start start', 'end end'] });
    useEffect(() => {
        if (!box_stage.current || reduce_motion)
            return;
        const find_box_part = (name: string) => box_stage.current!.querySelector<HTMLElement>(name)!;
        const box_timeline = createTimeline({ autoplay: false, defaults: { ease: 'linear' } });
        box_timeline
            .add(find_box_part('.voyage__word--one'), { translateX: ['0vw', '-115vw'], rotate: [0, -7], duration: 2600 }, 250)
            .add(find_box_part('.voyage__word--two'), { translateX: ['0vw', '115vw'], rotate: [0, 7], duration: 2600 }, 250)
            .add(find_box_part('.voyage__intro-note'), { opacity: [1, 0], translateY: [0, -50], duration: 800 }, 400)
            .add(find_box_part('.voyage__base'), { translateY: ['0vh', '40vh'], scale: [1, 1.3], rotate: [-8, 5], duration: 4200 }, 0)
            .add(find_box_part('.voyage__lid'), { translateY: ['0vh', '-55vh'], translateX: ['0vw', '28vw'], rotate: [-8, 33], scale: [1, 1.2], duration: 4200 }, 0)
            .add(find_box_part('.voyage__coffee'), { translateX: ['0vw', '-27vw'], translateY: ['10vh', '-16vh'], rotate: [20, -24], scale: [.3, 1.55], opacity: { from: 0, to: 1, duration: 550 }, duration: 3000 }, 700)
            .add(find_box_part('.voyage__cup'), { translateX: ['0vw', '27vw'], translateY: ['10vh', '-12vh'], rotate: [-30, 19], scale: [.25, 1.5], opacity: { from: 0, to: 1, duration: 550 }, duration: 3200 }, 900)
            .add(find_box_part('.voyage__map'), { translateX: ['0vw', '20vw'], translateY: ['10vh', '25vh'], rotate: [40, -12], scale: [.2, 1.6], opacity: { from: 0, to: 1, duration: 550 }, duration: 3300 }, 1100)
            .add(find_box_part('.voyage__stamp'), { translateX: ['0vw', '-30vw'], translateY: ['0vh', '23vh'], rotate: [-90, -18], scale: [.3, 1], opacity: { from: 0, to: 1, duration: 550 }, duration: 3000 }, 1200)
            .add(find_box_part('.voyage__night'), { opacity: [0, 1], duration: 1300 }, 2600)
            .add(find_box_part('.voyage__middle'), { translateY: ['75vh', '0vh'], opacity: [0, 1], duration: 1200 }, 2400)
            .add(find_box_part('.voyage__middle'), { translateY: ['0vh', '-85vh'], opacity: [1, 0], duration: 1300 }, 5900)
            .add(find_box_part('.voyage__base'), { translateY: ['40vh', '105vh'], rotate: [5, 22], duration: 1900 }, 5500)
            .add(find_box_part('.voyage__lid'), { translateX: ['28vw', '100vw'], opacity: [1, 0], duration: 1400 }, 5200)
            .add(find_box_part('.voyage__coffee'), { translateX: ['-27vw', '-85vw'], rotate: [-24, -65], duration: 1900 }, 5400)
            .add(find_box_part('.voyage__cup'), { translateX: ['27vw', '90vw'], rotate: [19, 80], duration: 1900 }, 5400)
            .add(find_box_part('.voyage__map'), { translateY: ['25vh', '110vh'], rotate: [-12, 45], duration: 1800 }, 5400)
            .add(find_box_part('.voyage__stamp'), { translateX: ['-30vw', '-90vw'], rotate: [-18, -90], duration: 1600 }, 5500)
            .add(find_box_part('.voyage__city'), { scale: [.08, 1], rotate: [-18, 0], opacity: [0, 1], duration: 2400 }, 5700)
            .add(find_box_part('.voyage__city img'), { scale: [1.6, 1], duration: 3200 }, 6000)
            .add(find_box_part('.voyage__city-title'), { translateY: ['110%', '0%'], duration: 1600 }, 7700)
            .add(find_box_part('.voyage__city-caption'), { opacity: [0, 1], translateY: [30, 0], duration: 800 }, 8600)
            .add({ duration: 700 }, 9300);
        const seek = (value: number) => {
            const p = Math.min(1, Math.max(0, value));
            box_timeline.seek(p * 10000, true);
            set_choosing_city(p < .04);
            const next = p < .28 ? 0 : p < .67 ? 1 : 2;
            set_story_chapter(previous => previous === next ? previous : next);
        };
        seek(scrollYProgress.get());
        const unsubscribe = scrollYProgress.on('change', seek);
        return () => { unsubscribe(); box_timeline.revert(); };
    }, [reduce_motion, scrollYProgress]);
    return <section id="choose-destination" className={`voyage ${reduce_motion ? 'voyage--still' : ''}`} ref={voyage_section} aria-label="The journey inside a Marlowby box">
    {reduce_motion && <div className="voyage__accessible-picker">{controls}</div>}
    <div className="voyage__stage" ref={box_stage}>
      <div className="voyage__night" aria-hidden="true"/>
      <h1 className="voyage__headline"><span className="voyage__word voyage__word--one">OPEN A</span><span className="voyage__word voyage__word--two">NEW WORLD.</span></h1>
      <div className="voyage__intro-note"><p>A monthly box of local goods and stories from a different city.</p>{choosing_city && !reduce_motion && controls}</div>
      <div className="voyage__middle" aria-hidden="true"><span>SMALL FINDS.</span><em>Big stories.</em></div>
      <div className="voyage__objects" aria-hidden="true">
        <CartonPart className="voyage__base" part="base"/>
        <CartonPart className="voyage__lid" part="lid"/>
        <img className="voyage__coffee" src={items[0].image} width="627" height="627" alt=""/>
        <img className="voyage__cup" src={items[1].image} width="627" height="627" alt=""/>
        <img className="voyage__map" src={items[2].image} width="627" height="627" alt=""/>
        <div className="voyage__stamp"><span>GO GET<br />LOST.</span><small>MARLOWBY EXPLORER CLUB</small><b>✳</b></div>
      </div>
      <div className="voyage__city">
        <img src={cityImage(city.photo.file)} srcSet={citySrcSet(city.photo.file)} sizes="100vw" width="3200" height="2133" alt={city.photo.alt} loading="lazy"/>
        <div className="voyage__city-caption"><span>{city.coords}</span><span>Your next change of scenery.</span></div>
        <div className="voyage__city-title" aria-hidden="true">{city.city}.</div>
        {(story_chapter === 2 || reduce_motion) && <p className="voyage__photo-credit">Photo: <a href={city.photo.source}>{city.photo.author}</a> · <a href={city.photo.license.url}>{city.photo.license.name}</a> · Resized</p>}
      </div>
      <div className={`voyage__bottom ${story_chapter === 0 && !reduce_motion ? 'voyage__bottom--ink' : ''}`}>
        <span className="voyage__chapter">0{reduce_motion ? 3 : story_chapter + 1} / 03 <span>{reduce_motion || story_chapter === 2 ? 'Find your city' : story_chapter === 1 ? 'Meet the little discoveries' : 'Unpack your curiosity'}</span></span>
        {story_chapter === 2 || reduce_motion ? <a href="#inside-the-box">Meet your next obsession ↗</a> : null}
      </div>
      <motion.div className="voyage__progress" style={{ scaleX: reduce_motion ? 1 : scrollYProgress }} aria-hidden="true"/>
      <p className="visually-hidden">Marlowby brings sample local goods, stories and a city guide together in a box. Scroll to see them open into a view of {city.city}.</p>
    </div>
  </section>;
}
