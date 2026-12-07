/* Where the moving things are at each scroll position, shared by the scenes and the camera. */
import { CatmullRomCurve3, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import city from './data/city-meta.json'
import { T } from './data'
import { buildFall } from './lib/skydive'
import { seg, through, v } from './lib/util'

const { lerp, clamp } = MathUtils

type Shot = { pos: Vector3; look: Vector3; bank?: number }

/** Moves `pos` from one view of `look` to another, changing distance by ratio so the pull feels even. */
function swoop(from: Vector3, to: Vector3, k: number, out = new Vector3()) {
  const a = from.length()
  const b = to.length()
  return out.copy(from).divideScalar(a).lerp(to.clone().divideScalar(b), k).normalize().multiplyScalar(a * Math.pow(b / a, k))
}

/* ---------- over New York ---------- */

/** Which way the avenue runs, flat on the map. */
export const AVENUE_DIR = v(city.avenue.dir[0], 0, city.avenue.dir[1]).normalize()
/** The middle of the clear lane found between the buildings: [x, z] at its start. */
export const AVENUE_START = v(city.avenue.start[0] - 0.126, 0, city.avenue.start[1] - 0.082)

/**
 * One unbroken flight, always forward: down the avenue, banking off into the side streets, weaving past
 * the towers and swinging up through downtown until the whole sunset opens out. It was planned against
 * a height map of the model, so it never comes closer than a few metres to a wall.
 */
export const CITY_ROUTE = new CatmullRomCurve3([
  v(-84.4, 1.35, -64.7), v(-86.31, 1.31, -62.11), v(-88.09, 1.27, -59.4), v(-89.85, 1.24, -56.69),
  v(-91.62, 1.24, -53.98), v(-93.38, 1.29, -51.26), v(-95.14, 1.4, -48.55), v(-96.91, 1.56, -45.84),
  v(-99.34, 1.78, -44.04), v(-102.54, 2.04, -43.77), v(-104.78, 2.34, -41.48), v(-106.87, 2.68, -39.04),
  v(-108.96, 3.05, -36.59), v(-111.03, 3.45, -34.14), v(-112.98, 3.89, -31.59), v(-114.65, 4.37, -28.86),
  v(-116.13, 4.93, -26.03), v(-117.77, 5.59, -23.33), v(-119.46, 6.34, -20.67), v(-119.7, 7.05, -17.57),
  v(-119.42, 7.73, -14.42), v(-118.67, 8.47, -11.37), v(-117.33, 9.39, -8.57), v(-115.38, 10.62, -6.32),
  v(-112.94, 12.22, -4.96), v(-110.43, 14.21, -4.64), v(-108.23, 16.53, -5.1), v(-106.48, 19.15, -5.85),
  v(-105.12, 22.0, -6.52), v(-104.0, 25.0, -7.0),
])
/** [scroll, share of the route flown]. It sets off gently, gathers speed, and eases at the top without stopping. */
const pace = through(
  [[0, 0], [0.03, 0.065], [0.06, 0.17], [0.088, 0.315], [0.113, 0.48], [0.136, 0.65], [0.158, 0.8], [0.19, 0.89], [0.235, 0.95], [0.31, 1]],
  [1.9, 0.4],
)
/** Where the view opens out once we are above the roofs: the end of the island, the harbour and the sun. */
const SKYLINE = v(-116, 0, 30)

const gaze = new Vector3()
const vista = new Vector3()
const spot = new Vector3()

export function cityShot(p: number): Required<Shot> {
  const s = clamp(pace(p), 0, 1)
  const pos = CITY_ROUTE.getPointAt(s)
  // look where we are going, gathering up the next stretch of the route so bends are met early and gently
  gaze.set(0, 0, 0)
  for (let i = 1; i <= 7; i++) {
    const u = s + i * 0.017
    if (u <= 1) CITY_ROUTE.getPointAt(u, spot)
    else spot.copy(CITY_ROUTE.getPointAt(1)).addScaledVector(CITY_ROUTE.getTangentAt(1), (u - 1) * 94)
    gaze.add(spot.sub(pos).normalize())
  }
  gaze.normalize()
  // lift or drop the eyes far less than the nose, so a climb never turns into staring at the sky
  gaze.y = 0
  gaze.normalize()
  const climb = CITY_ROUTE.getTangentAt(s).y
  gaze.y = clamp(climb * 0.2 - 0.045, -0.075, 0.045)
  // near the top, turn to the view: the city below, the harbor and the far shore across the middle, the sky above
  vista.copy(SKYLINE).sub(pos).setY(0).normalize()
  gaze.lerp(vista.setY(-0.115), seg(s, 0.72, 0.95))
  const look = pos.clone().addScaledVector(gaze.normalize(), 14)
  // lean into each bend, the way anything that flies has to
  const before = CITY_ROUTE.getTangentAt(clamp(s - 0.035, 0, 1))
  const after = CITY_ROUTE.getTangentAt(clamp(s + 0.045, 0, 1))
  const turn = Math.atan2(after.z, after.x) - Math.atan2(before.z, before.x)
  const wrapped = Math.atan2(Math.sin(turn), Math.cos(turn))
  return { pos, look, bank: clamp(-wrapped * 0.18, -0.1, 0.1) * (1 - seg(s, 0.72, 0.9)) }
}

/** On tall screens, how much further to stand off so the whole shipping label fits at the match cut. */
export const labelFit = (aspect: number) => clamp(1.2 / aspect, 1, 2.7)

/* ---------- in the air ---------- */

/** Scroll plays the simulated fall in real time order: freefall and the canopy opening fill the 3 s before the float-up. */
const SECONDS_PER_P = 3 / (T.floatAt - T.drop)
/** The plane crosses 16 units over the flight; the box leaves it at the same forward speed. */
const PLANE_SPEED = 16 / (T.planeEnd - T.explainEnd) / SECONDS_PER_P
/** Drops 6.6 units below the plane, the depth the camera already follows it through. */
const skydive = buildFall(6.6, PLANE_SPEED)

export function flightPath(p: number) {
  const fly = seg(p, T.explainEnd, T.planeEnd)
  // smoothed, for the camera's change of attention; the box itself moves by the physics below
  const fall = seg(p, T.drop, T.planeEnd)
  const planeX = lerp(-7, 9, fly)
  const releaseX = lerp(-7, 9, seg(T.drop, T.explainEnd, T.planeEnd))
  const time = Math.max(0, p - T.drop) * SECONDS_PER_P
  const d = skydive(time)
  const box = p < T.drop ? v(planeX, 0.7, 0) : v(releaseX + d.x, 0.7 + d.y, d.z)
  return { fall, fly, planeX, box, time, deploy: p < T.drop ? 0 : d.deploy }
}

/** The flight camera. It is worked out here so the falling box can steer straight into the lens. */
export function flightShot(p: number, aspect: number) {
  const f = flightPath(p)
  const narrow = aspect < 0.8
  const back = aspect < 1.2 ? Math.min(1.2 / aspect, 2.1) : 1
  // open close on the engines, then ease out wide as the package is released
  const wide = seg(p, T.explainEnd, T.drop + 0.012)
  // narrow screens switch their attention to the falling box sooner
  const fall = narrow ? Math.min(1, f.fall * 2.4) : f.fall
  const pos = v(
    lerp(f.planeX + lerp(7.2, 2.4, wide), f.box.x + 1.4, fall),
    lerp(lerp(0.75, 3.1, wide), f.box.y + 1.5, fall),
    lerp(lerp(7.4, 13, wide), 7.8, fall),
  )
  const look = v(lerp(f.planeX + lerp(0.5, -0.6, wide), f.box.x, fall), lerp(1.5, f.box.y + 0.65, fall), f.box.z * fall)
  pos.sub(look).multiplyScalar(narrow ? Math.min(back, 1.75) : back).add(look)
  return { pos, look }
}

/* ---------- on the street ---------- */

export const LANE = 0.42
const START = -19
const PARK = 2.9
/** Back of the truck, measured from its middle. */
export const TAIL = -1.7
/** The inside floor of the truck. */
export const DECK = 0.515

export function truckX(p: number) {
  const drive = seg(p, T.planeEnd - 0.032, T.driveEnd)
  const leave = clamp((p - T.landAt - 0.016) / (T.insideAt - T.landAt - 0.02), 0, 1)
  return lerp(START, PARK, drive) + leave * leave * 17
}

/** 0 shut, 1 swung right round. They open at the house and close before it leaves. */
export function truckDoors(p: number) {
  return seg(p, T.driveEnd + 0.008, T.doorsEnd - 0.008) * (1 - seg(p, T.landAt + 0.002, T.landAt + 0.018))
}

/** 0 stowed, 1 the delivery ramp reaching from the tailgate to the front walk. */
export function ramp(p: number) {
  return seg(p, T.driveEnd + 0.014, T.doorsEnd) * (1 - seg(p, T.landAt - 0.004, T.landAt + 0.012))
}

/** The line the box rolls along: truck floor, ramp, front walk, bottom step. */
const TRACK = [
  v(PARK + TAIL + 0.27, DECK, LANE), v(PARK + TAIL, DECK, LANE), v(0.2, 0.045, -0.62), v(0.05, 0.03, -1.9), v(0.05, 0.088, -2.17),
]
export const RAMP_TOP = TRACK[1]
export const RAMP_FOOT = TRACK[2]
const legs = TRACK.slice(1).map((to, i) => to.distanceTo(TRACK[i]))
const LENGTH = legs.reduce((a, b) => a + b, 0)

function onTrack(s: number, out = new Vector3()) {
  let left = s
  let i = 0
  while (i < legs.length - 1 && left > legs[i]) left -= legs[i++]
  return out.lerpVectors(TRACK[i], TRACK[i + 1], left / legs[i])
}

/** Quarter turns from the truck to the step. A multiple of four, so it comes to rest the right way up. */
export const ROLLS = 8
/** The delivery box measures this much in the model: across, tall and long. */
export const BOX = { w: 1.44, h: 1.03, long: 2.16 }
// each quarter turn carries the box forward by half its width plus half its height
export const ROLL_SCALE = LENGTH / ((ROLLS / 2) * (BOX.w + BOX.h))
const SIDE = BOX.w * ROLL_SCALE
const TALL = BOX.h * ROLL_SCALE

/** Quarter turns made so far, as a share of the way: a nudge, a quickening on the ramp, then slowing. */
const turns = through([[0, 0], [0.15, 0.6], [0.43, 3.35], [0.69, 5.7], [0.88, 7.3], [1, ROLLS]], [0.2, 0])
const ROLL_FROM = T.doorsEnd + 0.004
export const rollTurns = (p: number) => turns(clamp((p - ROLL_FROM) / (T.landAt - ROLL_FROM), 0, 1))

/** How far along the track the box is sitting after `n` whole quarter turns. */
export const restAt = (n: number) => (n * (SIDE + TALL)) / 2

const forward = new Vector3()
const side = new Vector3()
const up = new Vector3()
const ahead = new Vector3()
const behind = new Vector3()
const basis = new Matrix4()
const spin = new Quaternion()
const Z = new Vector3(0, 0, 1)

/**
 * Where the middle of the box is, and which way it is turned. It really does tip over its own front
 * edge each time: slow as it balances on the corner, quicker as gravity brings it down.
 */
export function boxPose(p: number, at: Vector3, turned: Quaternion) {
  const tau = rollTurns(p)
  const n = Math.min(Math.floor(tau), ROLLS - 1)
  const f = tau - n
  const eased = f + (0.5 * Math.sin(Math.PI * 2 * f)) / (Math.PI * 2)
  const angle = (eased * Math.PI) / 2
  const long = n % 2 === 0 ? SIDE : TALL
  const high = n % 2 === 0 ? TALL : SIDE
  const pivot = restAt(n) + long / 2
  const x = (-long / 2) * Math.cos(angle) + (high / 2) * Math.sin(angle)
  const y = (long / 2) * Math.sin(angle) + (high / 2) * Math.cos(angle)
  // the slope and heading under the middle of the box, eased across the corners. Taken from the
  // middle it never jumps between turns, and the box sits square while it is still in the truck
  const middle = pivot + x
  forward.copy(onTrack(middle + 0.16, ahead)).sub(onTrack(middle - 0.16, behind)).normalize()
  side.crossVectors(forward, up.set(0, 1, 0)).normalize()
  up.crossVectors(side, forward)
  onTrack(middle, at).addScaledVector(up, y)
  // a last little rock as it settles
  const settle = clamp((p - T.landAt) / 0.022, 0, 1)
  const rock = settle > 0 && settle < 1 ? Math.sin(settle * Math.PI * 3) * (1 - settle) ** 2 * 0.08 : 0
  turned.setFromRotationMatrix(basis.makeBasis(forward, up, side))
  turned.multiply(spin.setFromAxisAngle(Z, -((n * Math.PI) / 2 + angle) + rock))
  return at
}

/** The spot on the ground where quarter turn `n` comes down. */
export const thudAt = (n: number, out = new Vector3()) => onTrack(restAt(n), out)

const where = new Vector3()
const facing = new Quaternion()

/**
 * The street camera, shot by shot: off the side of the truck, alongside it, ahead of it as it parks,
 * the doors, beside the box as it rolls, and up to the house.
 */
export function streetShot(p: number, aspect: number): Shot {
  const narrow = aspect < 0.8
  const x = truckX(p)
  const panel = x - 1.42

  // 1. we come out of the white of the parachute onto the white side of the truck, and pull back
  const away = seg(p, T.planeEnd, T.planeEnd + 0.05)
  const look = v(panel, 1.36, LANE + 0.49).lerp(v(x - 0.5, 0.98, LANE), seg(away, 0.12, 0.85))
  const pos = swoop(v(0, 0.005, 0.14), v(-1.0, 0.42, 3.7), away).add(look)

  // 2. swing round to the front while it drives, then stop and let it pass to park ahead of us
  const swing = seg(p, T.planeEnd + 0.04, T.planeEnd + 0.082)
  if (swing > 0) {
    pos.lerp(v(x + 5.3, 0.84, 4.1), swing)
    // keep the camera out to the side as it passes the truck
    pos.z += Math.sin(swing * Math.PI) * 1.2
    look.lerp(v(x + 0.1, 0.92, LANE), swing)
  }
  const watch = v(0.05, 1.02, -0.45)
  const settle = seg(p, T.planeEnd + 0.08, T.driveEnd - 0.004)
  if (settle > 0) {
    pos.lerp(v(-3.45, 1.9, 3.3), settle)
    look.lerp(v(x - 0.6, 0.95, LANE).lerp(watch, settle * settle), settle)
  }

  // 3. push in as the ramp comes down and the doors swing open on a truck full of boxes
  const inside = v(PARK + TAIL + 0.15, 0.86, LANE)
  const push = seg(p, T.driveEnd, T.doorsEnd)
  pos.lerp(v(-2.3, 1.72, 2.25), push * 0.8)
  look.lerp(narrow ? inside : inside.clone().lerp(watch, 0.4), push)

  // 4. travel beside the box, low enough to see it turn over
  const follow = seg(p, T.doorsEnd - 0.002, T.doorsEnd + 0.032)
  if (follow > 0) {
    const box = boxPose(p, where, facing)
    const close = seg(rollTurns(p), 2.5, 7.5)
    pos.lerp(v(box.x - lerp(2.35, 2.0, close), lerp(1.55, 1.12, close), box.z + lerp(1.5, 0.95, close)), follow)
    look.lerp(v(box.x, box.y + 0.04, box.z), follow)
  }

  // 5. face the house, then walk in through the door
  const front = seg(p, T.landAt + 0.004, T.landAt + 0.034)
  pos.lerp(v(1.35, 1.55, 2.3), front)
  look.lerp(v(-0.05, 1.28, -3.5), front)
  const enter = seg(p, T.landAt + 0.028, T.insideAt)
  pos.lerp(v(0, 1.35, -3.75), enter)
  look.lerp(v(0, 1.3, -6), enter)

  // tall screens stand further back, except when close up or walking through the door
  const back = aspect < 1.2 ? Math.min(1.2 / aspect, 1.55) : 1
  pos.sub(look).multiplyScalar(lerp(1, back, seg(away, 0.3, 1) * (1 - enter))).add(look)
  return { pos, look }
}
