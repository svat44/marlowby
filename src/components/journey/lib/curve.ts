/* Kept free of three.js, so the homepage can use the story's timing without loading any 3D code. */

/**
 * A smooth curve through [input, output] pairs that never runs backwards or overshoots (Fritsch-Carlson).
 * `ends` is how steeply it leaves the first pair and arrives at the last, as a share of the end steps.
 */
export function through(keys: [number, number][], ends: [number, number] = [0, 0]) {
  const steps = keys.slice(1).map(([x, y], i) => (y - keys[i][1]) / (x - keys[i][0]))
  const slopes = keys.map((_, i) => {
    if (i === 0) return steps[0] * ends[0]
    if (i === keys.length - 1) return steps[i - 1] * ends[1]
    const a = steps[i - 1]
    const b = steps[i]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  return (x: number) => {
    if (x <= keys[0][0]) return keys[0][1]
    if (x >= keys[keys.length - 1][0]) return keys[keys.length - 1][1]
    const i = keys.findIndex(([k]) => k > x) - 1
    const [x0, y0] = keys[i]
    const [x1, y1] = keys[i + 1]
    const h = x1 - x0
    const u = (x - x0) / h
    return (
      y0 * (1 + 2 * u) * (1 - u) ** 2 + slopes[i] * h * u * (1 - u) ** 2 +
      y1 * u * u * (3 - 2 * u) + slopes[i + 1] * h * u * u * (u - 1)
    )
  }
}
