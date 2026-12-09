import { useMemo } from 'react';
import { motion, useTransform, type MotionValue } from 'motion/react';
import { geoAlbers, geoPath } from 'd3-geo';
import { feature, merge, mesh } from 'topojson-client';
import type { GeometryCollection, MultiPolygon, Polygon, Topology } from 'topojson-specification';
import atlas from 'us-atlas/states-10m.json';
const us = atlas as unknown as Topology<{
    states: GeometryCollection<{
        name: string;
    }>;
}>;
const NOT_LOWER_48 = new Set(['02', '15', '60', '66', '69', '72', '78']);
const lower48 = {
    ...us.objects.states,
    geometries: us.objects.states.geometries.filter((g) => !NOT_LOWER_48.has(String(g.id))),
};
export type MapStop = {
    name: string;
    lat: number;
    lon: number;
    label: 'n' | 's' | 'e' | 'w';
};
type Props = {
    stops: MapStop[];
    travel: MotionValue<number>;
    current: number;
};
const PAD = 0.035;
export function RouteMap({ stops, travel, current }: Props) {
    const { land, borders, points, legs, box } = useMemo(() => {
        const states = feature(us, lower48);
        const projection = geoAlbers().fitWidth(1000, states);
        const path = geoPath(projection);
        const [, [, bottom]] = path.bounds(states);
        const pts = stops.map((s) => projection([s.lon, s.lat]) as [
            number,
            number
        ]);
        const arcs = pts.slice(0, -1).map((a, i) => {
            const b = pts[i + 1];
            const dx = b[0] - a[0];
            const dy = b[1] - a[1];
            const len = Math.hypot(dx, dy);
            const c: [
                number,
                number
            ] = [(a[0] + b[0]) / 2 + (dy / len) * len * 0.2, (a[1] + b[1]) / 2 - (dx / len) * len * 0.2];
            return { a, b, c, d: `M${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}` };
        });
        const pad = 1000 * PAD;
        return {
            land: path(merge(us, lower48.geometries as Array<Polygon | MultiPolygon>)) ?? '',
            borders: path(mesh(us, lower48, (a, b) => a !== b)) ?? '',
            points: pts,
            legs: arcs,
            box: `${-pad} ${-pad} ${1000 + pad * 2} ${(bottom + pad * 2).toFixed(0)}`,
        };
    }, [stops]);
    const dot = useTransform(travel, (v) => {
        const i = Math.min(Math.max(Math.floor(v), 0), legs.length - 1);
        const t = Math.min(Math.max(v - i, 0), 1);
        const { a, b, c } = legs[i];
        const u = 1 - t;
        return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
    });
    const cx = useTransform(dot, (p) => p[0]);
    const cy = useTransform(dot, (p) => p[1]);
    return (<svg className="route-map" viewBox={box} role="img" aria-label={`Map of the box's route: ${stops.map((s) => s.name).join(', then ')}`}>
      <path className="route-map__land" d={land}/>
      <path className="route-map__borders" d={borders}/>
      {legs.map((leg, i) => (<g key={i}>
          <path className="route-map__leg" d={leg.d}/>
          <Leg d={leg.d} travel={travel} i={i}/>
        </g>))}
      {points.map(([x, y], i) => (<g key={stops[i].name} className={`route-map__stop${i === current ? ' is-current' : ''}${i < current ? ' is-past' : ''}`}>
          <circle cx={x} cy={y} r={7}/>
          <text {...labelAt(x, y, stops[i].label)}>{stops[i].name}</text>
        </g>))}
      <motion.circle className="route-map__ring" cx={cx} cy={cy} r={20}/>
      <motion.circle className="route-map__dot" cx={cx} cy={cy} r={10}/>
    </svg>);
}
function Leg({ d, travel, i }: {
    d: string;
    travel: MotionValue<number>;
    i: number;
}) {
    const drawn = useTransform(travel, (v) => Math.min(Math.max(v - i, 0), 1));
    return <motion.path className="route-map__trail" d={d} style={{ pathLength: drawn }}/>;
}
function labelAt(x: number, y: number, side: MapStop['label']) {
    const gap = 18;
    if (side === 'n')
        return { x, y: y - gap - 4, textAnchor: 'middle' as const };
    if (side === 's')
        return { x, y: y + gap + 22, textAnchor: 'middle' as const };
    if (side === 'e')
        return { x: x + gap, y: y + 9, textAnchor: 'start' as const };
    return { x: x - gap, y: y + 9, textAnchor: 'end' as const };
}
