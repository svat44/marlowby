import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { animate, stagger } from 'animejs';
import { productsForCity, type CityProduct } from '../../data/cityProducts';
import { CartonPart } from './CartonPart';
import './UnboxingScene.css';
type Props = {
    open: boolean;
    selected?: string;
    onSelect?: (id: string) => void;
    contentsId?: string;
    onToggle?: () => void;
    items?: CityProduct[];
    city?: string;
};
export function UnboxingScene({ open, selected, onSelect, contentsId, onToggle, items = productsForCity('chicago'), city = 'Chicago' }: Props) {
    const root = useRef<HTMLDivElement>(null);
    const reduce = useReducedMotion();
    useEffect(() => {
        const elements = root.current?.querySelectorAll<HTMLElement>('.unboxing-scene__item');
        const lid = root.current?.querySelector<HTMLElement>('.unboxing-scene__lid');
        if (!elements || !lid)
            return;
        const objects = animate(elements, {
            opacity: open ? 1 : 0, translateY: open ? 0 : '80%', scale: open ? 1 : .3,
            rotate: (_: unknown, index: number) => open ? items[index].rotation : 0,
            duration: reduce ? 0 : open ? 950 : 300, delay: reduce || !open ? 0 : stagger(75, { start: 180 }),
            ease: 'outExpo',
        });
        const cover = animate(lid, {
            translateY: open ? '-53%' : '0%', translateX: open ? '12%' : '0%',
            rotate: open ? -12 : 0, scale: open ? .7 : 1,
            duration: reduce ? 0 : 1000, delay: reduce || open ? 0 : 140, ease: 'inOutCubic',
        });
        return () => { objects.cancel(); cover.cancel(); };
    }, [open, reduce, items]);
    return <div className={`unboxing-scene ${open ? 'is-open' : 'is-closed'}`} ref={root}>
    <div className="unboxing-scene__shadow" aria-hidden="true"/>
    <div className="unboxing-scene__assembly">
      <CartonPart part="base" className="unboxing-scene__base"/>
      <div className="unboxing-scene__lid"><CartonPart part="lid"/>
        {onToggle && <button type="button" className="unboxing-scene__lid-target" aria-label={open ? 'Close the lid' : 'Lift the lid'} aria-expanded={open} aria-controls={contentsId} onClick={onToggle}>
          <span className="unboxing-scene__lid-cue"><span aria-hidden="true">{open ? '↙' : '↗'}</span>{open ? 'Close the lid' : 'Lift the lid'}<small>{open ? 'Click or tap to pack' : 'Click or tap to explore'}</small></span>
        </button>}
      </div>
    </div>
    <div className="unboxing-scene__contents" aria-hidden={!open} id={contentsId}>
      {items.map((item, index) => <div className={`unboxing-scene__item unboxing-scene__item--${index}`} key={item.id}>
        {onSelect ? <button type="button" className="unboxing-scene__object" aria-label={`Explore ${item.label.toLowerCase()}`} aria-pressed={selected === item.id} tabIndex={open ? 0 : -1} disabled={!open} onClick={() => onSelect(item.id)}>
          <img src={item.image} width="627" height="627" alt="" draggable={false}/>
          <span className="unboxing-scene__number">0{index + 1}</span>
        </button> : <img src={item.image} width="627" height="627" alt={item.label} draggable={false}/>}
      </div>)}
    </div>
    <span className="unboxing-scene__postcard" aria-hidden="true">Greetings from<br /><em>{city}.</em><b>✳</b></span>
  </div>;
}
