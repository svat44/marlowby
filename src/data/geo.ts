import { PAST_BOXES } from './pastBoxes';
export function parseCoords(coords: string) {
    const [lat, lon] = coords.split('·').map((part) => {
        const n = parseFloat(part);
        return /[SW]/.test(part) ? -n : n;
    });
    return { lat, lon };
}
export function milesBetween(a: {
    lat: number;
    lon: number;
}, b: {
    lat: number;
    lon: number;
}) {
    const rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad;
    const dLon = (b.lon - a.lon) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
    return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}
export function legInto(city: string) {
    const i = PAST_BOXES.findIndex((b) => b.city === city);
    if (i <= 0)
        return null;
    const from = PAST_BOXES[i - 1];
    const miles = milesBetween(parseCoords(from.coords), parseCoords(PAST_BOXES[i].coords));
    return { from: from.city, miles: Math.round(miles / 10) * 10 };
}
