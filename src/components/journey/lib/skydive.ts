/*
 * Skydiving physics for the dropped box, ported from
 * "3D Skydiving Physics Simulation" by Ghassan Jarbouh (https://github.com/GhassanJar3850/3D-Skydiving-Physics-Simulation).
 *
 * MIT License, Copyright (c) 2023 Ghassan Jarbouh
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
 * rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
 * persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice
 * and this permission notice shall be included in all copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.
 *
 * What is ported: gravity and quadratic drag, ISA air density that thins with altitude, the sigmoid blend of drag
 * coefficient and area as the canopy inflates, the power-law wind profile, and semi-implicit Euler at dt = 0.004 s.
 * Changes: the pressure exponent is the standard g·M/(R·L) (the original subtracts 1), the air is dry (the original's
 * humidity term mixes units), the sigmoid is rescaled to run exactly 0 → 1, drag acts on the box's speed relative
 * to the wind in all three axes (the original drifts sideways with a separate formula), and the wind blows from a
 * fixed direction so every visit falls the same way.
 *
 * The page scrolls both ways, so the fall is simulated once up front and the scene reads positions back by time.
 */

const G = 9.80665
const R = 8.31446 // J/(K·mol)
const M_AIR = 0.0289652 // kg/mol, dry air
const P0 = 101325 // Pa
const LAPSE = 0.0065 // K/m
const T0 = 15 + 273.15 // K at sea level

/** ISA air density (kg/m³) at a height in metres. */
export function airDensity(h: number) {
  const T = T0 - LAPSE * h
  const P = P0 * Math.pow(1 - (LAPSE * h) / T0, (G * M_AIR) / (R * LAPSE))
  return (P * M_AIR) / (R * T)
}

/** The box and its chute. Sizes are the real mailer's: 36 × 26 × 17 cm. */
export const DROP = {
  altitude: 3000, // m, where it leaves the plane
  mass: 4, // kg, a full box
  freefall: { cd: 1.05, area: 0.36 * 0.26 }, // a flat box falling face-down
  canopy: { cd: 0.78, area: 1.5 }, // the original's round ("Circular") canopy
  deployAt: 1.2, // s after release
  inflateRate: 0.75, // of the blend per second, as in the original (0.003 per 4 ms tick)
  wind: { surface: 3, angle: 0.6 }, // m/s at the ground, radians from +x toward +z
  duration: 9, // s of fall, from the drop to the end of the flight
  dt: 0.004, // s, the original's step
}

/** 0 → 1 along the original's sigmoid, rescaled to start at exactly 0 and end at exactly 1. */
function inflation(x: number) {
  const s = (u: number) => 1 / (1 + Math.exp(-5 * (u - 0.5)))
  return (s(Math.min(Math.max(x, 0), 1)) - s(0)) / (s(1) - s(0))
}

/** Wind speed at a height, the original's power law with α = 0.143 over the drop altitude. */
function windSpeed(h: number) {
  return DROP.wind.surface * Math.pow(1 + h / DROP.altitude, 0.143)
}

export type Sample = { t: number; x: number; y: number; z: number; deploy: number; speed: number }

/** Steps the fall; `vx` is the forward speed the box leaves the plane with. Positions are metres from release, y down. */
function simulate(vx: number): Sample[] {
  const { mass, freefall, canopy, deployAt, inflateRate, duration, dt } = DROP
  const out: Sample[] = []
  let x = 0, y = 0, z = 0
  let ux = vx, uy = 0, uz = 0
  let blend = 0
  const every = Math.round(0.02 / dt) // keep a sample every 20 ms
  for (let i = 0, t = 0; t <= duration + 1e-9; i++, t = i * dt) {
    if (t >= deployAt) blend = Math.min(1, blend + inflateRate * dt)
    const k = inflation(blend)
    const cd = freefall.cd + (canopy.cd - freefall.cd) * k
    const area = freefall.area + (canopy.area - freefall.area) * k
    const h = DROP.altitude - y
    const w = windSpeed(h)
    // velocity relative to the moving air
    const rx = ux - w * Math.cos(DROP.wind.angle)
    const rz = uz - w * Math.sin(DROP.wind.angle)
    const rel = Math.hypot(rx, uy, rz)
    const drag = 0.5 * airDensity(h) * rel * cd * area / mass // per unit velocity
    // semi-implicit Euler: new velocity first, then position from it
    ux += -drag * rx * dt
    uy += (G - drag * uy) * dt
    uz += -drag * rz * dt
    x += ux * dt
    y += uy * dt
    z += uz * dt
    if (i % every === 0) out.push({ t, x, y, z, deploy: k, speed: Math.hypot(ux, uy, uz) })
  }
  return out
}

/**
 * Builds the fall for a scene where the box must drop `sceneDrop` units over the shown duration, leaving a plane
 * that moves at `planeSpeed` scene units per simulated second. Both axes share one metres-to-units scale.
 */
export function buildFall(sceneDrop: number, planeSpeed: number) {
  // the scale depends on how far it falls, and the release speed on the scale, so settle it in two passes
  let samples = simulate(0)
  let scale = sceneDrop / samples[samples.length - 1].y
  samples = simulate(planeSpeed / scale)
  scale = sceneDrop / samples[samples.length - 1].y

  /** Where the box is (scene units from release, y up) and how open the chute is, `t` seconds after release. */
  return (t: number) => {
    const i = Math.min(Math.max(t, 0), DROP.duration) / (samples[1].t - samples[0].t)
    const a = samples[Math.min(Math.floor(i), samples.length - 1)]
    const b = samples[Math.min(Math.floor(i) + 1, samples.length - 1)]
    const f = i - Math.floor(i)
    const mix = (p: number, q: number) => p + (q - p) * f
    return {
      x: mix(a.x, b.x) * scale,
      y: -mix(a.y, b.y) * scale,
      z: mix(a.z, b.z) * scale,
      deploy: mix(a.deploy, b.deploy),
      speed: mix(a.speed, b.speed),
    }
  }
}
