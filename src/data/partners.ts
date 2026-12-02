export type Partner = {
  city: string
  kind: string
  makes: string
  inBox: string
}

export const PARTNERS_NOTE = 'Sample partner profiles for illustration. Real partners will be named once they confirm.'

// Sample profiles only. Each entry describes a kind of business, not a real one.
export const PARTNERS: Partner[] = [
  {
    city: 'Boston',
    kind: 'A family bakery',
    makes: 'Hand-shaped breads and pastries, baked in small batches each morning.',
    inBox: 'Hand-shaped sourdough loaf',
  },
  {
    city: 'Boston',
    kind: 'An independent coffee roaster',
    makes: 'Roasts coffee beans in small batches and sells them whole or ground.',
    inBox: 'Locally roasted coffee',
  },
  {
    city: 'Boston',
    kind: 'A letterpress studio',
    makes: 'Prints greeting cards and small editions on a hand-fed letterpress.',
    inBox: 'Letterpress note cards',
  },
  {
    city: 'New Orleans',
    kind: 'A hot sauce kitchen',
    makes: 'Cooks and bottles hot sauce in small batches from locally sourced peppers.',
    inBox: 'Small-batch hot sauce',
  },
  {
    city: 'New Orleans',
    kind: 'A candy shop',
    makes: 'Makes pralines and other confections by hand, one batch at a time.',
    inBox: 'Hand-made pralines',
  },
  {
    city: 'New Orleans',
    kind: 'A small-batch spice blender',
    makes: 'Blends seasoning mixes for gumbo, jambalaya and everyday cooking.',
    inBox: 'Gumbo spice blend',
  },
  {
    city: 'Chicago',
    kind: 'A ceramics studio',
    makes: 'Throws and glazes mugs and bowls by hand in a shared studio.',
    inBox: 'Hand-thrown ceramic mug',
  },
  {
    city: 'Chicago',
    kind: 'A neighborhood print shop',
    makes: 'Prints posters and stationery for neighborhood events and local shops.',
    inBox: 'Screen-printed postcard',
  },
  {
    city: 'Chicago',
    kind: 'A local farm stand',
    makes: 'Sells vegetables and eggs grown on nearby farms, by season.',
    inBox: 'Seasonal produce',
  },
]
