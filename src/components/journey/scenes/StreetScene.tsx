import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { stage } from '../lib/active'
import { quality } from '../lib/quality'
import type { MotionValue } from 'motion/react'
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, MathUtils, Matrix4, MeshStandardMaterial,
  Quaternion, SpriteMaterial, Vector3, type Group, type Mesh, type MeshBasicMaterial,
} from 'three'
import { T } from '../data'
import { asphalt, concrete, grain, lawn, puff, softDot, tiled } from '../lib/textures'
import { instanced, rng, seg, type Inst, type V3 } from '../lib/util'
import { foliage, type Clump } from '../parts/foliage'
import { NeighborHouse } from '../parts/House'
import { Carton } from '../parts/Carton'
import { Solid } from '../parts/Solid'
import { Truck } from '../parts/Truck'
import { Villa } from '../parts/Villa'
import { BOX, boxPose, LANE, RAMP_FOOT, RAMP_TOP, ramp, ROLL_SCALE, ROLLS, rollTurns, thudAt, truckDoors, truckX } from '../path'

const TREES: [number, number, number][] = [
  [-33, -3, 1.1], [-27, -6, 1.25], [-24, -2.7, 0.95], [-16.4, -3.4, 1.05], [-9.8, -3.1, 1], [-5.75, -4.8, 1.15], [5.7, -3.3, 0.92],
  [10.6, -3.6, 1.15], [17.5, -2.9, 1], [25, -4.5, 1.2], [-38, -8, 1.5], [-19, -10, 1.6], [-8, -10.5, 1.7], [1, -11, 1.5],
  [9, -10, 1.7], [20, -9.5, 1.5], [32, -8, 1.4], [-30, 8.5, 1.2], [-17, 9.5, 1.35], [-3, 10, 1.2], [8, 8.5, 1.3], [19, 9, 1.2],
]

/** Individual blades on the lawns nearest the camera. */
function Grass() {
  const blades = useMemo(() => {
    const count = Math.round(34000 * quality.grass)
    if (!count) return null
    const r = rng(33)
    const blade = new BufferGeometry()
    blade.setAttribute('position', new Float32BufferAttribute([-0.0055, 0, 0, 0.0055, 0, 0, 0.003, 0.085, 0.014], 3))
    blade.setAttribute('normal', new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3))
    // greens taken from the lawn photograph, so the blades sit in it
    const tints = ['#5d7b35', '#6f8c40', '#4b6a2b', '#80904a']
    const list: Inst[] = []
    while (list.length < count) {
      const x = -13 + r() * 25
      const z = r() > 0.2 ? -7.5 + r() * 6.1 : 2.55 + r() * 2.6
      const onHouse = (Math.abs(x) < 2.9 && z < -2.1) || (Math.abs(x) < 4.65 && z < -4.1)
      const onPath = Math.abs(x) < 0.8 && z > -2.5 && z < -1.3
      if (onHouse || onPath) continue
      const s = 0.55 + r() * 0.9
      list.push({ p: [x, 0, z], s: [s, s, s], r: [(r() - 0.5) * 0.5, r() * Math.PI, (r() - 0.5) * 0.5], c: tints[Math.floor(r() * 4)] })
    }
    return instanced(blade, new MeshStandardMaterial({ side: DoubleSide, roughness: 0.9 }), list, { receive: true })
  }, [])
  return blades && <primitive object={blades} />
}

function Planting() {
  const meshes = useMemo(() => {
    const r = rng(45)
    const crowns: Clump[] = []
    const trunks: Inst[] = []
    const limbs: Inst[] = []
    for (const [x, z, k] of TREES) {
      trunks.push({ p: [x, 0.75 * k, z], s: [k, k, k] })
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + r()
        limbs.push({ p: [x + Math.cos(a) * 0.22 * k, 1.55 * k, z + Math.sin(a) * 0.22 * k], s: [0.42 * k, 0.6 * k, 0.42 * k], r: [Math.sin(a) * 0.65, 0, -Math.cos(a) * 0.65] })
      }
      crowns.push({ at: [x, 2.35 * k, z], size: [0.9 * k, 0.72 * k, 0.9 * k], cards: 190, card: 0.4 * k })
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + r()
        crowns.push({ at: [x + Math.cos(a) * 0.62 * k, (1.95 + r() * 0.55) * k, z + Math.sin(a) * 0.55 * k], size: [0.52 * k, 0.4 * k, 0.5 * k], cards: 62, card: 0.34 * k })
      }
    }
    const bushes: Clump[] = []
    for (const x of [-2.5, -2.05, 2.05, 2.5, -3.2, 3.2, -4.15, 4.15, -6.9 - 1.2, -6.9 + 1.2, 6.9 - 1.2, 6.9 + 1.2, -14.5, -12.3])
      bushes.push({ at: [x, 0.27, Math.abs(x) < 3 ? -2.36 : Math.abs(x) < 4.5 ? -4.12 : -4.95], size: [0.34, 0.27, 0.3], cards: 90, card: 0.2 })
    // tall, narrow cypresses framing the house
    for (const x of [-3.0, 3.0, -4.45, 4.45])
      for (let i = 0; i < 6; i++)
        bushes.push({ at: [x, 0.35 + i * 0.37, -3.75], size: [0.23 - i * 0.026, 0.3, 0.23 - i * 0.026], cards: 150 - i * 15, card: 0.16 - i * 0.011 })
    const bark = new MeshStandardMaterial({ color: '#5d4333', roughness: 1, bumpMap: tiled(grain(), 1, 3), bumpScale: 2 })
    const trunk = new CylinderGeometry(0.1, 0.17, 1.5, 12)
    return [
      instanced(trunk, bark, trunks, { cast: true }),
      instanced(new CylinderGeometry(0.06, 0.13, 1.5, 8), bark, limbs, { cast: true }),
      foliage(crowns, 91),
      foliage(bushes, 92),
    ]
  }, [])
  return (
    <>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  )
}

/** Picket fences along the neighbours' front yards. */
function Fences() {
  const mesh = useMemo(() => {
    const list: Inst[] = []
    for (const [from, to] of [[-30, -17.5], [-15, -4.75], [4.75, 22]])
      for (let x = from; x < to; x += 0.19) list.push({ p: [x, 0.27, -1.52] })
    for (const [from, to] of [[-30, -17.5], [-15, -4.75], [4.75, 22]])
      for (const y of [0.17, 0.39]) list.push({ p: [(from + to) / 2, y, -1.545], s: [(to - from) / 0.07, 0.09, 0.7] })
    return instanced(new BoxGeometry(0.07, 0.52, 0.03), new MeshStandardMaterial({ color: '#f4ecdc', roughness: 0.75 }), list, { cast: true, receive: true })
  }, [])
  return <primitive object={mesh} />
}

function StreetLamp({ at }: { at: V3 }) {
  return (
    <group position={at}>
      <mesh position={[0, 1.25, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.05, 2.5, 12]} />
        <meshStandardMaterial color="#222a2c" metalness={0.7} roughness={0.45} />
      </mesh>
      <mesh position={[0, 2.58, 0]}>
        <sphereGeometry args={[0.13, 20, 14]} />
        <meshStandardMaterial color="#fff0c8" emissive="#ffc66b" emissiveIntensity={1.8} />
      </mesh>
      <Solid size={[0.3, 0.07, 0.3]} at={[0, 2.73, 0]} radius={0.03} color="#222a2c" metal={0.7} rough={0.45} />
    </group>
  )
}

function Mailbox() {
  return (
    <group position={[1.05, 0, -1.5]}>
      <Solid size={[0.07, 0.62, 0.07]} at={[0, 0.31, 0]} color="#5d4333" />
      <Solid size={[0.2, 0.17, 0.34]} at={[0, 0.7, 0]} radius={0.075} color="#0f4f4b" rough={0.35} metal={0.5} />
      <Solid size={[0.012, 0.15, 0.03]} at={[0.108, 0.79, 0.02]} color="#e8664e" />
      <Solid size={[0.012, 0.05, 0.1]} at={[0.108, 0.85, -0.02]} color="#e8664e" />
    </group>
  )
}

function Ground() {
  const maps = useMemo(
    () => ({ grass: tiled(lawn(), 42, 20), road: tiled(asphalt(), 46, 1.4), walk: tiled(concrete(), 150, 1), path: tiled(concrete(), 1, 1.6) }),
    [],
  )
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.006, 0]} receiveShadow>
        <planeGeometry args={[190, 90]} />
        <meshStandardMaterial map={maps.grass} bumpMap={maps.grass} bumpScale={1.5} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 1]} receiveShadow>
        <planeGeometry args={[190, 2.9]} />
        <meshStandardMaterial map={maps.road} bumpMap={maps.road} bumpScale={1.2} roughness={0.82} />
      </mesh>
      {[0.96, 1.04].map((z) => (
        <Solid key={z} size={[190, 0.004, 0.035]} at={[0, 0.011, z]} color="#d99a1e" rough={0.6} />
      ))}
      {[-0.34, 2.34].map((z) => (
        <Solid key={z} size={[190, 0.004, 0.045]} at={[0, 0.011, z]} color="#e8e4d8" rough={0.6} />
      ))}
      {[-0.53, 2.53].map((z) => (
        <Solid key={z} size={[190, 0.08, 0.16]} at={[0, 0.034, z]} radius={0.03} color="#c9c2b4" rough={0.85} />
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -1.04]} receiveShadow>
        <planeGeometry args={[190, 0.82]} />
        <meshStandardMaterial map={maps.walk} roughness={0.92} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, -1.9]} receiveShadow>
        <planeGeometry args={[0.95, 1]} />
        <meshStandardMaterial map={maps.path} roughness={0.92} />
      </mesh>
    </group>
  )
}

/** Soft rolling hills on the horizon. */
function Hills() {
  return (
    <>
      {[[-55, -52, 30, 7, '#6f8f6a'], [-8, -64, 38, 9.5, '#7f9c82'], [44, -54, 32, 8, '#6f8f6a'], [20, -80, 55, 15, '#93a99b'], [-45, 58, 36, 7, '#6f8f6a'], [35, 60, 40, 8, '#7f9c82']].map(
        ([x, z, wide, high, color], i) => (
          <mesh key={i} position={[x as number, -0.5, z as number]} scale={[wide as number, high as number, 12]}>
            <sphereGeometry args={[1, 48, 24]} />
            <meshStandardMaterial color={color as string} roughness={1} />
          </mesh>
        ),
      )}
    </>
  )
}

/** Specks of pollen catching the low sun. */
function Motes() {
  const group = useRef<Group>(null)
  const geometry = useMemo(() => {
    const r = rng(71)
    const at: number[] = []
    for (let i = 0; i < 520; i++) at.push(-17 + r() * 27, 0.2 + r() * r() * 3.4, -4 + r() * 9)
    return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(at, 3))
  }, [])
  useFrame(({ clock }) => {
    if (stage.set !== 2) return
    const t = clock.elapsedTime
    group.current!.position.set(Math.sin(t * 0.13) * 0.5, Math.sin(t * 0.31) * 0.12, Math.cos(t * 0.17) * 0.25)
  })
  return (
    <group ref={group}>
      <points geometry={geometry}>
        <pointsMaterial map={softDot()} color="#ffd28a" size={0.045} transparent opacity={0.75} depthWrite={false} blending={AdditiveBlending} />
      </points>
    </group>
  )
}

/** The delivery ramp: it slides out from the tailgate down to the front walk. */
function Ramp({ progress }: { progress: MotionValue<number> }) {
  const slide = useRef<Group>(null)
  const frame = useMemo(() => {
    const down = RAMP_FOOT.clone().sub(RAMP_TOP)
    const long = down.length()
    const along = down.normalize()
    const side = new Vector3().crossVectors(along, new Vector3(0, 1, 0)).normalize()
    const up = new Vector3().crossVectors(side, along)
    return { long, turn: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(along, up, side)) }
  }, [])
  const wide = BOX.long * ROLL_SCALE + 0.12
  useFrame(() => {
    if (stage.set !== 2) return
    const out = ramp(progress.get())
    slide.current!.visible = out > 0.002
    slide.current!.scale.x = Math.max(0.002, out)
  })
  return (
    <group position={RAMP_TOP} quaternion={frame.turn}>
      <group ref={slide}>
        <Solid size={[frame.long, 0.028, wide]} at={[frame.long / 2, -0.016, 0]} radius={0.008} color="#9ea4a6" metal={0.85} rough={0.38} />
        {[1, -1].map((s) => (
          <Solid key={s} size={[frame.long, 0.06, 0.03]} at={[frame.long / 2, 0.006, (s * wide) / 2]} radius={0.01} color="#e8664e" rough={0.42} />
        ))}
        {/* grip strips */}
        {Array.from({ length: 13 }, (_, i) => ((i + 0.6) * frame.long) / 13.4).map((x) => (
          <Solid key={x} size={[0.026, 0.006, wide - 0.07]} at={[x, -0.001, 0]} color="#4a5154" metal={0.7} rough={0.55} />
        ))}
      </group>
    </group>
  )
}

/** When, in scroll, each quarter turn of the box comes down. */
const THUDS = (() => {
  const when: number[] = []
  for (let p = T.doorsEnd; p <= T.landAt + 0.001 && when.length < ROLLS; p += 0.0002)
    if (rollTurns(p) >= Math.min(when.length + 1, ROLLS - 0.012)) when.push(p)
  return when
})()

/** A small puff of dust wherever the box comes down, and a bigger one when it settles. */
function Thuds({ progress }: { progress: MotionValue<number> }) {
  const group = useRef<Group>(null)
  const specks = useMemo(() => {
    const r = rng(53)
    return THUDS.flatMap((when, n) =>
      Array.from({ length: 8 }, (_, i) => ({
        when,
        at: thudAt(n + 1),
        angle: (i / 8) * Math.PI * 2 + r() * 0.5,
        reach: (0.2 + r() * 0.2) * (n === THUDS.length - 1 ? 1.6 : 1),
        material: new SpriteMaterial({ map: puff(1), color: '#f0d4ac', transparent: true, depthWrite: false, opacity: 0 }),
      })),
    )
  }, [])
  useFrame(() => {
    if (stage.set !== 2) return
    const p = progress.get()
    group.current!.children.forEach((child, i) => {
      const d = specks[i]
      const age = (p - d.when) / 0.016
      child.visible = age > 0 && age < 1
      if (!child.visible) return
      const spread = 1 - (1 - age) ** 2
      child.position.set(d.at.x + Math.cos(d.angle) * (0.16 + d.reach * spread), d.at.y + 0.03 + spread * 0.08, d.at.z + Math.sin(d.angle) * (0.16 + d.reach * spread * 0.8))
      child.scale.setScalar(0.08 + spread * 0.24)
      d.material.opacity = Math.sin(age * Math.PI) * 0.46
    })
  })
  return (
    <group ref={group}>
      {specks.map((d, i) => (
        <sprite key={i} material={d.material} />
      ))}
    </group>
  )
}

/** Road dust curling off the back wheels, as thick as the truck is fast. */
function RoadDust({ progress }: { progress: MotionValue<number> }) {
  const puffs = useRef<Group>(null)
  const pace = useRef({ x: 0, speed: 0 })
  const looks = useMemo(() => {
    const r = rng(64)
    return Array.from({ length: 28 }, (_, i) => ({
      material: new SpriteMaterial({ map: puff(i % 4), color: '#e9c9a4', transparent: true, depthWrite: false, opacity: 0 }),
      side: (r() - 0.5) * 0.8,
      lag: i / 28,
      size: 0.26 + r() * 0.3,
    }))
  }, [])
  useFrame(({ clock }, dt) => {
    if (stage.set !== 2) return
    const x = truckX(progress.get())
    const now = Math.abs(x - pace.current.x) / Math.max(dt, 1 / 120)
    pace.current.x = x
    pace.current.speed = MathUtils.damp(pace.current.speed, Math.min(now, 14), 4, Math.min(dt, 0.05))
    const strength = MathUtils.clamp((pace.current.speed - 0.4) / 6, 0, 1)
    puffs.current!.visible = strength > 0.01
    puffs.current!.children.forEach((child, i) => {
      const d = looks[i]
      const age = (clock.elapsedTime * 1.25 + d.lag) % 1
      child.position.set(x - 1.45 - age * 2.4, 0.07 + age * 0.34, LANE + d.side * (0.6 + age))
      child.scale.setScalar(d.size * (0.45 + age * 1.5))
      d.material.opacity = Math.sin(age * Math.PI) * 0.34 * strength
    })
  })
  return (
    <group ref={puffs}>
      {looks.map((d, i) => (
        <sprite key={i} material={d.material} />
      ))}
    </group>
  )
}

export function StreetScene({ progress }: { progress: MotionValue<number> }) {
  const truck = useRef<Group>(null)
  const parcel = useRef<Group>(null)
  const ripple = useRef<Mesh>(null)
  const door = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (stage.set !== 2) return
    const p = progress.get()
    const x = truckX(p)
    // a little engine shake while it is moving
    const rolling = p < T.driveEnd - 0.014 ? 1 : 0
    truck.current!.position.set(x, Math.abs(Math.sin(clock.elapsedTime * 17)) * 0.006 * rolling, LANE)
    // braking throws the nose down, then it rocks back and settles
    const braked = MathUtils.clamp((p - T.driveEnd + 0.017) / 0.036, 0, 1)
    truck.current!.rotation.z = -Math.sin(braked * Math.PI * 3) * (1 - braked) ** 2 * 0.024
    const b = parcel.current!
    boxPose(p, b.position, b.quaternion)
    // on the way, it rides in the back of the truck
    if (p < T.driveEnd + 0.02) {
      b.position.x += x - truckX(T.landAt - 0.1)
      b.position.y += truck.current!.position.y
    }
    const settle = MathUtils.clamp((p - T.landAt) / 0.02, 0, 1)
    const ring = ripple.current!
    ring.visible = settle > 0 && settle < 1
    ring.scale.setScalar(0.3 + (1 - (1 - settle) ** 3) * 1.4)
    ;(ring.material as MeshBasicMaterial).opacity = (1 - settle) ** 2 * 0.75
    door.current!.rotation.y = 1.75 * seg(p, T.landAt + 0.016, T.landAt + 0.045)
  })

  const rest = useMemo(() => thudAt(ROLLS), [])

  return (
    <group>
      <Ground />
      <Grass />
      <Planting />
      <Fences />
      <Hills />
      <group position={[0, 0, -4]}>
        <Villa door={door} />
      </group>
      <NeighborHouse at={[-27.5, 0, -4.6]} wall="#d9b28c" roof="#4d5a63" door="#8c2f24" />
      <NeighborHouse at={[-20.4, 0, -5.1]} wall="#e8dcc2" roof="#7a463a" door="#1f4e6b" />
      <NeighborHouse at={[-12.8, 0, -5.2]} wall="#b9877a" roof="#3f4a4f" door="#f0e2c4" />
      <NeighborHouse at={[-7.4, 0, -5.6]} wall="#d8c48a" roof="#5c4a45" door="#0f4f4b" />
      <NeighborHouse at={[7.4, 0, -5.4]} wall="#8fa6bd" roof="#4a3f45" door="#c9462f" />
      <NeighborHouse at={[13.9, 0, -4.9]} wall="#e6cfae" roof="#556259" door="#33415c" />
      <NeighborHouse at={[21, 0, -5.3]} wall="#c7bfd0" roof="#6b4238" door="#0f4f4b" />
      <StreetLamp at={[-21.5, 0, -0.75]} />
      <StreetLamp at={[-11, 0, -0.75]} />
      <StreetLamp at={[-3.3, 0, -0.75]} />
      <StreetLamp at={[8.5, 0, -0.75]} />
      <Mailbox />
      <Motes />
      <group ref={truck}>
        <Truck doors={() => truckDoors(progress.get())} />
      </group>
      <Ramp progress={progress} />
      <group ref={parcel}>
        <Carton scale={ROLL_SCALE} centred />
      </group>
      <Thuds progress={progress} />
      <RoadDust progress={progress} />
      <mesh ref={ripple} position={[rest.x, rest.y + 0.008, rest.z]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.52, 0.58, 80]} />
        <meshBasicMaterial color="#ffd58a" transparent depthWrite={false} blending={AdditiveBlending} />
      </mesh>
    </group>
  )
}
