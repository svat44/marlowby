import { PAST_BOXES, type PastBox } from '../../data/pastBoxes'
import { productsForCity, type CityProduct } from '../../data/cityProducts'

/**
 * The in-app city guides that a box code unlocks. Places are public landmarks, parks, streets and museums,
 * named for orientation only: Marlowby has no partnership with any of them. Coordinates are approximate.
 */

export type SpotKind = 'see' | 'walk' | 'park' | 'market' | 'listen' | 'ride' | 'shop'
export type When = 'morning' | 'afternoon' | 'evening'
export type Spot = { id: string; name: string; area: string; kind: SpotKind; when: When; lat: number; lon: number; text: string }
export type Question = { q: string; options: string[]; answer: number; why: string }
export type WaterLabel = { label: string; lat: number; lon: number }

export type Guide = {
  slug: string
  name: string
  state: string
  box: PastBox
  products: CityProduct[]
  intro: string
  facts: string[]
  spots: Spot[]
  water: WaterLabel[]
  /** for each of the four box items, the spot it goes best with (or null) */
  pairs: (string | null)[]
  quiz: Question[]
}

export const KIND_LABEL: Record<SpotKind, string> = {
  see: 'Landmark', walk: 'Walk', park: 'Park', market: 'Market', listen: 'Music', ride: 'Ride', shop: 'Browse',
}
export const KIND_GLYPH: Record<SpotKind, string> = {
  see: '★', walk: '↟', park: '♣', market: '◆', listen: '♪', ride: '⇄', shop: '●',
}
export const WHEN_LABEL: Record<When, string> = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' }

type Raw = Omit<Guide, 'slug' | 'name' | 'box' | 'products'>

const RAW: Record<string, Raw> = {
  boston: {
    state: 'MA',
    intro: 'A walking city, old and compact. Most of what this guide points to is a short stroll from the next thing.',
    facts: [
      'Boston Common was set aside in 1634, which makes it the oldest public park in the United States.',
      'The Boston Marathon, first run in 1897, is the oldest annual marathon in the world.',
      'The Freedom Trail is about 2.5 miles long and links 16 historic sites with a red line on the sidewalk.',
    ],
    spots: [
      { id: 'common', name: 'Boston Common', area: 'Downtown', kind: 'park', when: 'morning', lat: 42.355, lon: -71.0656, text: 'The oldest public park in the country. The Freedom Trail starts at the visitor center on Tremont Street.' },
      { id: 'acorn', name: 'Acorn Street', area: 'Beacon Hill', kind: 'walk', when: 'morning', lat: 42.3576, lon: -71.07, text: 'A narrow cobblestone lane of brick row houses. Walk it quietly: people live here.' },
      { id: 'library', name: 'Boston Public Library', area: 'Back Bay', kind: 'see', when: 'afternoon', lat: 42.3493, lon: -71.0781, text: 'Free to walk in. Find Bates Hall, the long reading room under a barrel-vaulted ceiling, then sit in the courtyard.' },
      { id: 'faneuil', name: 'Faneuil Hall and Quincy Market', area: 'Downtown', kind: 'market', when: 'afternoon', lat: 42.36, lon: -71.0568, text: 'A meeting hall since 1742, with a long food hall next door. Chowder is the classic order.' },
      { id: 'revere', name: 'Paul Revere House', area: 'North End', kind: 'see', when: 'afternoon', lat: 42.3637, lon: -71.0537, text: 'Built around 1680, the oldest house left in downtown Boston, in the city’s old Italian neighborhood.' },
      { id: 'harbor', name: 'Harborwalk at Long Wharf', area: 'Waterfront', kind: 'walk', when: 'evening', lat: 42.3602, lon: -71.0502, text: 'A public path along the water. Watch the ferries come in as the light goes.' },
      { id: 'fenway', name: 'Fenway Park', area: 'Fenway', kind: 'see', when: 'evening', lat: 42.3467, lon: -71.0972, text: 'Opened in 1912, the oldest major league ballpark still in use. Look for the Green Monster in left field.' },
    ],
    water: [
      { label: 'Boston Harbor', lat: 42.3555, lon: -71.043 },
      { label: 'Charles River', lat: 42.3585, lon: -71.0845 },
    ],
    pairs: ['common', 'faneuil', 'harbor', 'revere'],
    quiz: [
      { q: 'When was Boston Common set aside as public land?', options: ['1634', '1776', '1852'], answer: 0, why: 'It’s the oldest public park in the United States.' },
      { q: 'What marks the Freedom Trail on the sidewalk?', options: ['A red line', 'Blue footprints', 'Brass stars'], answer: 0, why: 'A line of red brick or paint links its 16 historic sites.' },
      { q: 'Fenway Park’s tall left-field wall is nicknamed…', options: ['The Green Monster', 'The Big Wall', 'Pesky’s Pole'], answer: 0, why: 'Pesky’s Pole is real too, but it’s the foul pole in right field.' },
      { q: 'Which neighborhood is home to the Paul Revere House?', options: ['North End', 'Back Bay', 'South Boston'], answer: 0, why: 'It sits on North Square, a stop on the Freedom Trail.' },
      { q: 'The Boston Marathon is run every year on…', options: ['Patriots’ Day', 'Memorial Day', 'Labor Day'], answer: 0, why: 'Patriots’ Day falls on the third Monday in April.' },
    ],
  },
  'new-orleans': {
    state: 'LA',
    intro: 'Coffee and sugar in the morning, a long lunch, and music once it gets dark. The Quarter is small enough to cross on foot.',
    facts: [
      'The St. Charles streetcar line has carried riders since 1835.',
      'Jazz grew up here in the early 1900s, out of brass bands, blues and ragtime.',
      'Coffee mixed with roasted chicory root caught on here in the 1800s and never left.',
    ],
    spots: [
      { id: 'jackson', name: 'Jackson Square', area: 'French Quarter', kind: 'park', when: 'morning', lat: 29.9574, lon: -90.0629, text: 'The old parade ground in front of St. Louis Cathedral. Artists hang their work on the iron fence most days.' },
      { id: 'market', name: 'French Market', area: 'French Quarter', kind: 'market', when: 'morning', lat: 29.9607, lon: -90.0575, text: 'A public market since 1791, with food stalls and a flea market on the river side of the Quarter.' },
      { id: 'streetcar', name: 'St. Charles streetcar', area: 'Canal Street', kind: 'ride', when: 'afternoon', lat: 29.9533, lon: -90.0705, text: 'Board near Canal Street and ride under the live oaks. The line has run since 1835.' },
      { id: 'garden', name: 'Garden District', area: 'Garden District', kind: 'walk', when: 'afternoon', lat: 29.9285, lon: -90.0845, text: 'Big 1800s houses behind iron fences, under live oaks. Get off the streetcar and wander a few blocks.' },
      { id: 'citypark', name: 'City Park', area: 'Mid-City', kind: 'park', when: 'afternoon', lat: 29.9865, lon: -90.0934, text: 'Live oaks that are hundreds of years old, and a free sculpture garden beside the art museum.' },
      { id: 'moonwalk', name: 'Moonwalk riverfront', area: 'French Quarter', kind: 'walk', when: 'evening', lat: 29.957, lon: -90.0613, text: 'A riverside promenade across from Jackson Square. Watch the boats on the Mississippi as the sun goes down.' },
      { id: 'frenchmen', name: 'Frenchmen Street', area: 'Marigny', kind: 'listen', when: 'evening', lat: 29.9643, lon: -90.0578, text: 'A few blocks of small music clubs, with jazz and brass spilling onto the sidewalk most nights.' },
    ],
    water: [{ label: 'Mississippi River', lat: 29.9515, lon: -90.0575 }],
    pairs: ['market', 'jackson', null, 'frenchmen'],
    quiz: [
      { q: 'Which river runs along the edge of the French Quarter?', options: ['The Mississippi', 'The Missouri', 'The Ohio'], answer: 0, why: 'The Quarter sits on a bend of the Mississippi, which is where the city’s “Crescent City” nickname comes from.' },
      { q: 'Since what year has the St. Charles streetcar line run?', options: ['1835', '1901', '1950'], answer: 0, why: 'It’s one of the oldest street railways in the world still running.' },
      { q: 'What’s roasted and added to coffee in a classic New Orleans cup?', options: ['Chicory root', 'Cocoa nibs', 'Cinnamon bark'], answer: 0, why: 'Chicory stretched coffee in the 1800s, and the taste stuck.' },
      { q: 'Which church faces Jackson Square?', options: ['St. Louis Cathedral', 'Trinity Church', 'Grace Cathedral'], answer: 0, why: 'Trinity Church is in Boston and Grace Cathedral is in San Francisco.' },
      { q: 'Mardi Gras is always the day before…', options: ['Ash Wednesday', 'Easter Sunday', 'Good Friday'], answer: 0, why: '“Fat Tuesday” is the last big feast before Lent begins.' },
    ],
  },
  chicago: {
    state: 'IL',
    intro: 'Architecture you have to look up at, a lake that acts like a sea, and trains that run above the street.',
    facts: [
      'In 1900, engineers reversed the Chicago River so it flows away from Lake Michigan.',
      'Cloud Gate is made of 168 stainless steel plates welded together and polished smooth.',
      'The first Ferris wheel was built for Chicago’s 1893 World’s Columbian Exposition.',
    ],
    spots: [
      { id: 'bean', name: 'Cloud Gate', area: 'Millennium Park', kind: 'see', when: 'morning', lat: 41.8827, lon: -87.6233, text: 'Anish Kapoor’s mirrored sculpture, called the Bean by almost everyone. Go early to have it nearly to yourself.' },
      { id: 'lincoln', name: 'Lincoln Park Zoo', area: 'Lincoln Park', kind: 'park', when: 'morning', lat: 41.9211, lon: -87.634, text: 'Founded in 1868, one of the oldest zoos in North America, and free to visit.' },
      { id: 'art', name: 'Art Institute of Chicago', area: 'The Loop', kind: 'see', when: 'afternoon', lat: 41.8796, lon: -87.6237, text: 'One of the largest art museums in the country. The bronze lions out front have guarded the steps since 1894.' },
      { id: 'loop', name: 'The L around the Loop', area: 'The Loop', kind: 'ride', when: 'afternoon', lat: 41.8857, lon: -87.6309, text: 'Ride the elevated trains around the ring of tracks that gave downtown its name.' },
      { id: 'pilsen', name: 'Pilsen murals', area: 'Pilsen', kind: 'walk', when: 'afternoon', lat: 41.8577, lon: -87.66, text: 'Bright murals along 18th Street. The National Museum of Mexican Art, a few blocks south, is free.' },
      { id: 'riverwalk', name: 'Chicago Riverwalk', area: 'The Loop', kind: 'walk', when: 'evening', lat: 41.8881, lon: -87.6264, text: 'A path along the river below street level, with boats, bridges and towers on every side.' },
      { id: 'pier', name: 'Navy Pier', area: 'Streeterville', kind: 'see', when: 'evening', lat: 41.8917, lon: -87.6086, text: 'A long pier into Lake Michigan with a Ferris wheel and a wide view back at the skyline.' },
    ],
    water: [{ label: 'Lake Michigan', lat: 41.902, lon: -87.6 }],
    pairs: ['loop', null, 'loop', 'riverwalk'],
    quiz: [
      { q: 'Which way does the Chicago River flow today?', options: ['Away from Lake Michigan', 'Into Lake Michigan', 'It barely moves'], answer: 0, why: 'Engineers reversed it in 1900 to keep sewage out of the city’s drinking water.' },
      { q: 'Cloud Gate’s nickname is…', options: ['The Bean', 'The Mirror', 'The Drop'], answer: 0, why: 'Its shape gave it the nickname before it was even finished.' },
      { q: 'Chicago’s elevated trains are called…', options: ['The L', 'The Metro', 'The T'], answer: 0, why: 'The T is Boston’s system.' },
      { q: 'The first Ferris wheel was built for which event?', options: ['The 1893 World’s Fair', 'The 1933 World’s Fair', 'The 1871 fire memorial'], answer: 0, why: 'George Ferris built it as Chicago’s answer to the Eiffel Tower.' },
      { q: 'What gets dyed green every year for St. Patrick’s Day?', options: ['The Chicago River', 'Buckingham Fountain', 'Lake Michigan'], answer: 0, why: 'The river has been dyed green for the holiday since 1962.' },
    ],
  },
  austin: {
    state: 'TX',
    intro: 'Warm evenings, a lake through the middle of downtown, and live music most nights of the week.',
    facts: [
      'Up to 1.5 million bats live under the Congress Avenue Bridge in summer, the largest urban bat colony in North America.',
      'The Texas State Capitol is taller than the U.S. Capitol in Washington.',
      'Barton Springs Pool is fed by underground springs and stays near 68°F all year.',
    ],
    spots: [
      { id: 'capitol', name: 'Texas State Capitol', area: 'Downtown', kind: 'see', when: 'morning', lat: 30.2747, lon: -97.7404, text: 'Free tours of a pink granite capitol that stands taller than the one in Washington.' },
      { id: 'trail', name: 'Lady Bird Lake trail', area: 'Downtown', kind: 'walk', when: 'morning', lat: 30.2648, lon: -97.7535, text: 'About ten miles of shaded trail around the lake, best walked early before the heat.' },
      { id: 'springs', name: 'Barton Springs Pool', area: 'Zilker', kind: 'park', when: 'afternoon', lat: 30.2639, lon: -97.7713, text: 'A spring-fed pool that stays around 68°F all year. Cold at first, perfect after a minute.' },
      { id: 'soco', name: 'South Congress Avenue', area: 'South Congress', kind: 'shop', when: 'afternoon', lat: 30.2496, lon: -97.7495, text: 'Shops, murals and a straight view up the avenue to the Capitol dome.' },
      { id: 'east', name: 'East Sixth Street', area: 'East Austin', kind: 'walk', when: 'afternoon', lat: 30.2637, lon: -97.728, text: 'Older storefronts, food trucks and murals east of the interstate. Good for a slow wander.' },
      { id: 'bats', name: 'Congress Avenue Bridge', area: 'Downtown', kind: 'see', when: 'evening', lat: 30.2614, lon: -97.7451, text: 'From spring to fall, watch the bats pour out from under the bridge at dusk.' },
      { id: 'redriver', name: 'Red River Cultural District', area: 'Downtown', kind: 'listen', when: 'evening', lat: 30.268, lon: -97.7362, text: 'A few blocks of small venues in the self-declared Live Music Capital of the World.' },
    ],
    water: [{ label: 'Lady Bird Lake', lat: 30.2596, lon: -97.7585 }],
    pairs: [null, 'east', 'redriver', 'east'],
    quiz: [
      { q: 'What flies out from under the Congress Avenue Bridge on summer evenings?', options: ['Bats', 'Swallows', 'Monarch butterflies'], answer: 0, why: 'Mexican free-tailed bats, up to 1.5 million of them.' },
      { q: 'Austin calls itself the Live Music Capital of the…', options: ['World', 'South', 'Universe'], answer: 0, why: 'The city adopted the slogan in 1991.' },
      { q: 'The Texas State Capitol is taller than…', options: ['The U.S. Capitol', 'The Empire State Building', 'The Washington Monument'], answer: 0, why: 'It beats the U.S. Capitol by about 14 feet.' },
      { q: 'About what temperature is Barton Springs Pool all year?', options: ['68°F', '50°F', '85°F'], answer: 0, why: 'Underground springs keep it steady, summer and winter.' },
      { q: 'Which lake runs through downtown Austin?', options: ['Lady Bird Lake', 'Lake Travis', 'Lake Austin'], answer: 0, why: 'It’s a dammed stretch of the Colorado River, named for Lady Bird Johnson.' },
    ],
  },
  seattle: {
    state: 'WA',
    intro: 'Water on every side, ferries for commuting, and a mountain that shows itself when the clouds lift.',
    facts: [
      'Pike Place Market opened in 1907 and is one of the oldest continuously running public markets in the country.',
      'The Space Needle was built for the 1962 World’s Fair.',
      'Washington State Ferries runs the largest ferry system in the United States.',
    ],
    spots: [
      { id: 'pike', name: 'Pike Place Market', area: 'Downtown', kind: 'market', when: 'morning', lat: 47.6097, lon: -122.3422, text: 'A public market since 1907. Watch the fish counters, then wander the lower levels.' },
      { id: 'locks', name: 'Ballard Locks', area: 'Ballard', kind: 'see', when: 'morning', lat: 47.6655, lon: -122.3972, text: 'Boats rise and fall between the Sound and the lakes. In summer, salmon climb the fish ladder.' },
      { id: 'needle', name: 'Space Needle', area: 'Seattle Center', kind: 'see', when: 'afternoon', lat: 47.6205, lon: -122.3493, text: 'Built for the 1962 World’s Fair, 605 feet tall, with the city spread out below.' },
      { id: 'gasworks', name: 'Gas Works Park', area: 'Wallingford', kind: 'park', when: 'afternoon', lat: 47.6456, lon: -122.3344, text: 'Old gas plant towers turned into a park on Lake Union. Climb the hill to fly a kite.' },
      { id: 'troll', name: 'Fremont Troll', area: 'Fremont', kind: 'see', when: 'afternoon', lat: 47.651, lon: -122.3473, text: 'A huge concrete troll under the Aurora Bridge, crushing a real Volkswagen Beetle.' },
      { id: 'ferry', name: 'Ferry from Colman Dock', area: 'Waterfront', kind: 'ride', when: 'evening', lat: 47.6025, lon: -122.3384, text: 'Ride across Elliott Bay to Bainbridge Island and back for the skyline at sunset.' },
      { id: 'kerry', name: 'Kerry Park', area: 'Queen Anne', kind: 'park', when: 'evening', lat: 47.6295, lon: -122.3599, text: 'The postcard view: the Needle, downtown and, on clear days, Mount Rainier.' },
    ],
    water: [
      { label: 'Elliott Bay', lat: 47.6035, lon: -122.3575 },
      { label: 'Lake Union', lat: 47.6375, lon: -122.337 },
    ],
    pairs: [null, 'pike', null, 'ferry'],
    quiz: [
      { q: 'What event was the Space Needle built for?', options: ['The 1962 World’s Fair', 'The 1909 Exposition', 'The 1990 Goodwill Games'], answer: 0, why: 'It was finished in about a year, just in time for the fair.' },
      { q: 'What is the Fremont Troll holding?', options: ['A Volkswagen Beetle', 'A salmon', 'A coffee cup'], answer: 0, why: 'A real car, cast into the concrete.' },
      { q: 'Which mountain can you see from Kerry Park on a clear day?', options: ['Mount Rainier', 'Mount Hood', 'Mount Whitney'], answer: 0, why: 'Rainier is about 60 miles away and over 14,000 feet tall.' },
      { q: 'Pike Place Market opened in…', options: ['1907', '1962', '1889'], answer: 0, why: '1889 is the year of the Great Seattle Fire, and 1962 is the World’s Fair.' },
      { q: 'At the Ballard Locks, what climbs the fish ladder in summer?', options: ['Salmon', 'Trout', 'Sturgeon'], answer: 0, why: 'Salmon heading back upstream to spawn.' },
    ],
  },
  'santa-fe': {
    state: 'NM',
    intro: 'Adobe walls, high desert light and green chile on almost everything. Bring water: the air is thin and dry.',
    facts: [
      'Founded around 1610, Santa Fe is the oldest state capital city in the United States.',
      'At about 7,000 feet, it’s also the highest state capital.',
      'The Palace of the Governors, on the Plaza, is often called the oldest continuously used public building in the country.',
    ],
    spots: [
      { id: 'plaza', name: 'Santa Fe Plaza', area: 'Downtown', kind: 'park', when: 'morning', lat: 35.6873, lon: -105.9378, text: 'The center of the city since the 1600s. Native artists sell jewelry and pottery under the portal of the Palace of the Governors.' },
      { id: 'railyard', name: 'Santa Fe Railyard', area: 'Railyard', kind: 'market', when: 'morning', lat: 35.6834, lon: -105.9469, text: 'Home of the Santa Fe Farmers’ Market. In late summer, follow the smell of roasting green chile.' },
      { id: 'sanmiguel', name: 'San Miguel Chapel', area: 'Barrio de Analco', kind: 'see', when: 'morning', lat: 35.6836, lon: -105.9376, text: 'Often called the oldest church in the continental United States, first built in the early 1600s.' },
      { id: 'canyon', name: 'Canyon Road', area: 'Canyon Road', kind: 'shop', when: 'afternoon', lat: 35.6815, lon: -105.9285, text: 'About half a mile of galleries in old adobe buildings. Walk up one side and down the other.' },
      { id: 'okeeffe', name: 'Georgia O’Keeffe Museum', area: 'Downtown', kind: 'see', when: 'afternoon', lat: 35.6887, lon: -105.9413, text: 'Devoted to the painter who made northern New Mexico’s landscapes famous.' },
      { id: 'museumhill', name: 'Museum Hill', area: 'Museum Hill', kind: 'see', when: 'afternoon', lat: 35.664, lon: -105.924, text: 'Four museums around one plaza, including the Museum of International Folk Art.' },
      { id: 'cross', name: 'Cross of the Martyrs', area: 'Fort Marcy', kind: 'walk', when: 'evening', lat: 35.6905, lon: -105.9343, text: 'A short climb to a hilltop cross with a wide view of the city and the mountains at sunset.' },
    ],
    water: [],
    pairs: ['railyard', null, 'museumhill', 'canyon'],
    quiz: [
      { q: 'Santa Fe is the oldest what in the United States?', options: ['State capital city', 'Seaport', 'University town'], answer: 0, why: 'It was founded around 1610, before the Pilgrims reached Plymouth.' },
      { q: 'About how high above sea level is Santa Fe?', options: ['7,000 feet', '1,000 feet', '12,000 feet'], answer: 0, why: 'That makes it the highest state capital in the country.' },
      { q: 'What’s famous about the staircase in Loretto Chapel?', options: ['It has no center support', 'It’s made of glass', 'It has 1,000 steps'], answer: 0, why: 'It makes two full turns with no visible support down the middle.' },
      { q: 'What gets roasted in big tumbling drums in late summer?', options: ['Green chile', 'Coffee beans', 'Pinto beans'], answer: 0, why: 'Chile roasting season runs roughly August into September.' },
      { q: 'What is Canyon Road known for?', options: ['Art galleries', 'Ski runs', 'Hot springs'], answer: 0, why: 'Over a hundred galleries line about half a mile of road.' },
    ],
  },
}

export const GUIDES: Guide[] = PAST_BOXES.map((box) => {
  const slug = box.photo.file
  return { slug, name: box.city, box, products: productsForCity(slug), ...RAW[slug] }
})

export const guideFor = (slug: string | undefined) => GUIDES.find((g) => g.slug === slug)

/** Every quiz question with its city, for the daily question on Home. */
export const QUESTION_POOL = GUIDES.flatMap((g) => g.quiz.map((q) => ({ ...q, city: g.name, slug: g.slug })))

/** Box codes in the demo are `<CITY>-DEMO`, e.g. CHICAGO-DEMO or NEW-ORLEANS-DEMO, as seeded by the demo API. */
export const demoCode = (slug: string) => `${slug.toUpperCase()}-DEMO`

export const photo = (slug: string, size: 480 | 960 | 1600 = 960) => `/media/cities/${slug}-${size}.webp`
export const photoSet = (slug: string) => `/media/cities/${slug}-480.webp 480w, /media/cities/${slug}-960.webp 960w, /media/cities/${slug}-1600.webp 1600w`

/** A box item's name inside a sentence: "the Boston coffee", "the pecan pralines", "the L print". */
const PROPER_FIRST = ['Boston', 'Seattle', 'Freedom', 'Riverwalk']
export function itemPhrase(name: string) {
  if (/^The\s/.test(name)) return `the ${name.slice(4)}`
  const first = name.split(' ')[0]
  return `the ${PROPER_FIRST.includes(first) ? name : name.charAt(0).toLowerCase() + name.slice(1)}`
}
