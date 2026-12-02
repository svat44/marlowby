/**
 * Sample past boxes for the archive page. Contents are generic on purpose: they describe kinds of local goods,
 * not named businesses, until the team confirms real partners (see PRODUCT.md).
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
  art?: string
}

export const PAST_BOXES: PastBox[] = [
  {
    no: 'No. 001',
    month: 'January',
    city: 'Boston',
    coords: '42.3601° N · 71.0589° W',
    accent: '#3d6ea5',
    items: ['Locally roasted coffee', 'A small-batch chowder seasoning', 'Saltwater taffy from a candy shop', 'A Freedom Trail walking map'],
  },
  {
    no: 'No. 002',
    month: 'February',
    city: 'New Orleans',
    coords: '29.9511° N · 90.0715° W',
    accent: '#7b4fa0',
    items: ['A coffee and chicory blend', 'Pralines from a neighborhood sweet shop', 'A hot sauce made in the city', 'A live music guide'],
  },
  {
    no: 'No. 003',
    month: 'March',
    city: 'Chicago',
    coords: '41.8781° N · 87.6298° W',
    accent: '#c94f37',
    items: ['A caramel and cheese popcorn mix', 'An Italian beef spice rub', 'A print from a local artist', 'An architecture walking map'],
  },
  {
    no: 'No. 004',
    month: 'April',
    city: 'Austin',
    coords: '30.2672° N · 97.7431° W',
    accent: '#c7771c',
    items: ['A small-batch barbecue rub', 'Salsa from a local kitchen', 'A gig poster from a printmaker', 'A neighborhood guide'],
  },
  {
    no: 'No. 005',
    month: 'May',
    city: 'Seattle',
    coords: '47.6062° N · 122.3321° W',
    accent: '#4a7a3a', // evergreen
    items: ['Coffee from a local roaster', 'Smoked salmon from a smokehouse', 'A handmade ceramic mug', 'A waterfront walking map'],
  },
  {
    no: 'No. 006',
    month: 'June',
    city: 'Santa Fe',
    coords: '35.6870° N · 105.9378° W',
    accent: '#1f8a8a', // turquoise, clear of Chicago's red
    items: ['Roasted green chile', 'A blue corn baking mix', 'A hand-painted tile', 'A gallery walk guide'],
  },
]
