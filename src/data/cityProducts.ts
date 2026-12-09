import { PAST_BOXES } from './pastBoxes';
import { CITY_ITEM_DETAILS } from './cityItemDetails';
export type CityProduct = {
    id: string;
    name: string;
    label: string;
    image: string;
    rotation: number;
    detail: string;
    note: string;
};
const city_product_names: Record<string, string[]> = {
    chicago: ['Popcorn mix', 'Beef seasoning', 'The L print', 'Riverwalk map'],
    boston: ['Boston coffee', 'Chowder seasoning', 'Saltwater taffy', 'Freedom Trail map'],
    'new-orleans': ['Chicory coffee', 'Pecan pralines', 'Hot sauce', 'Music guide'],
    austin: ['Brisket rub', 'Salsa roja', 'Gig poster', 'Walking guide'],
    seattle: ['Seattle coffee', 'Smoked salmon', 'Ceramic mug', 'Waterfront map'],
    'santa-fe': ['Green chile', 'Pancake mix', 'Painted tile', 'Gallery map'],
};
export function cityFromSlug(city_slug: string | null) {
    const matching_city = PAST_BOXES.find(city => city.photo.file === city_slug);
    if (matching_city)
        return matching_city;
    return PAST_BOXES[2];
}
const city_products: Record<string, CityProduct[]> = {};
const product_angles = [-12, 8, -7, 15];
for (const box_city of PAST_BOXES) {
    const city_slug = box_city.photo.file;
    city_products[city_slug] = [];
    for (const [product_index, product_name] of city_product_names[city_slug].entries()) {
        const box_product = {
            id: `${city_slug}-${product_index + 1}`,
            name: product_name,
            label: product_name,
            image: `/media/products/${city_slug}-${product_index + 1}.webp`,
            rotation: product_angles[product_index],
            detail: CITY_ITEM_DETAILS[city_slug][product_index],
            note: 'Illustrative concept artwork. Final products and partners have not been selected.',
        };
        city_products[city_slug].push(box_product);
    }
}
export function productsForCity(city_slug: string) {
    if (city_products[city_slug])
        return city_products[city_slug];
    return city_products.chicago;
}
