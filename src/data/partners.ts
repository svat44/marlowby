export type Partner = {
    city: string;
    kind: string;
    makes: string;
    inBox: string;
};
export const PARTNERS_NOTE = 'Sample partner profiles for illustration. Real partners will be named once they confirm.';
export const PARTNERS: Partner[] = [
    {
        city: 'Boston',
        kind: 'A family bakery',
        makes: 'Sourdough and morning buns, shaped by hand before the shop opens.',
        inBox: 'Hand-shaped sourdough loaf',
    },
    {
        city: 'Boston',
        kind: 'An independent coffee roaster',
        makes: 'Roasts a few origins at a time in a back room, and sells beans whole or ground.',
        inBox: 'Locally roasted coffee',
    },
    {
        city: 'Boston',
        kind: 'A letterpress studio',
        makes: 'Prints cards on a hand-fed press older than anyone who works there.',
        inBox: 'Letterpress note cards',
    },
    {
        city: 'Boston',
        kind: 'A candy counter',
        makes: 'Pulls saltwater taffy on a machine you can watch through the window.',
        inBox: 'Saltwater taffy',
    },
    {
        city: 'New Orleans',
        kind: 'A hot sauce kitchen',
        makes: 'Ferments peppers from nearby farms and bottles the sauce by hand.',
        inBox: 'Small-batch hot sauce',
    },
    {
        city: 'New Orleans',
        kind: 'A candy shop',
        makes: 'Cooks pralines in copper pots and sells them still a little warm.',
        inBox: 'Hand-made pralines',
    },
    {
        city: 'Chicago',
        kind: 'A ceramics studio',
        makes: 'Throws mugs and bowls in a shared studio, so no two come out the same.',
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
];
