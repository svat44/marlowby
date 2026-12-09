import { useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { CartonPart } from './CartonPart';
type Props = {
    size: string;
    open?: boolean;
    openOnHover?: boolean;
    follow?: boolean;
    slide?: number;
    className?: string;
};
export function BoxRender({ size, open = false, openOnHover = false, follow = false, slide = 0, className = '' }: Props) {
    const reduce = useReducedMotion();
    const [hovered, setHovered] = useState(false);
    const [tilt, setTilt] = useState(0);
    const opened = open || (openOnHover && hovered);
    return <div className={`box-render box-render--carton ${opened ? 'box-render--open' : ''} ${className}`} style={{ width: size, transform: `translateX(${slide * 100}%) rotate(${reduce ? 0 : tilt}deg)` }} onPointerEnter={event => { if (event.pointerType === 'mouse')
        setHovered(true); }} onPointerMove={event => {
            if (!follow || reduce || event.pointerType !== 'mouse')
                return;
            const rect = event.currentTarget.getBoundingClientRect();
            setTilt(((event.clientX - rect.left) / rect.width - .5) * 6);
        }} onPointerLeave={() => { setHovered(false); setTilt(0); }} aria-hidden="true">
    <CartonPart part="base" className="box-render__base"/>
    <CartonPart part="lid" className="box-render__lid"/>
  </div>;
}
