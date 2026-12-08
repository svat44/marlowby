/** Concept artwork, not photographs of products offered for sale. */
export const UNBOXING_ITEMS = [
  {
    id: 'coffee', name: 'A Taste of the City', label: 'Coffee', image: 'coffee', rotation: -12,
    detail: 'A small-batch roast to turn an ordinary morning into your first stop in Chicago.',
    note: 'Illustrative coffee packaging. No roaster or final product has been selected.',
  },
  {
    id: 'cup', name: 'Something to Keep', label: 'Ceramics', image: 'cup', rotation: 9,
    detail: 'A handmade-feeling ceramic cup. The kind of find you keep long after the trip is over.',
    note: 'Illustrative ceramic piece. This is a sample of the kinds of goods a box could include.',
  },
  {
    id: 'map', name: 'A Different Way to Explore', label: 'City guide', image: 'map', rotation: 16,
    detail: 'Follow the river, take the long way, and find a new favorite corner. A little guide with a lot to discover.',
    note: 'Illustrative Chicago map, not a navigation resource or a confirmed box inclusion.',
  },
] as const
