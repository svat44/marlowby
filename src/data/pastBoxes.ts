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
  /** one plain sentence about the box, in the voice of someone who packed it */
  line: string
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
    line: 'A walking city, so most of this box fits in a coat pocket.',
    coords: '42.3601° N · 71.0589° W',
    accent: '#3d6ea5',
    items: ['Coffee roasted across the river in Somerville', 'Chowder seasoning: add clams, cream and a cold night', 'Saltwater taffy, heavy on the molasses mint', 'A Freedom Trail map with the bakeries marked'],
    photo: { file: 'boston', alt: 'Newbury Street in Boston: brick and brownstone buildings with shops at street level', author: 'King of Hearts', license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' }, source: 'https://commons.wikimedia.org/wiki/File:Newbury_Street_Boston_May_2018.jpg' },
  },
  {
    no: 'No. 002',
    month: 'February',
    city: 'New Orleans',
    line: 'Coffee, sugar and a little heat, with music any night of the week.',
    coords: '29.9511° N · 90.0715° W',
    accent: '#7b4fa0',
    items: ['Coffee with chicory, the way the city drinks it', 'Pecan pralines (it’s prah-leen here)', 'Hot sauce that’s more vinegar than fire', 'A list of where the music is on a Tuesday'],
    photo: { file: 'new-orleans', alt: 'Burgundy Street in the French Quarter of New Orleans: a pink house with green shutters and iron balconies', author: 'Diego Delso', license: { name: 'CC BY-SA 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/' }, source: 'https://commons.wikimedia.org/wiki/File:Burgundy_St,_French_Quarter,_New_Orleans,_USA2.jpg' },
  },
  {
    no: 'No. 003',
    month: 'March',
    city: 'Chicago',
    line: 'Snacks for the train and a map for the river.',
    coords: '41.8781° N · 87.6298° W',
    accent: '#c94f37',
    items: ['Caramel and cheddar popcorn, shaken together in the bag', 'Italian beef seasoning for a slow Sunday roast', 'A screen print of the L tracks', 'A river walk map that tells you which bridges lift'],
    photo: { file: 'chicago', alt: 'Chicago River at dusk, with illuminated glass towers and golden reflections on the water', author: 'Matthew T Rader', license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' }, source: 'https://commons.wikimedia.org/wiki/File:Chicago_at_Dusk.jpg' },
  },
  {
    no: 'No. 004',
    month: 'April',
    city: 'Austin',
    line: 'Mostly things to eat, plus one thing to hang on the wall.',
    coords: '30.2672° N · 97.7431° W',
    accent: '#c7771c',
    items: ['Brisket rub: salt, pepper, and not much else', 'Salsa roja from a family kitchen', 'A gig poster, pulled by hand', 'A walking guide to the east side'],
    photo: { file: 'austin', alt: 'Victorian brick and stone storefronts on Sixth Street in Austin', author: 'Kenneth C. Zirkel', license: { name: 'CC BY-SA 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/' }, source: 'https://commons.wikimedia.org/wiki/File:6th_Street_historic_district_Austin,_Texas.jpg' },
  },
  {
    no: 'No. 005',
    month: 'May',
    city: 'Seattle',
    line: 'Rain gear not included. Coffee is.',
    coords: '47.6062° N · 122.3321° W',
    accent: '#4a7a3a', // evergreen
    items: ['Coffee from a roaster smaller than the famous one', 'Alder-smoked salmon, ready to eat', 'A mug thrown on a wheel, a little lopsided', 'A waterfront map that starts at the market'],
    photo: { file: 'seattle', alt: 'The Public Market sign and clock at Pike Place Market in Seattle', author: 'Daniel Schwen', license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' }, source: 'https://commons.wikimedia.org/wiki/File:Pike_Place_Market_Seattle.jpg' },
  },
  {
    no: 'No. 006',
    month: 'June',
    city: 'Santa Fe',
    line: 'Green chile goes on everything here. Try it and see.',
    coords: '35.6870° N · 105.9378° W',
    accent: '#1f8a8a', // turquoise, clear of Chicago's red
    items: ['Roasted green chile, for eggs, burgers and everything else', 'Blue corn pancake mix', 'A hand-painted tile for a trivet or a wall', 'A Canyon Road gallery map'],
    photo: { file: 'santa-fe', alt: 'Adobe-style buildings along a street in downtown Santa Fe, with hills beyond', author: 'Daniel Schwen', license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' }, source: 'https://commons.wikimedia.org/wiki/File:Santa_Fe_downtown.jpg' },
  },
]
