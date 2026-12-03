import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { stage } from '../lib/active'
import { MeshStandardMaterial, type Group } from 'three'
import { wood } from '../lib/textures'
import { instanced, rng, type Inst, type V3 } from '../lib/util'
import { BOX, DECK, TAIL } from '../path'
import { useCartonParts } from './Carton'
import { Solid } from './Solid'

/* The truck's load space, built in code so its doors can open: walls, floor, two hinged doors and the parcels. */

const NOSE = 0.46
const HALF = 0.486
const FLOOR = DECK
const TOP = 1.535
const SKIN = 0.024
const LONG = NOSE - TAIL
const MID = (NOSE + TAIL) / 2
const CREAM = '#f1e9d8'
const METAL = '#cdd2d4'

function Shell() {
  return (
    <>
      <Solid size={[LONG, 0.04, HALF * 2]} at={[MID, FLOOR - 0.022, 0]} color="#2c3134" metal={0.6} rough={0.5} />
      <Solid size={[LONG, 0.035, HALF * 2]} at={[MID, TOP - 0.016, 0]} radius={0.012} color={CREAM} rough={0.4} />
      {[1, -1].map((s) => (
        <group key={s}>
          <Solid size={[LONG, TOP - FLOOR, SKIN]} at={[MID, (TOP + FLOOR) / 2, s * (HALF - SKIN / 2)]} color={CREAM} rough={0.38} metal={0.05} />
          {/* ribbed lining */}
          {Array.from({ length: 9 }, (_, i) => TAIL + 0.14 + i * 0.235).map((x) => (
            <Solid key={x} size={[0.03, TOP - FLOOR - 0.06, 0.01]} at={[x, (TOP + FLOOR) / 2, s * (HALF - SKIN - 0.004)]} color={METAL} metal={0.7} rough={0.4} />
          ))}
          <Solid size={[LONG, 0.04, 0.012]} at={[MID, FLOOR + 0.3, s * (HALF - SKIN - 0.008)]} color="#9aa1a4" metal={0.8} rough={0.35} />
          {/* frame round the back opening */}
          <Solid size={[0.05, TOP - FLOOR + 0.03, 0.04]} at={[TAIL + 0.016, (TOP + FLOOR) / 2, s * (HALF - 0.014)]} radius={0.008} color="#aeb4b6" metal={0.85} rough={0.32} />
        </group>
      ))}
      <Solid size={[SKIN, TOP - FLOOR, HALF * 2]} at={[NOSE - SKIN / 2, (TOP + FLOOR) / 2, 0]} color={CREAM} rough={0.4} />
      <Solid size={[0.05, 0.05, HALF * 2]} at={[TAIL + 0.016, TOP - 0.03, 0]} radius={0.008} color="#aeb4b6" metal={0.85} rough={0.32} />
      <Solid size={[0.07, 0.045, HALF * 2]} at={[TAIL + 0.006, FLOOR - 0.024, 0]} radius={0.01} color="#aeb4b6" metal={0.85} rough={0.35} />
    </>
  )
}

/** One rear door. It swings right round to lie along the side of the truck. */
function Door({ side }: { side: 1 | -1 }) {
  const tall = TOP - FLOOR - 0.05
  return (
    <group position={[0, (TOP + FLOOR) / 2 - 0.012, 0]}>
      <Solid size={[0.028, tall, HALF - 0.012]} at={[-0.004, 0, (-side * HALF) / 2]} radius={0.008} color={CREAM} rough={0.38} />
      {[0.12, 0.36].map((z) => (
        <group key={z} position={[-0.028, 0, -side * z]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.008, 0.008, tall - 0.03, 10]} />
            <meshStandardMaterial color={METAL} metalness={0.95} roughness={0.28} />
          </mesh>
          {[-0.42, 0, 0.42].map((y) => (
            <Solid key={y} size={[0.022, 0.03, 0.05]} at={[0.004, y * tall, 0]} radius={0.006} color="#8f9699" metal={0.9} rough={0.35} />
          ))}
        </group>
      ))}
      <Solid size={[0.02, 0.028, 0.12]} at={[-0.038, -0.16, -side * 0.38]} radius={0.008} color="#23282a" metal={0.8} rough={0.35} />
      {/* brand stripe carries across the back */}
      <Solid size={[0.004, 0.07, HALF - 0.02]} at={[-0.02, -0.34, (-side * HALF) / 2]} color="#dd5c42" rough={0.45} />
    </group>
  )
}

type Crate = { at: V3; size: V3; turn: number }

/** Rows of parcels filling the truck, with room by the doors for ours. */
function stack() {
  const r = rng(206)
  const list: Crate[] = []
  const column = (x: number, z: number, deep: number, wide: number, heights: number[]) => {
    let y = FLOOR
    for (const h of heights) {
      list.push({ at: [x + (r() - 0.5) * 0.025, y, z + (r() - 0.5) * 0.008], size: [deep - r() * 0.03, h - 0.006, wide - r() * 0.015], turn: (r() - 0.5) * 0.07 })
      y += h
    }
  }
  const rows = [
    [[0.34, 0.31, 0.28], [0.28, 0.24, 0.2, 0.17], [0.38, 0.3, 0.2]],
    [[0.27, 0.27, 0.25, 0.17], [0.4, 0.33, 0.23], [0.25, 0.3, 0.22, 0.18]],
    [[0.36, 0.32, 0.29], [0.3, 0.24, 0.22, 0.2], [0.33, 0.35, 0.28]],
    [[0.3, 0.28, 0.22, 0.17], [0.38, 0.36, 0.24], [0.29, 0.27, 0.26, 0.15]],
  ]
  rows.forEach((row, i) => row.forEach((heights, j) => column(-0.97 + i * 0.4, (j - 1) * 0.297, 0.38, 0.29, heights)))
  return list
}

/** Every parcel in the load, each part of the box model drawn once for all of them. */
function Parcels() {
  const parts = useCartonParts()
  const meshes = useMemo(() => {
    const list: Inst[] = stack().map((c) => ({
      p: c.at,
      // turned end-on, so the long side of each box runs front to back
      r: [0, Math.PI / 2 + c.turn, 0],
      s: [c.size[2] / BOX.w, c.size[1] / BOX.h, c.size[0] / BOX.long],
    }))
    return parts.map((part) => instanced(part.geometry, part.material, list, { cast: true, receive: true }))
  }, [parts])
  return (
    <>
      {meshes.map((mesh, i) => (
        <primitive key={i} object={mesh} />
      ))}
    </>
  )
}

export function Cargo({ doors }: { doors: () => number }) {
  const left = useRef<Group>(null)
  const right = useRef<Group>(null)
  const deck = useMemo(() => wood('cargo', [164, 122, 84], 6), [])
  const strip = useMemo(() => new MeshStandardMaterial({ color: '#fff4de', emissive: '#ffd9a0', emissiveIntensity: 0 }), [])

  useFrame(() => {
    if (stage.set !== 2) return
    const open = doors()
    // the near door leads by a moment, as if opened by hand one at a time
    left.current!.rotation.y = 4.28 * Math.min(1, open * 1.18)
    right.current!.rotation.y = -4.28 * Math.max(0, open * 1.18 - 0.18)
    strip.emissiveIntensity = 3.2 * open
  })

  return (
    <group>
      <Shell />
      <Solid size={[LONG - 0.06, 0.008, HALF * 2 - 0.07]} at={[MID, FLOOR + 0.002, 0]} map={deck} tile={0.8} rough={0.7} />
      {[-1.25, -0.55, 0.12].map((x) => (
        <mesh key={x} position={[x, TOP - 0.042, 0]} material={strip}>
          <boxGeometry args={[0.06, 0.012, 0.5]} />
        </mesh>
      ))}
      <Parcels />
      <group ref={left} position={[TAIL - 0.012, 0, HALF]}>
        <Door side={1} />
      </group>
      <group ref={right} position={[TAIL - 0.012, 0, -HALF]}>
        <Door side={-1} />
      </group>
    </group>
  )
}
