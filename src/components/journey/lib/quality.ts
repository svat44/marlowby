/*
 * How much the homepage story asks of the device. Phones and modest laptops get a lighter picture
 * (fewer effects, no live shadows, less grass), so the story stays smooth everywhere.
 * Add ?quality=low|medium|high to the address to try a level by hand.
 */

export type Level = 'low' | 'medium' | 'high'

export type Quality = {
  level: Level
  /** Highest pixel ratio the canvas draws at. */
  dpr: number
  /** Smoothing samples on the main picture (0 = none). */
  msaa: number
  bloom: boolean
  /** Lens streaks and sun rays in the final grade. */
  flare: boolean
  shadows: boolean
  shadowSize: number
  /** Share of grass blades and leaf cards to draw. */
  grass: number
  foliage: number
}

const LEVELS: Record<Level, Quality> = {
  high: { level: 'high', dpr: 1.4, msaa: 2, bloom: true, flare: true, shadows: true, shadowSize: 1536, grass: 1, foliage: 1 },
  medium: { level: 'medium', dpr: 1.15, msaa: 0, bloom: true, flare: false, shadows: true, shadowSize: 1024, grass: 0.35, foliage: 0.6 },
  low: { level: 'low', dpr: 1, msaa: 0, bloom: false, flare: false, shadows: false, shadowSize: 512, grass: 0, foliage: 0.3 },
}

function gpuName() {
  try {
    const gl = new OffscreenCanvas(1, 1).getContext('webgl')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    const name = info ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return name.toLowerCase()
  } catch {
    return ''
  }
}

function pick(): Level {
  // the background thread that draws the homepage's room is told the page's level (see setLevel)
  if (typeof document === 'undefined') return 'medium'
  const asked = new URLSearchParams(window.location.search).get('quality')
  if (asked === 'low' || asked === 'medium' || asked === 'high') return asked
  const touch = window.matchMedia('(pointer: coarse)').matches
  const small = Math.min(window.screen.width, window.screen.height) < 600
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  const cores = navigator.hardwareConcurrency || 4
  const gpu = gpuName()
  const software = /swiftshader|llvmpipe|software|basic render/.test(gpu)
  if (software || (touch && small) || memory <= 3 || cores <= 2) return 'low'
  // tablets, integrated graphics and modest machines
  const modest = touch || /intel|mali|adreno|powervr|apple gpu|videocore/.test(gpu) || memory <= 4 || cores <= 4
  return modest ? 'medium' : 'high'
}

/** Chosen once per visit, before any scene is built. */
export const quality: Quality = { ...LEVELS[pick()] }

/** Sets the level by hand: the homepage's room thread uses the one the page picked. */
export function setLevel(level: Level) {
  Object.assign(quality, LEVELS[level])
}

/** One step lighter, for when the frame rate keeps falling short. Returns false at the lightest level. */
export function lighter(): Quality | null {
  const next: Level | null = quality.level === 'high' ? 'medium' : quality.level === 'medium' ? 'low' : null
  if (!next) return null
  // things already built (grass, foliage, shadows) stay as they are; only what can change live is lowered
  const { grass, foliage, shadows, shadowSize } = quality
  Object.assign(quality, LEVELS[next], { grass, foliage, shadows, shadowSize })
  return quality
}
