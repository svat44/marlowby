/**
 * A simplified outline of the lower 48 states, traced by hand as longitude and latitude points (west is negative)
 * along the coasts, the Canadian border, the U.S. shores of the Great Lakes and the Mexican border. About 150
 * points: detailed enough to read as the real map at sidebar size, small enough to ship inline. No map data was
 * downloaded, so there is nothing to credit.
 *
 * `albers` projects a point the way most U.S. maps are drawn (Albers equal-area conic, standard parallels 29.5°
 * and 45.5° N, centred on 96° W), so the cities sit where people expect them.
 */
export const LOWER_48: [number, number][] = [
  // Washington coast, then the Strait of Juan de Fuca to the border
  [-124.7, 48.38], [-123.2, 48.15], [-122.75, 48.99],
  // the 49th parallel
  [-117, 49], [-110, 49], [-104, 49], [-97.2, 49], [-95.15, 49],
  // Lake of the Woods and the Rainy River
  [-95.15, 49.38], [-94.8, 49.3], [-94.6, 48.72], [-93.0, 48.62], [-92.0, 48.32], [-90.8, 48.1], [-89.6, 48.0],
  // Lake Superior's south shore
  [-92.1, 46.75], [-91.0, 46.85], [-90.4, 46.57], [-89.0, 46.85], [-88.2, 47.45], [-87.6, 46.5], [-86.5, 46.42],
  [-85.0, 46.75], [-84.6, 46.45], [-84.35, 46.5], [-83.9, 46.05],
  // the Upper Peninsula's Lake Michigan shore, Green Bay and down to Chicago
  [-84.7, 45.88], [-85.6, 45.98], [-86.6, 45.82], [-87.0, 45.75], [-87.6, 45.1], [-88.0, 44.55], [-87.5, 44.85],
  [-87.0, 45.25], [-87.7, 44.2], [-87.9, 43.05], [-87.8, 42.4], [-87.6, 41.9], [-87.1, 41.62],
  // Michigan's lower peninsula, up the lake and down Lake Huron
  [-86.5, 42.1], [-86.2, 43.0], [-86.5, 44.0], [-86.0, 44.9], [-85.5, 45.2], [-84.75, 45.78], [-83.4, 45.1],
  [-83.3, 44.3], [-83.9, 43.9], [-83.4, 43.9], [-82.6, 44.0], [-82.4, 43.0], [-83.1, 42.3],
  // Lake Erie and Lake Ontario
  [-83.5, 41.7], [-82.7, 41.45], [-81.7, 41.5], [-80.1, 42.15], [-78.9, 42.9], [-79.05, 43.3], [-77.6, 43.25],
  [-76.5, 43.45], [-76.2, 44.0],
  // the St. Lawrence and the 45th parallel
  [-75.3, 44.9], [-74.7, 45.0], [-71.5, 45.0],
  // Maine's border with Quebec and New Brunswick
  [-70.8, 45.4], [-70.3, 46.0], [-70.0, 46.7], [-69.2, 47.45], [-68.3, 47.35], [-67.8, 47.07], [-67.8, 45.7],
  [-67.4, 45.2], [-67.0, 44.9],
  // New England coast and Cape Cod
  [-68.0, 44.4], [-69.0, 44.0], [-70.2, 43.6], [-70.7, 43.05], [-70.6, 42.65], [-71.0, 42.35], [-70.5, 41.8],
  [-70.0, 42.05], [-69.95, 41.68], [-70.4, 41.62], [-70.9, 41.52], [-71.4, 41.45], [-72.5, 41.27], [-73.6, 41.0],
  // New York, New Jersey and Delmarva
  [-74.0, 40.6], [-74.0, 40.4], [-74.1, 39.75], [-74.95, 38.93], [-75.1, 38.45], [-75.4, 37.9], [-75.95, 37.12],
  // the Carolinas, Georgia and Florida's Atlantic side
  [-75.95, 36.85], [-75.5, 35.8], [-75.5, 35.22], [-76.5, 34.65], [-77.9, 33.85], [-79.2, 33.2], [-79.9, 32.75],
  [-81.0, 32.0], [-81.4, 30.4], [-81.2, 29.4], [-80.6, 28.4], [-80.05, 26.7], [-80.15, 25.75], [-80.4, 25.2],
  // round the tip and up the Gulf side
  [-81.1, 25.15], [-81.75, 26.1], [-82.7, 27.6], [-82.8, 28.6], [-83.0, 29.1], [-84.0, 30.05], [-85.0, 29.62],
  [-85.7, 30.1], [-87.2, 30.35], [-88.0, 30.25], [-88.9, 30.4], [-89.6, 30.2],
  // the Mississippi delta and the Louisiana and Texas coast
  [-89.4, 29.25], [-89.2, 29.0], [-90.1, 29.1], [-91.3, 29.3], [-92.3, 29.55], [-93.8, 29.7], [-94.8, 29.3],
  [-95.9, 28.6], [-97.2, 27.7], [-97.4, 26.0],
  // the Rio Grande to El Paso
  [-98.2, 26.1], [-99.1, 26.4], [-99.5, 27.5], [-100.3, 28.3], [-101.0, 29.4], [-102.5, 29.8], [-103.2, 29.0],
  [-104.4, 29.6], [-105.0, 30.6], [-106.5, 31.8],
  // the land border west to the Pacific
  [-108.2, 31.8], [-108.2, 31.33], [-111.07, 31.33], [-114.8, 32.5], [-114.7, 32.72], [-117.1, 32.55],
  // the Pacific coast north
  [-118.4, 33.75], [-118.5, 34.0], [-119.5, 34.4], [-120.6, 34.55], [-120.65, 35.2], [-121.9, 36.3], [-121.9, 36.6],
  [-122.5, 37.8], [-123.0, 38.0], [-123.7, 38.95], [-124.4, 40.4], [-124.1, 41.0], [-124.2, 42.0], [-124.55, 42.84],
  [-124.1, 44.0], [-124.0, 45.0], [-123.95, 46.2], [-124.1, 46.9],
]

const rad = Math.PI / 180
const PHI1 = 29.5 * rad
const PHI2 = 45.5 * rad
const PHI0 = 37.5 * rad
const LAMBDA0 = -96 * rad
const N = (Math.sin(PHI1) + Math.sin(PHI2)) / 2
const C = Math.cos(PHI1) ** 2 + 2 * N * Math.sin(PHI1)
const RHO0 = Math.sqrt(C - 2 * N * Math.sin(PHI0)) / N

/** Albers equal-area conic for the lower 48: [lon, lat] in degrees to [x, y] with y pointing down, as SVG wants. */
export function albers(lon: number, lat: number): [number, number] {
  const rho = Math.sqrt(C - 2 * N * Math.sin(lat * rad)) / N
  const theta = N * (lon * rad - LAMBDA0)
  return [rho * Math.sin(theta), -(RHO0 - rho * Math.cos(theta))]
}
