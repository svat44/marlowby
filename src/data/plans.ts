/**
 * Sample subscription plans. Tier names, prices and contents are NOT decided by the team yet (see PRODUCT.md),
 * so every page that shows them must label them as sample plans.
 */
export type Plan = {
  id: 'taster' | 'explorer' | 'resident'
  name: string
  price: number // USD per month, sample only
  blurb: string
  includes: string[]
  bestValue?: boolean
  /** Why this plan is the recommendation: the difference, not just the badge. */
  why?: string
}

export const PLANS: Plan[] = [
  {
    id: 'taster',
    name: 'Taster',
    price: 29,
    blurb: 'A small first look at each month’s city.',
    includes: ['3 to 4 small local goods', 'A city guide card', 'Free U.S. shipping (planned)'],
  },
  {
    id: 'explorer',
    name: 'Explorer',
    price: 45,
    blurb: 'The full city box, with the people behind it.',
    includes: ['5 to 6 local goods', 'A cultural experience, like a recipe, playlist or walking map', 'Stories from the makers', 'Free U.S. shipping (planned)'],
    bestValue: true,
    why: 'Why it’s the best value: for $16 more than Taster it adds two or more goods, a cultural experience and the makers’ stories.',
  },
  {
    id: 'resident',
    name: 'Resident',
    price: 65,
    blurb: 'For people who want to live a little in every city.',
    includes: ['7 to 8 local goods, including one larger handmade piece', 'A cultural experience', 'Stories from the makers', 'Early look at next month’s city', 'Free U.S. shipping (planned)'],
  },
]

export const PLANS_NOTE = 'Sample plans for illustration. Final names and pricing are coming soon.'
