/** Native-resolution variants. Destinations without a larger original keep 1600px. */
const HD_WIDTHS: Record<string, number> = { chicago: 3200, boston: 3200, 'new-orleans': 3200, seattle: 3200, austin: 2000, 'santa-fe': 3200 }
export const cityImage = (file: string) => `/media/cities/${file}-${HD_WIDTHS[file] ? 'hd' : '1600'}.webp`
export const citySrcSet = (file: string) => [480, 960, 1600].map(w => `/media/cities/${file}-${w}.webp ${w}w`).concat(HD_WIDTHS[file] ? [`/media/cities/${file}-hd.webp ${HD_WIDTHS[file]}w`] : []).join(', ')
