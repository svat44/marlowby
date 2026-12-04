/**
 * Sample past boxes for the archive page. Contents are generic on purpose: they describe kinds of local goods,
 * not named businesses, until the team confirms real partners (see PRODUCT.md).
 *
 * `photo` is a street photo of the city from Wikimedia Commons (files in public/media/cities/, made by
 * scripts/process-city-photos.mjs; credits in docs/CREDITS.md). Its credit is shown wherever the photo is.
 *
 * `art` is the slot for each city's Blender render of its symbol. Drop the file in public/media/cities/ and set the
 * path here (for example '/media/cities/boston.webp'). Until then the card shows a Marlowby box in the city's colours.
 */
export type PastBox = {
  no: string
  month: string
  city: string
  coords: string
  accent: string
  items: [string, string, string, string]
  photo: CityPhoto
  art?: string
}

export type CityPhoto = {
  /** file stem in public/media/cities/: {file}-480.webp, -960.webp and -1600.webp */
  file: string
  alt: string
  author: string
  license: { name: string; url: string }
  source: string
}

export const PAST_BOXES: PastBox[] = [
  {
    no: 'No. 001',
    month: 'January',
    city: 'Boston',
    coords: '42.3601° N · 71.0589° W',
    accent: '#3d6ea5',
    items: ['Locally roasted coffee', 'A small-batch chowder seasoning', 'Saltwater taffy from a candy shop', 'A Freedom Trail walking map'],
    photo: { file: 'boston', alt: 'Newbury Street in Boston: brick and brownstone buildings with shops at street level', author: 'King of Hearts', license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' }, source: 'https://commons.wikimedia.org/wiki/File:Newbury_Street_Boston_May_2018.jpg' },
  },
  {
    no: 'No. 002',
    month: 'February',
    city: 'New Orleans',
    coords: '29.9511° N · 90.0715° W',
    accent: '#7b4fa0',
    items: ['A coffee and chicory blend', 'Pralines from a neighborhood sweet shop', 'A hot sauce made in the city', 'A live music guide'],
    photo: { file: 'new-orleans', alt: 'Burgundy Street in the French Quarter of New Orleans: a pink house with green shutters and iron balconies', author: 'Diego Delso', license: { name: 'CC BY-SA 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/' }, source: 'https://commons.wikimedia.org/wiki/File:Burgundy_St,_French_Quarter,_New_Orleans,_USA2.jpg' },
  },
  {
    no: 'No. 003',
    month: 'March',
    city: 'Chicago',
    coords: '41.8781° N · 87.6298° W',
    accent: '#c94f37',
    items: ['A caramel and cheese popcorn mix', 'An Italian beef spice rub', 'A print from a local artist', 'An architecture walking map'],
    photo: { file: 'chicago', alt: 'A red steel bridge over the Chicago River, with downtown towers behind it', author: 'Daniel Schwen', license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' }, source: 'https://commons.wikimedia.org/wiki/File:Chicago_River_bridges.jpg' },
  },
  {
    no: 'No. 004',
    month: 'April',
    city: 'Austin',
    coords: '30.2672° N · 97.7431° W',
    accent: '#c7771c',
    items: ['A small-batch barbecue rub', 'Salsa from a local kitchen', 'A gig poster from a printmaker', 'A neighborhood guide'],
    photo: { file: 'austin', alt: 'Victorian brick and stone storefronts on Sixth Street in Austin', author: 'Kenneth C. Zirkel', license: { name: 'CC BY-SA 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/' }, source: 'https://commons.wikimedia.org/wiki/File:6th_Street_historic_district_Austin,_Texas.jpg' },
  },
  {
    no: 'No. 005',
    month: 'May',
    city: 'Seattle',
    coords: '47.6062° N · 122.3321° W',
    accent: '#4a7a3a', // evergreen
    items: ['Coffee from a local roaster', 'Smoked salmon from a smokehouse', 'A handmade ceramic mug', 'A waterfront walking map'],
    photo: { file: 'seattle', alt: 'The Public Market sign and clock at Pike Place Market in Seattle', author: 'Daniel Schwen', license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' }, source: 'https://commons.wikimedia.org/wiki/File:Pike_Place_Market_Seattle.jpg' },
  },
  {
    no: 'No. 006',
    month: 'June',
    city: 'Santa Fe',
    coords: '35.6870° N · 105.9378° W',
    accent: '#1f8a8a', // turquoise, clear of Chicago's red
    items: ['Roasted green chile', 'A blue corn baking mix', 'A hand-painted tile', 'A gallery walk guide'],
    photo: { file: 'santa-fe', alt: 'Adobe-style buildings along a street in downtown Santa Fe, with hills beyond', author: 'Daniel Schwen', license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' }, source: 'https://commons.wikimedia.org/wiki/File:Santa_Fe_downtown.jpg' },
  },
]
