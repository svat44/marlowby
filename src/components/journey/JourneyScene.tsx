import { lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { motionValue, type MotionValue } from 'motion/react'
import {
  ACESFilmicToneMapping, AdditiveBlending, Color, DirectionalLight, Euler, FogExp2, HemisphereLight, MathUtils, Mesh,
  PCFShadowMap, PCFSoftShadowMap, PMREMGenerator, PointLight, Quaternion, SphereGeometry, SpotLight, Vector3, WebGLRenderTarget, type Camera, type Group,
  type MeshBasicMaterial, type PerspectiveCamera, type Scene, type Texture, type WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { T } from './data'
import { Effects, type Glow, type Sunbeams, type Veil } from './lib/Effects'
import { stage as onScreen } from './lib/active'
import { lighter, quality } from './lib/quality'
import { env } from './lib/env'
import { cloudPop } from './lib/cloudPop'
import { cityStream } from './lib/stream'
import { softDot } from './lib/textures'
import { skyMaterial, skyReflections, type SkyLook } from './lib/sky'
import { seg, v, type V3 } from './lib/util'
import { Carton } from './parts/Carton'
import { AVENUE_DIR, cityShot, flightShot, LANE, streetShot, truckDoors, truckX } from './path'
import { CITY_LIGHT } from './lib/city/field'
import { BOX_X, lampOn, RoomScene, TABLE_TOP } from './scenes/RoomScene'
import { CITY_SUN } from './scenes/sun'

/*
 * The city, the flight and the street are only ever filmed: the homepage plays them as a video. So they load
 * only for the recorder, and the homepage's live 3D builds just the room with the sample boxes. Building the
 * city there would hold up the page for seconds while the visitor is scrolling the video.
 */
const CityScene = lazy(() => import('./scenes/CityScene').then((m) => ({ default: m.CityScene })))
const FlightScene = lazy(() => import('./scenes/FlightScene').then((m) => ({ default: m.FlightScene })))
const StreetScene = lazy(() => import('./scenes/StreetScene').then((m) => ({ default: m.StreetScene })))

/* DRAFT. The downloaded models, and what was changed in each, are listed in docs/CREDITS.md. */

const sunWay = new Vector3(...CITY_SUN).normalize()
const sunSpot = new Vector3()

const SKIES: SkyLook[] = [
  // golden hour over the city, the sun going down beyond downtown
  { top: '#1d2f63', mid: '#7a679c', horizon: '#ffae72', below: '#4a2f35', sun: '#ffb45e', sunDir: CITY_SUN, glow: 0.85, cloud: '#ff9f8a', cloudAmount: 0.75 },
  // sunset, high above the clouds
  { top: '#17336b', mid: '#6d79b4', horizon: '#ffc093', below: '#7c6c8c', sun: '#ffd199', sunDir: [0.5, 0.17, -0.85], glow: 0.8, cloud: '#ffb7a0', cloudAmount: 0.7 },
  // golden hour on a quiet street
  { top: '#2f4f93', mid: '#8f8fc0', horizon: '#ffb782', below: '#5f5a44', sun: '#ffbe73', sunDir: [-0.68, 0.19, -0.7], glow: 0.85, cloud: '#ffab93', cloudAmount: 0.75 },
]

type Look = {
  fog: [string, number]
  sun: [string, number, V3]
  hemi: [string, string, number]
  environment: number
  exposure: number
  glow: Glow
  shadow: number
}

const LOOKS: Look[] = [
  { fog: ['#c4887a', 0.0041], sun: ['#ffa656', 5.2, CITY_LIGHT], hemi: ['#9c9cda', '#5e382a', 1.3], environment: 1.0, exposure: 1.0, glow: { strength: 0.34, radius: 0.55, threshold: 1.08, shadows: [0.9, 0.98, 1.1], lights: [1.07, 1.0, 0.92], streak: 0.2 }, shadow: 6 },
  { fog: ['#2a3560', 0], sun: ['#ffd6ad', 2.6, [-0.4, 0.75, -0.5]], hemi: ['#b9c4ff', '#8a6a78', 1.0], environment: 0.85, exposure: 0.9, glow: { strength: 0.2, radius: 0.5, threshold: 1.1, shadows: [0.93, 0.98, 1.1], lights: [1.05, 1.0, 0.95], streak: 0.16 }, shadow: 8 },
  { fog: ['#e8ad8a', 0.011], sun: ['#ffb873', 4.1, [-0.62, 0.4, 0.56]], hemi: ['#9fb4ff', '#5c4a34', 0.9], environment: 0.7, exposure: 0.98, glow: { strength: 0.34, radius: 0.5, threshold: 0.98, shadows: [0.91, 0.98, 1.09], lights: [1.07, 1.0, 0.91], streak: 0.24 }, shadow: 11 },
  // home in the evening: the whole room can be seen, and the three boxes are still the brightest things in it
  { fog: ['#0d0c0f', 0], sun: ['#ffd3a6', 1.35, [-0.55, 0.72, 0.48]], hemi: ['#d3d9ff', '#4a2e1c', 1.25], environment: 0.62, exposure: 1.06, glow: { strength: 0.3, radius: 0.6, threshold: 1.04, shadows: [0.93, 0.98, 1.07], lights: [1.07, 1.0, 0.91], streak: 0.1 }, shadow: 6 },
]

export type StageProps = {
  progress: MotionValue<number>
  picked: number | null
  focus: { current: number | null }
  onPick: (i: number) => void
  onReady: () => void
  /** The quality level in use; effects are rebuilt when it drops. */
  level?: string
  /**
   * Set by the homepage when it hands over from the recorded video: seconds the room's lights have been coming up
   * in the video at that moment, so the live scene picks up exactly there. Read once, then cleared.
   */
  arrival?: { current: number | null }
}

/**
 * Gets every shader and picture onto the graphics card before it is needed, without one long freeze:
 * shaders compile in the background where the browser can (KHR_parallel_shader_compile), and pictures are
 * sent a few per frame. It has to match how frames are really drawn: with fog, into a buffer.
 */
function warmUp(gl: WebGLRenderer, scene: Scene, camera: Camera) {
  const buffer = new WebGLRenderTarget(4, 4)
  gl.setRenderTarget(buffer)
  onScreen.compiling = true
  const compiled = gl.compileAsync(scene, camera).catch(() => undefined)
  gl.setRenderTarget(null)
  compiled.then(() => {
    buffer.dispose()
    onScreen.compiling = false
  })
  const queue: Texture[] = []
  const sent = new Set<Texture>()
  scene.traverse((o) => {
    const own = (o as Mesh).material
    for (const material of Array.isArray(own) ? own : own ? [own] : [])
      for (const value of Object.values(material)) {
        const texture = value as Texture | null
        if (!texture?.isTexture || !texture.image || sent.has(texture)) continue
        sent.add(texture)
        queue.push(texture)
      }
  })
  return queue
}

/** Up to 1 between `a` and `b`, holds until `c`, and back down by `d`. */
const swell = (p: number, a: number, b: number, c: number, d: number) => seg(p, a, b) * (1 - seg(p, c, d))

export function Stage({ progress, picked, focus, onPick, onReady, arrival, whole = false, level = quality.level }: StageProps & { whole?: boolean }) {
  const gl = useThree((s) => s.gl)
  const sets = [useRef<Group>(null), useRef<Group>(null), useRef<Group>(null), useRef<Group>(null)]
  /** The box open on the table, if any. */
  const opened = useRef<number | null>(picked)
  useEffect(() => {
    opened.current = picked
  }, [picked])
  const hover = useRef<number | null>(null)
  const calm = env.calm
  const dome = useRef<Mesh>(null)
  const hero = useRef<Group>(null)
  const lastSet = useRef(-1)
  const warmed = useRef(false)
  const uploads = useRef<Texture[]>([])
  const roll = useRef(0)
  const glow = useRef<Glow>({ ...LOOKS[0].glow })
  const rush = useRef(0)
  const veil = useRef<Veil>({ amount: 0, zoom: 0, light: 0, cloth: 0 })
  const sunbeams = useRef<Sunbeams>({ x: 0.5, y: 0.5, amount: 0 })
  /** Seconds since the first picture, for the opening move. */
  const since = useRef(0)
  const readied = useRef(false)
  /** Seconds since walking into the room, for the lights coming up. */
  const arrived = useRef(0)
  const mouse = useRef({ x: 0, y: 0 })
  const sway = useRef({ x: 0, y: 0 })
  // the city's light pouring into the box, and the clouds popping up: only in the filmed part
  const stream = useMemo(() => (whole ? cityStream() : null), [whole])
  const clouds = useMemo(() => (whole ? cloudPop() : null), [whole])
  const glint = useRef<Mesh>(null)
  const mouth = useMemo(() => new Vector3(), [])

  // the camera leans a little toward the pointer, so the scenes feel like places you can peer into
  useEffect(() => {
    if (calm) return
    return env.onMouse((x, y) => {
      mouse.current.x = x
      mouse.current.y = y
    })
  }, [calm])
  const lastP = useRef(progress.get())
  /**
   * The scroll as the 3D sees it, eased here frame by frame. Easing per frame (not by the clock) means that
   * after a slow frame the story carries on from where it was instead of leaping ahead to catch up.
   */
  const shown = useMemo(() => motionValue(progress.get()), [progress])
  const frame = useRef(0)
  const roomCam = useRef({ pos: v(0, 2.7, 7.6), look: v(0, 1.2, 0) })
  const wantPos = useMemo(() => new Vector3(), [])
  const wantLook = useMemo(() => new Vector3(), [])
  const look = useMemo(() => new Vector3(), [])
  const spin = useMemo(() => new Quaternion(), [])
  const tilt = useMemo(() => new Euler(), [])

  const assets = useMemo(() => {
    // with only the room to show, the three outdoor skies and their reflections are not needed
    const skies = whole ? SKIES.map(skyMaterial) : [skyMaterial(SKIES[0])]
    const pmrem = new PMREMGenerator(gl)
    const room = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()
    const reflections = whole ? [...SKIES.map((s) => skyReflections(gl, s)), room] : [room, room, room, room]
    return { skies, reflections, dome: new SphereGeometry(600, 48, 32) }
  }, [gl, whole])

  // The same few lights serve every scene, so nothing has to be rebuilt between them.
  const lights = useMemo(() => {
    const sun = new DirectionalLight()
    sun.castShadow = true
    sun.shadow.mapSize.set(quality.shadowSize, quality.shadowSize)
    sun.shadow.bias = -0.0004
    sun.shadow.normalBias = 0.025
    sun.shadow.radius = 4
    const hemi = new HemisphereLight()
    const lamps = [new PointLight('#ffbd70', 0, 9, 2), new PointLight('#ffc98a', 0, 9, 2)]
    const spots = [0, 1, 2].map(() => new SpotLight('#ffdab0', 0, 14, 0.34, 0.9, 1.3))
    return { sun, hemi, lamps, spots }
  }, [])

  // runs before every other frame hook, so the scenes all read the same eased value
  useFrame((_, dt) => {
    const target = progress.get()
    const now = shown.get()
    // a jump (Skip, the chapter rail, dragging the scroll bar) cuts straight there
    if (Math.abs(target - now) > 0.12) shown.set(target)
    else shown.set(MathUtils.damp(now, target, 9, Math.min(dt, 1 / 30)))
  }, -1)

  useFrame(({ camera, scene, size, clock }, dt) => {
    // Build every shader and send every picture to the graphics card once, up front, so later scene
    // changes don't stutter. It has to match how frames are really drawn: with fog, into a buffer.
    if (!warmed.current) {
      sets.forEach((s) => (s.current!.visible = true))
      if (!scene.fog) scene.fog = new FogExp2('#000000', 0)
      scene.environment = assets.reflections[0]
      uploads.current = warmUp(gl, scene, camera)
      sets.forEach((s, i) => (s.current!.visible = i === 0))
      warmed.current = true
    }
    // a few pictures per frame, about 6 ms' worth
    if (uploads.current.length) {
      const until = performance.now() + 6
      while (uploads.current.length && performance.now() < until) gl.initTexture(uploads.current.pop()!)
    }
    const p = shown.get()
    const step = Math.min(dt, 0.05)
    frame.current++
    const set = p < T.explainEnd ? 0 : p < T.planeEnd ? 1 : p < T.insideAt ? 2 : 3
    onScreen.set = set
    const mood = LOOKS[set]
    // lights come up one by one as you walk in; they stay up while you open boxes
    if (set < 3) arrived.current = calm ? 99 : 0
    else if (p > T.insideAt + 0.014) arrived.current += Math.min(dt, 0.1)
    // the first picture fades up while the camera eases forward
    since.current += Math.min(dt, 0.05)
    if (!readied.current && since.current > 0.2) {
      readied.current = true
      onReady()
    }
    // taking over from the video: match its lights, and skip the fade up from dark
    if (arrival && arrival.current !== null) {
      arrived.current = arrival.current
      since.current = Math.max(since.current, 4)
      arrival.current = null
    }
    // quick scrolling smears the edges of the frame, the way a moving camera would
    const pace = Math.abs(p - lastP.current) / Math.max(dt, 1 / 120)
    lastP.current = p
    rush.current = MathUtils.damp(rush.current, MathUtils.clamp((pace - 0.04) * 5, 0, 1), 8, step)

    if (lastSet.current !== set) {
      lastSet.current = set
      sets.forEach((s, i) => (s.current!.visible = i === set))
      if (!scene.fog) scene.fog = new FogExp2('#000000', 0)
      ;(scene.fog as FogExp2).color.set(mood.fog[0])
      scene.background = new Color(mood.fog[0])
      scene.environment = assets.reflections[Math.min(set, 3)]
      scene.environmentIntensity = mood.environment
      Object.assign(glow.current, mood.glow)
      lights.sun.color.set(mood.sun[0])
      lights.sun.intensity = mood.sun[1]
      lights.hemi.color.set(mood.hemi[0])
      lights.hemi.groundColor.set(mood.hemi[1])
      lights.hemi.intensity = mood.hemi[2]
      const [warm, other] = lights.lamps
      warm.color.set('#ffbd70')
      other.color.set('#ffc98a')
      warm.distance = other.distance = 9
      warm.position.set(3.05, 1.9, -1.4)
      other.position.set(-0.4, 3.4, 1.6)
      warm.intensity = 0
      other.intensity = 0
      if (set === 3) {
        // the lantern at the end of the sofa, and light from the tall window on the other side
        warm.position.set(-3.9, 1.8, -1.1)
        warm.distance = other.distance = 13
        warm.intensity = 14
        other.position.set(4.2, 3.2, -1.6)
        other.intensity = 17
      }
      lights.spots.forEach((spot, i) => {
        spot.intensity = 0
        spot.position.set(BOX_X[i] * 1.06, 4.5, 1.5)
        spot.target.position.set(BOX_X[i], TABLE_TOP + 0.2, 0)
        spot.target.updateMatrixWorld()
      })
      if (set === 2) {
        warm.position.set(0, 2.1, -4.9)
        warm.intensity = 5
        other.distance = 2.5
      }
      const cam = lights.sun.shadow.camera
      cam.left = cam.bottom = -mood.shadow
      cam.right = cam.top = mood.shadow
      cam.near = 1
      cam.far = 60
      cam.updateProjectionMatrix()
      dome.current!.visible = set <= 2
      // only the street and the room cast shadows, and they are redrawn on a budget (below)
      gl.shadowMap.autoUpdate = false
      gl.shadowMap.needsUpdate = true
      if (set < 3) dome.current!.material = assets.skies[Math.min(set, assets.skies.length - 1)]
    }

    // each chapter is shot through its own lens, opened up on tall screens to keep the sides in view
    const lens = camera as PerspectiveCamera
    const tall = MathUtils.clamp(1.15 / (size.width / size.height), 1, 1.9)
    const wanted =
      set === 0 || set === 1
        ? (2 * Math.atan(Math.tan(MathUtils.degToRad(set === 0 ? 24 : 28)) * Math.pow(tall, set === 0 ? 0.75 : 0.5)) * 180) / Math.PI
        : [38, 42][set - 2]
    // nothing in the city comes close to the lens, so it can afford a deeper, steadier depth range
    const closest = set === 0 ? 0.2 : 0.05
    if (Math.abs(lens.fov - wanted) > 0.01 || lens.near !== closest) {
      lens.near = closest
      lens.fov = wanted
      lens.updateProjectionMatrix()
    }

    // clouds close over the city; the white parachute becomes the white of the truck; then warm light at the door
    // only a thin haze: the billows that pop up do the covering, and should stay in sight
    const overcast = 0.4 * swell(p, T.explainEnd - 0.01, T.explainEnd - 0.001, T.explainEnd + 0.001, T.explainEnd + 0.012)
    const sailcloth = swell(p, T.planeEnd - 0.014, T.planeEnd - 0.002, T.planeEnd + 0.002, T.planeEnd + 0.02)
    const doorway = swell(p, T.insideAt - 0.022, T.insideAt - 0.002, T.insideAt + 0.003, T.insideAt + 0.034)
    veil.current.amount = Math.max(overcast, sailcloth, doorway)
    veil.current.light = doorway > Math.max(overcast, sailcloth) ? 1 : 0
    veil.current.cloth = sailcloth > Math.max(overcast, doorway) ? 1 : 0
    veil.current.zoom = seg(p, T.explainEnd - 0.012, T.explainEnd + 0.02)

    // shadows: every other frame on the street (the truck moves), every fourth in the room
    if (quality.shadows && set >= 2 && frame.current % (set === 2 ? 2 : 4) === 0) gl.shadowMap.needsUpdate = true

    const wake = calm ? 1 : seg(since.current, 0.1, 1.5)
    gl.toneMappingExposure = mood.exposure * wake

    // Tall screens: pull the camera back from whatever it is looking at.
    const aspect = size.width / size.height
    const narrow = aspect < 0.8
    const back = aspect < 1.2 ? Math.min(1.2 / aspect, 2.1) : 1
    ;(scene.fog as FogExp2).density = mood.fog[1]
    let bank = 0
    let pull = back

    if (set === 0) {
      const shot = cityShot(p)
      camera.position.copy(shot.pos)
      look.copy(shot.look)
      bank = shot.bank
      pull = 1
      // and at the very end it lifts its eyes to the clouds it is climbing into
      const rise = seg(p, T.explainEnd - 0.05, T.explainEnd + 0.004)
      look.y += rise * rise * 7
      // the opening move: it starts a little high and behind, and sinks onto the avenue as it sets off
      const opening = calm ? 0 : (1 - Math.min(1, since.current / 3.6)) ** 3 * (1 - seg(p, 0, 0.05))
      camera.position.y += opening * 1.5
      camera.position.addScaledVector(AVENUE_DIR, -opening * 1.6)
    } else if (set === 1) {
      const shot = flightShot(p, aspect)
      camera.position.copy(shot.pos)
      look.copy(shot.look)
      pull = 1
    } else if (set === 2) {
      const shot = streetShot(p, aspect)
      camera.position.copy(shot.pos)
      look.copy(shot.look)
      pull = 1
      // the little lamp inside the truck comes on with the doors
      const lamp = lights.lamps[1]
      lamp.position.set(truckX(p) - 1.28, 1.42, LANE)
      lamp.intensity = 1.5 * truckDoors(p)
    } else {
      const arrive = seg(p, T.insideAt, T.chooseAt)
      const open = opened.current
      if (open === null) {
        const lean = hover.current === null ? 0 : BOX_X[hover.current] * 0.07
        wantPos.set(lean, 2.72, 6.3 + (1 - arrive) * 2.4)
        wantLook.set(lean * 1.6, 1.36, 0)
      } else {
        // in toward the open box, looking down into it; a little lower on phones, where the list takes more room
        const x = BOX_X[open]
        wantPos.set(x * 0.82, 2.4, 4.25)
        wantLook.set(x, TABLE_TOP + (narrow ? 0.2 : 0.42), 0)
      }
      const c = roomCam.current
      const k = calm ? 1 : 1 - Math.exp(-(open === null ? 3.6 : 3) * step)
      c.pos.lerp(wantPos, k)
      c.look.lerp(wantLook, k)
      camera.position.copy(c.pos)
      camera.position.x += Math.sin(clock.elapsedTime * 0.23) * 0.09
      look.copy(c.look)
      // each box has its own pool of light; an open box keeps its light full and the others dim
      lights.spots.forEach((spot, i) => {
        const want = open === null ? (hover.current === i ? 62 : 30) : open === i ? 66 : 11
        spot.intensity = MathUtils.damp(spot.intensity, want * lampOn(arrived.current, i), 16, step)
      })
    }

    camera.position.sub(look).multiplyScalar(pull).add(look)
    camera.lookAt(look)
    sway.current.x = MathUtils.damp(sway.current.x, mouse.current.x, 3, step)
    sway.current.y = MathUtils.damp(sway.current.y, mouse.current.y, 3, step)
    // held still where one scene hands over to the next
    const free =
      set === 1 ? 1 - seg(p, T.planeEnd - 0.05, T.planeEnd - 0.02) : set === 2 ? seg(p, T.planeEnd + 0.025, T.planeEnd + 0.06) : 1
    const reach = [0.07 + 0.13 * seg(p, 0.14, 0.18), 0.3, 0.15, 0.13][set] * free
    camera.translateX(sway.current.x * reach)
    camera.translateY(-sway.current.y * reach * 0.55)
    camera.lookAt(look)
    // the step takes the weight as the box comes to rest
    if (set === 2) {
      const thud = MathUtils.clamp((p - T.landAt) / 0.018, 0, 1)
      if (thud > 0 && thud < 1) camera.position.y += Math.sin(thud * Math.PI * 6) * (1 - thud) ** 2 * 0.03
    }
    // a touch of handheld life
    camera.position.y += Math.sin(clock.elapsedTime * 0.9) * 0.008 * free
    roll.current = MathUtils.damp(roll.current, bank, 5, step)
    camera.rotateZ(roll.current)

    dome.current!.position.copy(camera.position)

    // the city's sun throws rays whenever it is in front of us
    sunbeams.current.amount = 0
    if (set === 0) {
      camera.updateMatrixWorld()
      camera.getWorldDirection(sunSpot)
      const facing = sunSpot.dot(sunWay)
      if (facing > 0.35) {
        sunSpot.copy(sunWay).multiplyScalar(500).add(camera.position).project(camera)
        sunbeams.current.x = sunSpot.x * 0.5 + 0.5
        sunbeams.current.y = sunSpot.y * 0.5 + 0.5
        const aside = Math.max(Math.abs(sunSpot.x), Math.abs(sunSpot.y))
        // strongest between the towers, and gentle once the whole bay is in view, so the words stay clear
        sunbeams.current.amount = MathUtils.smoothstep(facing, 0.5, 0.85) * (1 - MathUtils.smoothstep(aside, 1, 1.7)) * (1 - 0.75 * seg(p, 0.15, 0.2))
      }
    }

    const focus = set === 2 ? MathUtils.clamp(truckX(p), -30, 2) : 0
    const away = lights.sun.position.set(...mood.sun[2]).normalize().multiplyScalar(24)
    lights.sun.target.position.set(focus, set === 3 ? 0.9 : 0, set === 2 ? -2 : 0)
    away.add(lights.sun.target.position)
    lights.sun.target.updateMatrixWorld()

    // the box that "holds all of this" rises in front of the pulled-out view
    const show = set === 0 ? seg(p, T.droneEnd + 0.012, T.droneEnd + 0.06) * (1 - seg(p, T.explainEnd - 0.048, T.explainEnd - 0.026)) : 0
    const h = hero.current!
    h.visible = show > 0.01
    const x = narrow ? 0 : 2.0
    const y = (narrow ? -2.6 : -1.9) + show * 0.55 + Math.sin(clock.elapsedTime) * 0.06
    const z = narrow ? -13 : -9
    if (h.visible) {
      h.position.set(x, y, z)
      camera.updateMatrixWorld()
      camera.localToWorld(h.position)
      // turned in the view's own frame, so its labelled side stays toward us
      h.quaternion.copy(camera.quaternion).multiply(spin.setFromEuler(tilt.set(0.3, -0.98 + seg(p, T.droneEnd, T.explainEnd) * 0.62, 0)))
      h.scale.setScalar(1.12 * show)
      // a soft key light so the box stands out against the skyline
      lights.lamps[0].position.set(narrow ? -1.6 : 0.2, 1.4, narrow ? -8.5 : -5)
      camera.localToWorld(lights.lamps[0].position)
    }
    // "all of this in one box": the city's light streams out of the skyline and into it
    const pour = set === 0 ? swell(p, T.droneEnd + 0.03, T.droneEnd + 0.072, T.explainEnd - 0.062, T.explainEnd - 0.036) : 0
    mouth.set(x, y + 1.2, z)
    stream?.update(pour, mouth, clock.elapsedTime, camera)
    if (glint.current) (glint.current.material as MeshBasicMaterial).opacity = pour * (0.75 + Math.sin(clock.elapsedTime * 7) * 0.08)
    if (set === 0) lights.lamps[0].intensity = 55 * show + 25 * pour
    // billows pop up until they fill the frame, then part to show the sky ahead
    clouds?.update(p, clock.elapsedTime, camera as PerspectiveCamera)
  })

  return (
    <>
      <primitive object={lights.sun} />
      <primitive object={lights.hemi} />
      {[...lights.lamps, ...lights.spots].map((lamp) => (
        <primitive key={lamp.uuid} object={lamp} />
      ))}
      <mesh ref={dome} geometry={assets.dome} material={assets.skies[0]} renderOrder={-1} frustumCulled={false} />
      <group ref={sets[0]}>
        {whole && <CityScene />}
      </group>
      <group ref={hero} visible={false}>
        {whole && <Carton centred />}
        {/* the glow of everything going in through the top */}
        <mesh ref={glint} position={[0, 0.57, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.1, 3]} />
          <meshBasicMaterial map={softDot()} color="#ffc468" transparent opacity={0} depthWrite={false} blending={AdditiveBlending} />
        </mesh>
      </group>
      {stream && <primitive object={stream.object} />}
      {clouds && <primitive object={clouds.object} />}
      <group ref={sets[1]}>
        {whole && <FlightScene progress={shown} />}
      </group>
      <group ref={sets[2]}>
        {whole && <StreetScene progress={shown} />}
      </group>
      <group ref={sets[3]}>
        <RoomScene
          hover={hover}
          enter={arrived}
          opened={opened}
          focus={focus}
          onPick={(i) => { if (progress.get() >= T.chooseAt - 0.02) onPick(i) }}
        />
      </group>
      <Effects glow={glow} rush={rush} veil={veil} sun={sunbeams} level={level} />
    </>
  )
}

/** Surface art is lettered with the site's fonts, so wait for them before painting it. */
function useFonts() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    Promise.all(
      [
        "900 40px 'Charger Pro Extended'", "italic 500 40px 'Literata Variable'", "italic 600 40px 'Literata Variable'",
        "400 20px 'DM Mono'", "700 20px 'Trueno'",
      ].map((font) => document.fonts.load(font)),
    )
      .catch(() => undefined)
      .then(() => {
        if (alive) setReady(true)
      })
    return () => {
      alive = false
    }
  }, [])
  return ready
}

/** What the story recorder (src/dev/StoryRecorder.tsx) can do with the scene: step the clock, and read the picture. */
export type RecordHandle = {
  /** Draw one frame at `time` seconds on the scene's own clock. */
  step: (time: number) => void
  canvas: HTMLCanvasElement
}

/** The recorder draws at twice the video's size and scales down, for clean edges (supersampling). */
const RECORD_SHARPNESS = 2

/** Hands the recorder a way to step frames by hand. */
function Recording({ onHandle }: { onHandle: (h: RecordHandle) => void }) {
  const advance = useThree((s) => s.advance)
  const gl = useThree((s) => s.gl)
  useEffect(() => onHandle({ step: (time) => advance(time), canvas: gl.domElement }), [advance, gl, onHandle])
  return null
}

/**
 * The live 3D story. The homepage no longer shows it: it plays a video recorded from it (scripts/record-story.mjs).
 * With `record`, frames are drawn only when the recorder asks, at full quality and a fixed sharpness.
 */
export default function JourneyCanvas({
  record,
  active = true,
  ...props
}: StageProps & { record?: (h: RecordHandle) => void; /** False to stop drawing while it isn't needed. */ active?: boolean }) {
  const ready = useFonts()
  const [sharpness, setSharpness] = useState(quality.dpr)
  const [level, setLevel] = useState(quality.level)
  const [onPage, setOnPage] = useState(true)
  const host = useRef<HTMLDivElement>(null)

  // stop drawing once the story has scrolled away, and start again when it comes back
  useEffect(() => {
    const section = host.current?.closest('section')
    if (!section) return
    const watch = new IntersectionObserver(([entry]) => setOnPage(entry.isIntersecting))
    watch.observe(section)
    return () => watch.disconnect()
  }, [ready])

  if (!ready) return null
  // slower devices first get a slightly softer picture, then lighter effects, instead of choppy scrolling
  const decline = () => {
    if (sharpness > quality.dpr * 0.75) return setSharpness((s) => Math.max(quality.dpr * 0.7, s - 0.15))
    const next = lighter()
    if (next) {
      setLevel(next.level)
      setSharpness(next.dpr)
    }
  }
  return (
    <div ref={host} className="journey__canvas">
      <Canvas
        dpr={record ? RECORD_SHARPNESS : Math.min(window.devicePixelRatio, sharpness)}
        frameloop={record || !onPage || !active ? 'never' : 'always'}
        shadows={quality.shadows ? { type: quality.level === 'high' ? PCFSoftShadowMap : PCFShadowMap } : false}
        gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, preserveDrawingBuffer: !!record }}
        camera={{ position: [-83.3, 1.5, -66.8], fov: 48, near: 0.05, far: 1500 }}
        aria-hidden="true"
      >
        {record ? <Recording onHandle={record} /> : <PerformanceMonitor bounds={() => [45, 58]} flipflops={4} onDecline={decline} />}
        <Stage {...props} whole={!!record} level={level} />
      </Canvas>
    </div>
  )
}
