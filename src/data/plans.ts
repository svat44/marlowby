export type Plan = {
    id: 'taster' | 'explorer' | 'resident';
    name: string;
    price: number;
    blurb: string;
    includes: string[];
    bestValue?: boolean;
    why?: string;
};
export const PLANS: Plan[] = [
    {
        id: 'taster',
        name: 'Taster',
        price: 29,
        blurb: 'A small first look at each month’s city.',
        includes: ['3 to 4 small local goods', 'A city guide card', 'Free shipping in the U.S.'],
    },
    {
        id: 'explorer',
        name: 'Explorer',
        price: 45,
        blurb: 'The full city box, with the people behind it.',
        includes: ['5 to 6 local goods', 'A cultural experience, like a recipe, playlist or walking map', 'Stories from the makers', 'Free shipping in the U.S.'],
        bestValue: true,
        why: 'Why it’s the best value: for $16 more than Taster it adds two or more goods, a cultural experience and the makers’ stories.',
    },
    {
        id: 'resident',
        name: 'Resident',
        price: 65,
        blurb: 'For people who want to live a little in every city.',
        includes: ['7 to 8 local goods, including one larger handmade piece', 'A cultural experience', 'Stories from the makers', 'Early look at next month’s city', 'Free shipping in the U.S.'],
    },
];
export const PLANS_NOTE = 'Sample plans for illustration. Final names and pricing are coming soon.';
