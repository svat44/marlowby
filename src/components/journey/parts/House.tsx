import { useMemo } from 'react'
import { ExtrudeGeometry, Shape } from 'three'
import { litWindow, shingles, siding, tiled } from '../lib/textures'
import type { V3 } from '../lib/util'
import { Solid } from './Solid'

const TRIM = '#fbf4e6'

function Window({ at, w = 0.72, h = 0.92, shutters }: { at: V3; w?: number; h?: number; shutters?: string }) {
  return (
    <group position={at}>
      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={litWindow()} emissive="#ffffff" emissiveMap={litWindow()} emissiveIntensity={0.42} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#bfe0ff" metalness={1} roughness={0.05} transparent opacity={0.2} depthWrite={false} />
      </mesh>
      {[1, -1].map((s) => (
        <group key={s}>
          <Solid size={[w + 0.14, 0.07, 0.08]} at={[0, s * (h / 2 + 0.025), 0.03]} radius={0.012} color={TRIM} />
          <Solid size={[0.07, h, 0.08]} at={[s * (w / 2 + 0.025), 0, 0.03]} radius={0.012} color={TRIM} />
        </group>
      ))}
      <Solid size={[0.028, h, 0.03]} at={[0, 0, 0.038]} color={TRIM} />
      <Solid size={[w, 0.028, 0.03]} at={[0, 0.04, 0.038]} color={TRIM} />
      <Solid size={[w + 0.22, 0.06, 0.15]} at={[0, -h / 2 - 0.075, 0.06]} radius={0.015} color={TRIM} />
      {shutters &&
        [1, -1].map((s) => (
          <group key={s} position={[s * (w / 2 + 0.18), 0, 0.03]}>
            <Solid size={[0.2, h + 0.06, 0.04]} radius={0.01} color={shutters} />
            {Array.from({ length: 9 }, (_, i) => (
              <Solid key={i} size={[0.15, 0.028, 0.02]} at={[0, -h / 2 + 0.09 + (i * (h - 0.14)) / 8, 0.026]} rot={[0.35, 0, 0]} color={shutters} />
            ))}
          </group>
        ))}
    </group>
  )
}

/** Triangle wall under the roof, plus two overhanging shingled slopes. */
function Gable({ width, rise, y, depth, wall, roof }: { width: number; rise: number; y: number; depth: number; wall: string; roof: string }) {
  const triangle = useMemo(() => {
    const s = new Shape()
    s.moveTo(-width / 2, 0)
    s.lineTo(width / 2, 0)
    s.lineTo(0, rise)
    s.closePath()
    return new ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false })
  }, [width, rise])
  const wallMap = useMemo(() => tiled(siding(), 1, 1), [])
  const run = width / 2 + 0.28
  const angle = Math.atan2(rise, width / 2)
  const length = run / Math.cos(angle)
  return (
    <group position={[0, y, 0]}>
      <mesh geometry={triangle} position={[0, 0, -0.08]} castShadow receiveShadow>
        <meshStandardMaterial color={wall} map={wallMap} roughness={0.85} />
      </mesh>
      {[1, -1].map((s) => (
        <group key={s} position={[(s * run) / 2, rise - (run / 2) * Math.tan(angle) + 0.07, -depth / 2 + 0.22]} rotation={[0, 0, -s * angle]}>
          <Solid size={[length, 0.09, depth + 0.3]} map={shingles()} bump={shingles()} bumpScale={1.4} tile={1.1} color={roof} rough={0.9} />
          <Solid size={[length, 0.12, 0.07]} at={[0, -0.045, (depth + 0.3) / 2]} radius={0.014} color={TRIM} />
        </group>
      ))}
      <Solid size={[0.13, 0.09, depth + 0.34]} at={[0, rise + 0.14, -depth / 2 + 0.22]} radius={0.04} color={roof} />
    </group>
  )
}

/** A simpler neighbour, so the street feels lived in. */
export function NeighborHouse({ at, wall, roof, door }: { at: V3; wall: string; roof: string; door: string }) {
  return (
    <group position={at}>
      <Solid size={[3.4, 2.1, 1.7]} at={[0, 1.05, -0.85]} map={siding()} tile={1} color={wall} rough={0.85} />
      <Gable width={3.4} rise={1.05} y={2.1} depth={1.7} wall={wall} roof={roof} />
      <Window at={[-1.05, 1.15, 0.01]} w={0.62} h={0.76} />
      <Window at={[1.05, 1.15, 0.01]} w={0.62} h={0.76} />
      <Solid size={[0.66, 1.34, 0.08]} at={[0, 0.7, 0.02]} radius={0.015} color={door} rough={0.45} />
      <Solid size={[0.84, 0.09, 0.14]} at={[0, 1.42, 0.05]} radius={0.015} color={TRIM} />
      <Solid size={[1.1, 0.1, 0.5]} at={[0, 0.05, 0.25]} radius={0.015} color="#bcb5a9" />
    </group>
  )
}
