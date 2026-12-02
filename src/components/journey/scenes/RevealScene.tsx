import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending, BufferGeometry, Float32BufferAttribute, MathUtils, MeshBasicMaterial, PointsMaterial,
  type Group, type Mesh,
} from 'three'
import { CITIES } from '../data'
import { beamMaterial } from '../lib/beam'
import { softDot } from '../lib/textures'
import { rng, seg } from '../lib/util'
import { WOOD, WoodBox } from '../parts/WoodBox'

/* The box on its own in the dark. Everything here runs on the clock, from the moment a box is picked. */

export type Reveal = {
  /** Which city is on the stage, if any. */
  city: number | null
  /** Seconds since it appeared. */
  t: number
  /** 0 is a black screen; used to dip between the room and the stage. */
  fade: number
}

const ss = (t: number, a: number, b: number) => MathUtils.smoothstep(t, a, b)

/** The beats of the opening, in seconds. */
export function opening(t: number) {
  return {
    appear: ss(t, 0.05, 1.1),
    // the box holds its breath, trembles, and light leaks from the seam
    tension: ss(t, 0.85, 1.85) * (1 - ss(t, 2.02, 2.16)),
    seam: ss(t, 0.8, 2.05) * (1 - ss(t, 2.1, 2.55)),
    open: MathUtils.clamp((t - 2.05) / 2.5, 0, 1),
    // a flash as the lid goes, which dies away so the greeting inside can be read
    burst: ss(t, 2.05, 2.34) * (1 - ss(t, 2.5, 4.1)),
    spill: ss(t, 2.05, 2.4),
    since: t - 2.1,
  }
}

/** How large the box is on the stage, and the height of the gap under its lid. */
const GROWN = 2.75
const SEAM = WOOD.seam * GROWN
const SPARKS = 230

function cloud(count: number, place: (r: () => number) => [number, number, number], seed: number) {
  const r = rng(seed)
  const at: number[] = []
  for (let i = 0; i < count; i++) at.push(...place(r))
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(at, 3))
}

export function RevealScene({ reveal, focus }: { reveal: { current: Reveal }; focus: { current: number | null } }) {
  const [city, setCity] = useState(0)
  const open = useRef(0)
  const box = useRef<Group>(null)
  const ring = useRef<Mesh>(null)

  const fx = useMemo(() => {
    const dot = softDot()
    const glow = (color: string) => new MeshBasicMaterial({ map: dot, color, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })
    const points = (color: string, size: number) => new PointsMaterial({ map: dot, color, size, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })
    const r = rng(512)
    return {
      key: beamMaterial('#ffe2bd', 'top'),
      inner: beamMaterial('#ffc66a', 'bottom'),
      pool: glow('#ffd9a6'),
      well: glow('#ffca70'),
      seam: glow('#ffe0a0'),
      ring: new MeshBasicMaterial({ color: '#ffcd7c', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }),
      dust: points('#ffe6c4', 0.026),
      sparkLook: points('#ffd17a', 0.052),
      motes: cloud(300, (rr) => {
        const y = rr() * 3.8
        const reach = (0.25 + (1 - y / 4.4) * 1.1) * Math.sqrt(rr())
        const a = rr() * Math.PI * 2
        return [Math.cos(a) * reach, y, Math.sin(a) * reach]
      }, 88),
      sparks: cloud(SPARKS, () => [0, -9, 0], 1),
      seeds: Array.from({ length: SPARKS }, () => ({ x: (r() - 0.5) * 0.7, z: (r() - 0.5) * 0.7, rise: 0.55 + r() * 1.5, spread: 0.2 + r() * 1.1, phase: r(), pace: 0.28 + r() * 0.34, sway: r() * 6.3 })),
    }
  }, [])
  const motes = useRef<Group>(null)

  useFrame(({ clock }) => {
    const { city: wanted, t } = reveal.current
    if (wanted === null) return
    if (wanted !== city) setCity(wanted)
    const beat = opening(t)
    const time = clock.elapsedTime
    open.current = beat.open

    const b = box.current!
    const shake = beat.tension * beat.tension
    // it turns to face you as the light finds it
    b.rotation.set(0, (1 - ss(t, 0, 2.0)) * 0.75, Math.sin(t * 47) * 0.014 * shake)
    b.position.set(Math.sin(t * 61) * 0.007 * shake, Math.abs(Math.sin(t * 29)) * 0.018 * shake, 0)

    fx.key.uniforms.power.value = 0.34 * beat.appear * (1 - beat.burst * 0.35)
    fx.inner.uniforms.power.value = beat.burst * 0.46 + beat.spill * 0.035
    fx.pool.opacity = 0.2 * beat.appear
    fx.well.opacity = beat.spill * (0.07 + beat.burst * 0.68)
    fx.seam.opacity = beat.seam * (0.75 + Math.sin(t * 23) * 0.25)
    fx.dust.opacity = 0.6 * beat.appear
    motes.current!.position.y = Math.sin(time * 0.21) * 0.09
    motes.current!.rotation.y = time * 0.035

    // sparks pour up out of the box: a rush at first, then a slow, steady drift
    fx.sparkLook.opacity = beat.since > 0 ? Math.min(1, beat.since * 5) * (0.55 + beat.burst * 0.45) : 0
    const at = fx.sparks.attributes.position
    for (let i = 0; i < SPARKS; i++) {
      const s = fx.seeds[i]
      const first = beat.since * (s.pace + 0.35)
      const age = first < 1 ? Math.max(first, 0) : ((beat.since * s.pace + s.phase) % 1)
      if (beat.since <= 0) {
        at.setXYZ(i, 0, -9, 0)
        continue
      }
      const eased = 1 - (1 - age) ** 2
      at.setXYZ(
        i,
        s.x * (1 + eased * s.spread * 1.8) + Math.sin(time * 1.7 + s.sway) * 0.05 * eased,
        SEAM - 0.02 + eased * s.rise * (first < 1 ? 1.5 : 1),
        s.z * (1 + eased * s.spread * 1.1) + Math.cos(time * 1.3 + s.sway) * 0.05 * eased,
      )
    }
    at.needsUpdate = true

    const wave = MathUtils.clamp(beat.since / 1.15, 0, 1)
    ring.current!.visible = wave > 0 && wave < 1
    ring.current!.scale.setScalar(0.55 + (1 - (1 - wave) ** 3) * 3.4)
    fx.ring.opacity = (1 - wave) ** 2 * 0.55 * seg(wave, 0, 0.08)
  })

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.31, 0]} receiveShadow>
        <circleGeometry args={[22, 72]} />
        <meshStandardMaterial color="#071110" roughness={0.4} metalness={0.45} />
      </mesh>
      <mesh position={[0, -0.155, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.18, 1.26, 0.31, 96]} />
        <meshStandardMaterial color="#0e1b1a" roughness={0.46} metalness={0.5} />
      </mesh>
      {[
        [1.18, -0.002],
        [1.27, -0.3],
      ].map(([radius, y]) => (
        <mesh key={radius} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius, 0.011, 10, 160]} />
          <meshStandardMaterial color="#c9974e" metalness={1} roughness={0.26} emissive="#8a5f26" emissiveIntensity={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} material={fx.pool}>
        <planeGeometry args={[2.9, 2.9]} />
      </mesh>
      <mesh position={[0, 2.35, 0]} material={fx.key}>
        <cylinderGeometry args={[0.16, 1.5, 4.7, 72, 1, true]} />
      </mesh>
      <group ref={motes}>
        <points geometry={fx.motes} material={fx.dust} />
      </group>

      <group ref={box}>
        <group scale={GROWN}>
          <WoodBox city={city} filled open={() => open.current} focus={() => focus.current} />
        </group>
        {/* light leaking from under the lid just before it lifts */}
        {[0, 1, 2, 3].map((side) => {
          const [out, along] = side % 2 ? [WOOD.halfWide, WOOD.halfDeep] : [WOOD.halfDeep, WOOD.halfWide]
          return (
            <group key={side} rotation={[0, (side * Math.PI) / 2, 0]}>
              <mesh position={[0, SEAM, out * GROWN + 0.014]} material={fx.seam}>
                <planeGeometry args={[along * GROWN * 2.5, 0.11]} />
              </mesh>
            </group>
          )
        })}
      </group>

      <mesh position={[0, SEAM + 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={fx.well}>
        <planeGeometry args={[1.35, 0.9]} />
      </mesh>
      <mesh position={[0, 1.78, -0.08]} material={fx.inner}>
        <cylinderGeometry args={[1.05, 0.36, 2.5, 72, 1, true]} />
      </mesh>
      <points geometry={fx.sparks} material={fx.sparkLook} frustumCulled={false} />
      <mesh ref={ring} position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={fx.ring}>
        <ringGeometry args={[0.62, 0.66, 96]} />
      </mesh>
      {/* a low glow in the city's colour behind the plinth */}
      <mesh position={[0, 1.1, -3.2]}>
        <planeGeometry args={[8.5, 5]} />
        <meshBasicMaterial map={softDot()} color={CITIES[city].accent} transparent opacity={0.13} depthWrite={false} blending={AdditiveBlending} />
      </mesh>
    </group>
  )
}
