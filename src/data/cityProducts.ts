import { PAST_BOXES } from './pastBoxes'
import { CITY_ITEM_DETAILS } from './cityItemDetails'

export type CityProduct = { id: string; name: string; label: string; image: string; rotation: number; detail: string; note: string }
const labels: Record<string, string[]> = {
  chicago: ['Popcorn mix', 'Beef seasoning', 'The L print', 'Riverwalk map'],
  boston: ['Boston coffee', 'Chowder seasoning', 'Saltwater taffy', 'Freedom Trail map'],
  'new-orleans': ['Chicory coffee', 'Pecan pralines', 'Hot sauce', 'Music guide'],
  austin: ['Brisket rub', 'Salsa roja', 'Gig poster', 'Walking guide'],
  seattle: ['Seattle coffee', 'Smoked salmon', 'Ceramic mug', 'Waterfront map'],
  'santa-fe': ['Green chile', 'Pancake mix', 'Painted tile', 'Gallery map'],
}
export const cityFromSlug = (slug: string | null) => PAST_BOXES.find(city => city.photo.file === slug) ?? PAST_BOXES[2]
const products: Record<string, CityProduct[]> = Object.fromEntries(PAST_BOXES.map(city => [city.photo.file,
  labels[city.photo.file].map((label, i) => ({
    id: `${city.photo.file}-${i + 1}`, name: label, label,
    image: `/media/products/${city.photo.file}-${i + 1}.webp`, rotation: [-12, 8, -7, 15][i],
    detail: CITY_ITEM_DETAILS[city.photo.file][i],
    note: 'Illustrative concept artwork. Final products and partners have not been selected.',
  })),
]))
export const productsForCity = (slug: string) => products[slug] ?? products.chicago
