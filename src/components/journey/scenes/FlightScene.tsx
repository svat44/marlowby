import { Suspense, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { stage } from '../lib/active'
import type { MotionValue } from 'motion/react'
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MathUtils,
  Matrix4, Quaternion, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader, Vector3, type Group,
} from 'three'
import { T } from '../data'
import { NOISE_GLSL } from '../lib/sky'
import { puff } from '../lib/textures'
import { billboards, type Board } from '../lib/billboards'
import { rng, seg } from '../lib/util'
import { Aircraft } from '../parts/Aircraft'
import { Carton } from '../parts/Carton'
import { DROP } from '../lib/skydive'
import { flightPath, flightShot, labelFit } from '../path'

/** The delivery box in the air. */
const BOX_SCALE = 0.52

/** Northern New Jersey from the air: a USGS aerial photograph (public domain), seen through gaps in the clouds. */
const LAND = '/models/flight-ground.jpg'
const SEA_SIZE: [number, number] = [900, 700]
const SEA_AT: [number, number, number] = [0, -15, -150]

/** The solid-looking cloud floor far below, with glimpses of land through the gaps. */
function CloudSea() {
  const material = useMemo(() => {
    const land = new TextureLoader().load(LAND)
    land.colorSpace = SRGBColorSpace
    land.anisotropy = 4
    return new ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        horizon: { value: new Color('#f0b49a') },
        land: { value: land },
        size: { value: SEA_SIZE },
        middle: { value: [SEA_AT[0], SEA_AT[2]] },
      },
      vertexShader: /* glsl */ `
        varying vec3 vW;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        uniform float time;
        uniform vec3 horizon;
        uniform sampler2D land;
        uniform vec2 size;
        uniform vec2 middle;
        varying vec3 vW;
        ${NOISE_GLSL}
        void main() {
          vec2 p = vW.xz * 0.065 + vec2(time * 0.012, 0.0);
          float n = mFbm(p + mFbm(p * 1.9) * 0.9);
          float lightSide = mFbm(p + mFbm(p * 1.9) * 0.9 + vec2(0.09, 0.11));
          vec3 cloud = mix(vec3(0.19, 0.2, 0.4), vec3(1.0, 0.68, 0.52), clamp(0.5 + (n - lightSide) * 6.0, 0.0, 1.0));
          // the photograph was taken at midday; down here it is in the clouds' shadow, lit by the blue sky
          vec3 below = texture2D(land, (vW.xz - middle) / size + 0.5).rgb * vec3(0.42, 0.5, 0.78);
          vec3 col = mix(below, cloud, smoothstep(0.36, 0.56, n));
          float dist = length(vW.xz - cameraPosition.xz);
          col = mix(col, horizon, smoothstep(30.0, 230.0, dist));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  }, [])
  useFrame(({ clock }) => {
    if (stage.set !== 1) return
    material.uniforms.time.value = clock.elapsedTime
  })
  return (
    <mesh material={material} rotation={[-Math.PI / 2, 0, 0]} position={SEA_AT}>
      <planeGeometry args={SEA_SIZE} />
    </mesh>
  )
}

/** Banks of soft puffs at different depths, so they slide past each other as the plane flies. */
function CloudBanks() {
  const meshes = useMemo(() => {
    const r = rng(61)
    const tints = ['#ffd3bd', '#f5c4bb', '#ffdcc4', '#e3bcc9']
    const groups: Board[][] = [[], [], [], []]
    const banks: [number, number, number, number][] = [
      [-17, -2.5, -13, 4.2], [-6, -6.5, -9, 3.6], [4, -3.8, -17, 4.8], [14, -1.4, -14, 3.8], [23, -5, -10, 3.4],
      [-12, 4.8, -24, 4], [10, 6.5, -30, 5], [-2, -9, -4, 3.4], [9, -8.2, -3, 2.8], [-14, -8, -2, 3],
      [30, 1, -26, 5.5], [-30, 0, -28, 6], [1, -1, -34, 6.5], [-9, -5.6, 3.4, 1.6], [13, -5.2, 3, 1.5],
    ]
    for (const [x, y, z, size] of banks)
      for (let i = 0; i < 22; i++) {
        const kind = Math.floor(r() * 4)
        const dx = (r() - 0.5) * 2
        const lift = (1 - dx * dx) * r()
        const at: Board['at'] = [x + dx * size * 1.35, y + (lift - 0.28) * size * 0.55, z + (r() - 0.5) * size * 0.6]
        const k = size * (0.42 + r() * 0.62) * (1 - Math.abs(dx) * 0.35)
        groups[kind].push({ at, width: k * 1.25, height: k * 0.86 })
      }
    // one draw for each of the four puff pictures, instead of one for every puff
    return groups.map((boards, i) => billboards(puff(i), boards, { color: tints[i], opacity: 0.9, rotation: (i - 1.5) * 0.08 }))
  }, [])
  return (
    <>
      {meshes.map((m) => (
        <primitive key={m.uuid} object={m} />
      ))}
    </>
  )
}

/** Thin wisps close to the camera, whipping past to give a sense of speed. */
function Wisps({ progress }: { progress: MotionValue<number> }) {
  const group = useRef<Group>(null)
  const { sprites, look } = useMemo(() => {
    const r = rng(97)
    const look = new SpriteMaterial({ map: puff(3), color: '#ffe3d2', transparent: true, depthWrite: false, opacity: 0 })
    const sprites = Array.from({ length: 18 }, () => {
      const sprite = new Sprite(look)
      const size = 0.9 + r() * 1.9
      sprite.scale.set(size * 2.6, size * 0.55, 1)
      return { sprite, y: -1.9 + r() * 5.4, z: r() < 0.72 ? -3.4 + r() * 2.2 : 2.3 + r() * 2.4, start: r() * 34, speed: 9 + r() * 9 }
    })
    return { sprites, look }
  }, [])
  useFrame(({ clock }) => {
    if (stage.set !== 1) return
    const p = progress.get()
    const { planeX } = flightPath(p)
    sprites.forEach((w) => {
      const along = (w.start + clock.elapsedTime * w.speed) % 34
      w.sprite.position.set(planeX + 17 - along, w.y, w.z)
    })
    // they clear away as the box comes up to the lens
    look.opacity = 0.17 * (1 - seg(p, T.floatAt - 0.01, T.floatAt + 0.02))
  })
  return (
    <group ref={group}>
      {sprites.map(({ sprite }) => (
        <primitive key={sprite.uuid} object={sprite} />
      ))}
    </group>
  )
}

/** A gored parachute canopy with alternating coral and cream panels. */
function Parachute() {
  const { canopy, lines } = useMemo(() => {
    const gores = 14
    const g = new SphereGeometry(0.82, gores * 8, 18, 0, Math.PI * 2, 0, Math.PI * 0.46).toNonIndexed()
    const pos = g.attributes.position
    const colors: number[] = []
    const coral = new Color('#e8664e')
    const cream = new Color('#f6ead2')
    const p = new Vector3()
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i)
      const angle = Math.atan2(p.z, p.x) + Math.PI
      const down = Math.acos(MathUtils.clamp(p.y / p.length(), -1, 1)) / (Math.PI * 0.46)
      const bulge = Math.abs(Math.sin((angle * gores) / 2))
      p.multiplyScalar(1 + bulge * 0.085 * down)
      p.y = p.y * 0.8 + bulge * 0.05 * down ** 3
      pos.setXYZ(i, p.x, p.y, p.z)
    }
    for (let i = 0; i < pos.count; i += 3) {
      let cx = 0
      let cz = 0
      for (let k = 0; k < 3; k++) {
        cx += pos.getX(i + k)
        cz += pos.getZ(i + k)
      }
      const gore = Math.floor(((Math.atan2(cz, cx) + Math.PI) / (Math.PI * 2)) * gores) % gores
      const c = gore % 2 ? cream : coral
      for (let k = 0; k < 3; k++) colors.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    const rim = 0.82 * Math.sin(Math.PI * 0.46)
    const rimY = 0.82 * Math.cos(Math.PI * 0.46) * 0.8
    const points: number[] = []
    for (let i = 0; i < gores; i++) {
      const a = (i / gores) * Math.PI * 2
      points.push(Math.cos(a) * rim, rimY, Math.sin(a) * rim, Math.cos(a) > 0 ? 0.33 : -0.33, -0.9, Math.sin(a) > 0 ? 0.33 : -0.33)
    }
    const lines = new BufferGeometry()
    lines.setAttribute('position', new Float32BufferAttribute(points, 3))
    return { canopy: g, lines }
  }, [])
  return (
    <group>
      <mesh geometry={canopy} position={[0, 0.9, 0]} castShadow>
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.62} emissive="#5a2a18" emissiveIntensity={0.16} />
      </mesh>
      <lineSegments geometry={lines} position={[0, 0.9, 0]}>
        <lineBasicMaterial color="#2b3436" />
      </lineSegments>
    </group>
  )
}

export function FlightScene({ progress }: { progress: MotionValue<number> }) {
  const plane = useRef<Group>(null)
  const drop = useRef<Group>(null)
  const chute = useRef<Group>(null)
  const drift = useRef<Group>(null)
  const contrail = useMemo(() => {
    const boards = [-1.5, 1.5].flatMap((z) =>
      Array.from({ length: 70 }, (_, i): Board => {
        const size = 0.12 + i * 0.0062
        return { at: [-0.4 - i * 0.075, -0.52 + Math.sin(i * 2.1) * 0.006, z], width: size, height: size }
      }),
    )
    return billboards(puff(2), boards, { opacity: 0.13 })
  }, [])

  const steer = useMemo(
    () => ({
      matrix: new Matrix4(), turn: new Quaternion(), lens: new Quaternion(), face: new Vector3(),
      // middle of the labelled side of the box, measured from the drop group
      label: new Vector3(-0.19, -0.092, 0.377), up: new Vector3(0, 1, 0),
    }),
    [],
  )

  useFrame(({ clock, size }) => {
    if (stage.set !== 1) return
    const p = progress.get()
    const t = clock.elapsedTime
    const f = flightPath(p)
    const body = plane.current!
    body.position.set(f.planeX, 1.35 + Math.sin(t * 1.2) * 0.07, 0)
    body.rotation.set(0.07 + Math.sin(t * 0.8) * 0.018, -0.42, 0.035 + seg(p, T.drop - 0.04, T.drop + 0.03) * 0.05)
    // lighter without its load, it banks away and climbs out of the shot
    const gone = seg(p, T.drop + 0.008, T.planeEnd - 0.02)
    body.position.y += gone * gone * 0.85
    body.rotation.x -= gone * 0.34
    body.rotation.z += gone * 0.13
    drift.current!.position.x = -f.fly * 7
    const out = seg(p, T.drop - 0.008, T.drop + 0.012)
    const d = drop.current!
    d.visible = out > 0.001
    d.position.copy(f.box)
    d.scale.setScalar(MathUtils.lerp(0.35, 1, out))
    // the skydive physics: it tumbles in freefall, then the canopy's snap sets it swinging like a pendulum that settles
    const opening = f.deploy
    const opened = Math.max(0, f.time - DROP.deployAt)
    const tumble = f.time * 2.4 * (1 - f.deploy)
    const swing = 0.32 * f.deploy * Math.exp(-opened / 1.8) * Math.sin(opened * 2.9)
    d.rotation.set(
      Math.sin(tumble) * 0.5 * (1 - f.deploy) + Math.sin(t * 1.9) * 0.04,
      -0.45 + f.fall * 0.9,
      swing + Math.cos(tumble) * 0.35 * (1 - f.deploy),
    )
    const float = seg(p, T.floatAt, T.planeEnd - 0.012)
    if (float > 0) {
      const { pos, look } = flightShot(p, size.width / size.height)
      steer.lens.setFromRotationMatrix(steer.matrix.lookAt(pos, look, steer.up))
      // where the label is now, and where it must end up: dead ahead, close enough to fill the frame
      const now = steer.face.copy(steer.label).applyQuaternion(d.quaternion).add(d.position).sub(pos)
      const away = now.length()
      const ahead = look.sub(pos).normalize()
      now.normalize().lerp(ahead, seg(float, 0, 0.72)).normalize()
      // shrinking the distance by ratios makes it swell at a steady, floating pace
      now.multiplyScalar(away * Math.pow((0.52 * labelFit(size.width / size.height)) / away, float)).add(pos)
      d.quaternion.slerp(steer.turn.copy(steer.lens), seg(float, 0, 0.82))
      d.position.copy(steer.label).applyQuaternion(d.quaternion).multiplyScalar(-1).add(now)
    }
    // the canopy streams out long and thin, then bursts wide with a little overshoot, paced by the physics' inflation
    const wide = opening > 0 ? 1 + 2.9 * (opening - 1) ** 3 + 1.9 * (opening - 1) ** 2 : 0
    const breathe = 1 + Math.sin(t * 3.1) * 0.016
    const spread = Math.max(0.001, (0.16 * Math.min(1, opening * 5) + 0.84 * wide) * breathe)
    chute.current!.scale.set(spread, Math.max(0.001, Math.min(1, opening * 4) * MathUtils.lerp(1.75, 1, seg(opening, 0.25, 1))), spread)
  })

  return (
    <group>
      <CloudSea />
      <Wisps progress={progress} />
      <group ref={drift}>
        <CloudBanks />
      </group>
      <group ref={plane}>
        {/* the plane streams in; the clouds and contrails show meanwhile */}
        <Suspense fallback={null}>
          <Aircraft />
        </Suspense>
        <primitive object={contrail} />
      </group>
      <group ref={drop}>
        <group position={[0, -0.1, 0]} rotation={[0, -Math.PI / 2, 0]} scale={BOX_SCALE}>
          <Carton centred />
        </group>
        <group ref={chute} position={[0, 0.18, 0]}>
          <Parachute />
        </group>
      </group>
    </group>
  )
}
