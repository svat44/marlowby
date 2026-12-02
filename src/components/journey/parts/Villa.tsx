import { useMemo, type RefObject } from 'react'
import {
  BufferGeometry, CylinderGeometry, Euler, ExtrudeGeometry, Float32BufferAttribute, Matrix4, MeshStandardMaterial,
  Path, Quaternion, Shape, ShapeGeometry, TorusGeometry, Vector3, type Group,
} from 'three'
import { grain, litWindow, plaster, poster, stone, tiled, welcomeMat, wood } from '../lib/textures'
import { instanced, rng, type Inst, type V3 } from '../lib/util'
import { Solid } from './Solid'

/*
 * Our own design, drawn entirely in code. The style (pale stucco, clay tile roofs, dark iron windows)
 * was suggested by a photo-scan the team liked; none of that file's shapes or pictures are used.
 */

const STUCCO = '#efe5d3'
const STONE = '#d9c7a6'
const IRON = '#1d2021'
const CLAY = ['#b4583a', '#a54c31', '#c26844', '#9a432c', '#bb6038', '#cc7850']

const wall = { map: plaster(), bump: grain(), bumpScale: 0.5, tile: 1.6, color: STUCCO, rough: 0.92 } as const

function Block({ size, at }: { size: V3; at: V3 }) {
  return <Solid size={size} at={at} {...wall} />
}

/**
 * One slope of a tiled roof. The eave runs along x at z = 0 and the slope climbs toward -z.
 * `eave` and `ridge` are half-widths, so a hip roof narrows as it rises.
 */
function Slope({ eave, ridge, run, rise, at, yaw = 0, seed }: { eave: number; ridge: number; run: number; rise: number; at: V3; yaw?: number; seed: number }) {
  const { deck, tiles } = useMemo(() => {
    const deck = new BufferGeometry()
    deck.setAttribute('position', new Float32BufferAttribute([-eave, 0, 0, eave, 0, 0, ridge, rise, -run, -eave, 0, 0, ridge, rise, -run, -ridge, rise, -run], 3))
    deck.computeVertexNormals()

    const length = Math.hypot(run, rise)
    const up = new Vector3(0, rise, -run).normalize()
    const out = new Vector3(0, run, rise).normalize()
    const across = new Vector3().crossVectors(up, out)
    const turn = new Euler().setFromQuaternion(new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across, up, out)))
    const r = rng(seed)
    const wide = 0.105
    const long = 0.19
    const rows = Math.ceil(length / long)
    const list: Inst[] = []
    for (let row = 0; row < rows; row++) {
      const s = Math.min((row + 0.5) * long, length - long * 0.4) / length
      const half = eave + (ridge - eave) * s
      const count = Math.max(1, Math.round((half * 2) / wide))
      for (let i = 0; i < count; i++) {
        const x = -half + ((i + 0.5) / count) * half * 2
        list.push({
          p: [x, rise * s + out.y * 0.012, -run * s + out.z * 0.012],
          r: [turn.x, turn.y, turn.z],
          c: CLAY[Math.floor(r() * CLAY.length)],
        })
      }
    }
    // half-round clay tiles, a little wider at the lower end so each row laps the next
    const tile = new CylinderGeometry(wide * 0.45, wide * 0.55, long * 1.12, 9, 1, true, -Math.PI / 2, Math.PI)
    const material = new MeshStandardMaterial({ roughness: 0.78, bumpMap: grain(), bumpScale: 0.8, side: 2 })
    return { deck, tiles: instanced(tile, material, list, { cast: true, receive: true }) }
  }, [eave, ridge, run, rise, seed])

  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <mesh geometry={deck} castShadow receiveShadow>
        <meshStandardMaterial color="#7d3522" roughness={0.9} side={2} />
      </mesh>
      <primitive object={tiles} />
    </group>
  )
}

/** A four-sided clay roof over a rectangle, with a rounded ridge cap and a timber fascia. */
function HipRoof({ x, y, front, back, width, rise, seed }: { x: number; y: number; front: number; back: number; width: number; rise: number; seed: number }) {
  const depth = front - back
  const run = depth / 2
  const half = width / 2
  const ridge = Math.max(half - run, 0.04)
  const middle = front - run
  return (
    <group position={[x, y, 0]}>
      <Slope eave={half} ridge={ridge} run={run} rise={rise} at={[0, 0, front]} seed={seed} />
      <Slope eave={half} ridge={ridge} run={run} rise={rise} at={[0, 0, back]} yaw={Math.PI} seed={seed + 1} />
      <Slope eave={run} ridge={0.02} run={half - ridge} rise={rise} at={[half, 0, middle]} yaw={Math.PI / 2} seed={seed + 2} />
      <Slope eave={run} ridge={0.02} run={half - ridge} rise={rise} at={[-half, 0, middle]} yaw={-Math.PI / 2} seed={seed + 3} />
      <mesh position={[0, rise + 0.035, middle]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.062, 0.062, ridge * 2 + 0.1, 14]} />
        <meshStandardMaterial color="#a04a30" roughness={0.75} />
      </mesh>
      {[front, back].map((z) => (
        <Solid key={z} size={[width + 0.03, 0.075, 0.07]} at={[0, -0.03, z]} radius={0.016} color="#5a3a26" rough={0.6} />
      ))}
      {[-half, half].map((edge) => (
        <Solid key={edge} size={[0.07, 0.075, depth]} at={[edge, -0.03, middle]} radius={0.016} color="#5a3a26" rough={0.6} />
      ))}
    </group>
  )
}

function archShape(w: number, h: number) {
  const s = new Shape()
  const r = w / 2
  s.moveTo(-r, -h / 2)
  s.lineTo(r, -h / 2)
  s.lineTo(r, h / 2 - r)
  s.absarc(0, h / 2 - r, r, 0, Math.PI, false)
  s.lineTo(-r, -h / 2)
  return s
}

/** A flat arched band: the outer arch with a smaller one cut out of it. */
function archRing(w: number, h: number, thick: number, depth: number) {
  const s = archShape(w + thick * 2, h + thick * 2)
  const hole = new Path()
  hole.setFromPoints(archShape(w, h).getPoints(28))
  s.holes.push(hole)
  return new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 28 })
}

function pane(shape: Shape, w: number, h: number) {
  const g = new ShapeGeometry(shape, 28)
  const at = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / w + 0.5, at.getY(i) / h + 0.5)
  return g
}

/** A warmly lit arched window in a black iron frame with a pale stone surround. */
function ArchWindow({ at, w, h, bars = 1 }: { at: V3; w: number; h: number; bars?: number }) {
  const parts = useMemo(
    () => ({ glass: pane(archShape(w, h), w, h), frame: archRing(w - 0.05, h - 0.05, 0.045, 0.05), surround: archRing(w + 0.04, h + 0.04, 0.07, 0.035) }),
    [w, h],
  )
  const spring = h / 2 - w / 2
  return (
    <group position={at}>
      <mesh geometry={parts.glass} position={[0, 0, 0.014]}>
        <meshStandardMaterial map={litWindow()} emissive="#ffffff" emissiveMap={litWindow()} emissiveIntensity={0.72} roughness={0.4} />
      </mesh>
      <mesh geometry={parts.glass} position={[0, 0, 0.026]}>
        <meshStandardMaterial color="#9cc4ea" metalness={1} roughness={0.04} transparent opacity={0.2} depthWrite={false} />
      </mesh>
      <mesh geometry={parts.surround} position={[0, 0, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={STONE} map={stone()} roughness={0.85} />
      </mesh>
      <mesh geometry={parts.frame} position={[0, 0, 0.012]} castShadow>
        <meshStandardMaterial color={IRON} metalness={0.6} roughness={0.42} />
      </mesh>
      {Array.from({ length: bars }, (_, i) => -w / 2 + ((i + 1) * w) / (bars + 1)).map((x) => (
        <Solid key={x} size={[0.022, h - 0.05, 0.028]} at={[x, -0.01, 0.042]} color={IRON} metal={0.6} rough={0.42} />
      ))}
      {[spring, spring - 0.34, spring - 0.68, spring - 1.02].filter((y) => y > -h / 2 + 0.16).map((y) => (
        <Solid key={y} size={[w - 0.04, 0.022, 0.028]} at={[0, y, 0.042]} color={IRON} metal={0.6} rough={0.42} />
      ))}
      <Solid size={[w + 0.26, 0.075, 0.17]} at={[0, -h / 2 - 0.07, 0.06]} radius={0.018} color={STONE} map={stone()} rough={0.85} />
    </group>
  )
}

/** Black iron railing, running along x. */
function Railing({ at, width, height = 0.36, yaw = 0 }: { at: V3; width: number; height?: number; yaw?: number }) {
  const posts = Math.max(2, Math.round(width / 0.11))
  const scroll = useMemo(() => new TorusGeometry(0.048, 0.008, 8, 24), [])
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <Solid size={[width, 0.035, 0.045]} at={[0, height, 0]} radius={0.012} color={IRON} metal={0.75} rough={0.35} />
      <Solid size={[width, 0.022, 0.03]} at={[0, 0.045, 0]} color={IRON} metal={0.75} rough={0.35} />
      {Array.from({ length: posts + 1 }, (_, i) => -width / 2 + (i * width) / posts).map((x) => (
        <Solid key={x} size={[0.016, height, 0.016]} at={[x, height / 2, 0]} color={IRON} metal={0.75} rough={0.35} />
      ))}
      {Array.from({ length: Math.floor(width / 0.33) }, (_, i) => -width / 2 + 0.22 + i * 0.33).map((x) => (
        <mesh key={x} geometry={scroll} position={[x, height * 0.55, 0]}>
          <meshStandardMaterial color={IRON} metalness={0.75} roughness={0.35} />
        </mesh>
      ))}
    </group>
  )
}

function Lantern({ at }: { at: V3 }) {
  return (
    <group position={at}>
      <Solid size={[0.045, 0.045, 0.11]} at={[0, 0.17, -0.03]} color={IRON} metal={0.8} rough={0.4} />
      <Solid size={[0.13, 0.04, 0.13]} at={[0, 0.125, 0.02]} radius={0.014} color={IRON} metal={0.8} rough={0.4} />
      <Solid size={[0.085, 0.18, 0.085]} at={[0, 0.01, 0.02]} radius={0.02} color="#ffe1a2" glow="#ffbb55" glowPower={4.2} />
      <Solid size={[0.105, 0.03, 0.105]} at={[0, -0.095, 0.02]} radius={0.012} color={IRON} metal={0.8} rough={0.4} />
    </group>
  )
}

/** Square porch pillar on a stone foot. */
function Pillar({ x }: { x: number }) {
  return (
    <group position={[x, 0, 1.18]}>
      <Solid size={[0.28, 0.42, 0.28]} at={[0, 0.5, 0]} color={STONE} map={stone()} tile={0.6} rough={0.9} />
      <Solid size={[0.33, 0.065, 0.33]} at={[0, 0.74, 0]} radius={0.018} color={STONE} map={stone()} rough={0.85} />
      <Block size={[0.19, 1.62, 0.19]} at={[0, 1.58, 0]} />
      <Solid size={[0.27, 0.08, 0.27]} at={[0, 2.42, 0]} radius={0.018} color={STONE} map={stone()} rough={0.85} />
    </group>
  )
}

/** The arched walnut front door. It is hinged on the left and swings inward. */
function Door({ hinge }: { hinge: RefObject<Group> }) {
  const walnut = useMemo(() => {
    const t = tiled(wood('walnut', [112, 68, 40], 7), 1, 1)
    t.center.set(0.5, 0.5)
    t.rotation = Math.PI / 2
    return t
  }, [])
  return (
    <group ref={hinge} position={[-0.47, 0.3, 0.02]}>
      <group position={[0.47, 0.93, 0]}>
        <Solid size={[0.94, 1.86, 0.07]} radius={0.012} map={walnut} color="#c9a184" rough={0.42} />
        {[-0.2, 0.2].flatMap((x) =>
          [
            [-0.5, 0.58],
            [0.24, 0.72],
          ].map(([y, h]) => (
            <group key={`${x}${y}`} position={[x, y, 0.042]}>
              <Solid size={[0.3, h, 0.022]} radius={0.01} map={walnut} color="#a67a5c" rough={0.42} />
              <Solid size={[0.2, h - 0.12, 0.018]} at={[0, 0, 0.016]} radius={0.008} map={walnut} color="#c9a184" rough={0.4} />
            </group>
          )),
        )}
        {[-0.72, 0.76].map((y) => (
          <Solid key={y} size={[0.9, 0.04, 0.02]} at={[-0.01, y, 0.046]} radius={0.008} color={IRON} metal={0.85} rough={0.35} />
        ))}
        <mesh position={[0.33, -0.08, 0.1]} castShadow>
          <torusGeometry args={[0.065, 0.012, 12, 32]} />
          <meshStandardMaterial color="#d9a94e" metalness={1} roughness={0.22} />
        </mesh>
        <mesh position={[0.33, -0.01, 0.09]}>
          <sphereGeometry args={[0.032, 20, 14]} />
          <meshStandardMaterial color="#d9a94e" metalness={1} roughness={0.22} />
        </mesh>
      </group>
    </group>
  )
}

/** A glowing half-moon of glass above the door, with a stone arch around the whole entrance. */
function Entrance() {
  const parts = useMemo(() => {
    const fan = new Shape()
    fan.moveTo(-0.47, 0)
    fan.lineTo(0.47, 0)
    fan.absarc(0, 0, 0.47, 0, Math.PI, false)
    return { glass: pane(fan, 0.94, 0.94), arch: archRing(1.08, 2.5, 0.15, 0.09), trim: archRing(0.95, 2.37, 0.05, 0.11) }
  }, [])
  return (
    <group>
      <mesh geometry={parts.glass} position={[0, 2.18, -0.02]}>
        <meshStandardMaterial color="#ffd894" emissive="#ffb352" emissiveIntensity={1.15} roughness={0.35} />
      </mesh>
      {[0.3, 0.7, 1.1, 1.5, 1.9, 2.3, 2.7].map((a) => (
        <Solid key={a} size={[0.45, 0.018, 0.025]} at={[Math.cos(a) * 0.225, 2.18 + Math.sin(a) * 0.225, 0]} rot={[0, 0, a]} color={IRON} metal={0.7} rough={0.4} />
      ))}
      <Solid size={[0.98, 0.07, 0.09]} at={[0, 2.18, 0.01]} radius={0.014} color={STONE} map={stone()} />
      {/* the arch rings start at floor level, so their lower rim sits hidden under the porch */}
      <mesh geometry={parts.arch} position={[0, 1.4, -0.015]} castShadow receiveShadow>
        <meshStandardMaterial color={STONE} map={stone()} roughness={0.85} />
      </mesh>
      <mesh geometry={parts.trim} position={[0, 1.4, -0.01]} castShadow>
        <meshStandardMaterial color="#eee0c4" roughness={0.8} />
      </mesh>
      <Solid size={[0.19, 0.27, 0.13]} at={[0, 2.76, 0.05]} radius={0.03} color={STONE} map={stone()} />
    </group>
  )
}

function Urn({ at, scale = 1 }: { at: V3; scale?: number }) {
  return (
    <group position={at} scale={scale}>
      <mesh position={[0, 0.15, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.085, 0.3, 28]} />
        <meshStandardMaterial color="#b2633d" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.15, 0.022, 10, 32]} />
        <meshStandardMaterial color="#b2633d" roughness={0.82} />
      </mesh>
    </group>
  )
}

/** Little lamps along the front walk. */
function PathLight({ at }: { at: V3 }) {
  return (
    <group position={at}>
      <Solid size={[0.028, 0.22, 0.028]} at={[0, 0.11, 0]} color={IRON} metal={0.7} rough={0.4} />
      <Solid size={[0.07, 0.05, 0.07]} at={[0, 0.24, 0]} radius={0.018} color="#ffe0a0" glow="#ffbc57" glowPower={5} />
      <Solid size={[0.12, 0.022, 0.12]} at={[0, 0.278, 0]} radius={0.01} color={IRON} metal={0.7} rough={0.4} />
    </group>
  )
}

/** The warm hallway seen through the doorway. */
function Hallway() {
  const deck = useMemo(() => wood('deck', [150, 108, 72], 9), [])
  return (
    <group>
      <Solid size={[1.7, 0.06, 2.2]} at={[0, 0.27, -1.25]} map={deck} tile={1.1} rough={0.6} />
      <Solid size={[1.7, 2.3, 0.08]} at={[0, 1.4, -2.35]} map={plaster()} tile={1.5} color="#e7b878" glow="#ffb35c" glowPower={0.45} />
      {[-0.86, 0.86].map((x) => (
        <Solid key={x} size={[0.06, 2.3, 2.2]} at={[x, 1.4, -1.25]} map={plaster()} bump={grain()} bumpScale={0.2} tile={1.5} color="#d9a86c" glow="#c9803c" glowPower={0.22} />
      ))}
      <Solid size={[0.46, 0.58, 0.04]} at={[0.18, 1.6, -2.29]} radius={0.012} color="#2a1c12" rough={0.45} />
      <mesh position={[0.18, 1.6, -2.265]}>
        <planeGeometry args={[0.4, 0.516]} />
        <meshStandardMaterial map={poster(0)} roughness={0.7} />
      </mesh>
      <Solid size={[0.9, 0.05, 0.26]} at={[0.18, 0.92, -2.17]} radius={0.014} map={deck} rough={0.45} />
      {[-0.21, 0.57].map((x) => (
        <Solid key={x} size={[0.045, 0.62, 0.045]} at={[x, 0.6, -2.12]} radius={0.012} color="#4a2f1d" rough={0.5} />
      ))}
      <group position={[0.46, 0.945, -2.17]}>
        <Solid size={[0.1, 0.03, 0.1]} at={[0, 0.015, 0]} radius={0.012} color="#b5914f" metal={1} rough={0.3} />
        <Solid size={[0.025, 0.2, 0.025]} at={[0, 0.12, 0]} color="#b5914f" metal={1} rough={0.3} />
        <mesh position={[0, 0.26, 0]}>
          <cylinderGeometry args={[0.07, 0.11, 0.13, 32, 1, true]} />
          <meshStandardMaterial color="#fbe6c0" emissive="#ffbe6a" emissiveIntensity={0.9} side={2} />
        </mesh>
      </group>
      <Solid size={[1.7, 0.06, 2.2]} at={[0, 2.55, -1.25]} color="#f0dcc0" glow="#ffc77a" glowPower={0.3} />
    </group>
  )
}

/** A one-storey side wing with an arched window. */
function Wing({ side }: { side: 1 | -1 }) {
  const x = side * 3.65
  return (
    <group>
      <Block size={[1.8, 2.46, 1.7]} at={[x, 1.49, -1.3]} />
      <Solid size={[1.86, 0.3, 1.76]} at={[x, 0.15, -1.3]} color={STONE} map={stone()} tile={0.8} rough={0.95} />
      <ArchWindow at={[x, 1.42, -0.45]} w={0.92} h={1.5} bars={2} />
      {side > 0 ? (
        <HipRoof x={x} y={2.74} front={-0.2} back={-2.4} width={2.2} rise={0.62} seed={140} />
      ) : (
        <group>
          {/* a roof terrace on the left wing */}
          <Solid size={[1.92, 0.12, 1.82]} at={[x, 2.77, -1.3]} radius={0.025} color={STONE} map={stone()} />
          <Railing at={[x, 2.83, -0.45]} width={1.8} />
          <Railing at={[x - 0.9, 2.83, -1.3]} width={1.7} yaw={Math.PI / 2} />
          <Urn at={[x - 0.5, 2.83, -0.75]} scale={0.8} />
        </group>
      )}
    </group>
  )
}

/** The home the box is delivered to. Its front wall sits at z = 0 of this group. */
export function Villa({ door }: { door: RefObject<Group> }) {
  const deck = useMemo(() => wood('porch', [158, 104, 66], 9), [])
  return (
    <group>
      {/* front wall, built around the doorway */}
      <Block size={[2.28, 3.8, 0.18]} at={[-1.61, 2.16, -0.09]} />
      <Block size={[2.28, 3.8, 0.18]} at={[1.61, 2.16, -0.09]} />
      <Block size={[0.94, 1.9, 0.18]} at={[0, 3.11, -0.09]} />
      {[-2.66, 2.66].map((x) => (
        <Block key={x} size={[0.18, 3.8, 2.1]} at={[x, 2.16, -1.23]} />
      ))}
      <Block size={[5.5, 3.8, 0.16]} at={[0, 2.16, -2.45]} />
      <Solid size={[2.34, 0.34, 0.26]} at={[-1.66, 0.17, -0.09]} color={STONE} map={stone()} tile={0.8} rough={0.95} />
      <Solid size={[2.34, 0.34, 0.26]} at={[1.66, 0.17, -0.09]} color={STONE} map={stone()} tile={0.8} rough={0.95} />
      <Solid size={[5.6, 0.12, 0.2]} at={[0, 4.02, -0.05]} radius={0.022} color={STONE} map={stone()} />

      <HipRoof x={0} y={4.08} front={0.3} back={-2.78} width={6.1} rise={0.92} seed={100} />
      <Block size={[0.4, 1.0, 0.4]} at={[1.75, 4.8, -1.8]} />
      <Solid size={[0.5, 0.09, 0.5]} at={[1.75, 5.32, -1.8]} radius={0.025} color={STONE} map={stone()} />
      <Solid size={[0.28, 0.1, 0.28]} at={[1.75, 5.42, -1.8]} radius={0.03} color="#a04a30" />

      <Entrance />
      <ArchWindow at={[-1.88, 1.45, 0]} w={0.9} h={1.6} bars={2} />
      <ArchWindow at={[1.88, 1.45, 0]} w={0.9} h={1.6} bars={2} />
      <ArchWindow at={[-1.7, 3.5, 0]} w={0.62} h={0.84} />
      <ArchWindow at={[0, 3.53, 0]} w={0.7} h={0.9} />
      <ArchWindow at={[1.7, 3.5, 0]} w={0.62} h={0.84} />
      {/* little balcony under the middle window */}
      <Solid size={[1.18, 0.08, 0.34]} at={[0, 3.0, 0.14]} radius={0.02} color={STONE} map={stone()} />
      <Railing at={[0, 3.04, 0.29]} width={1.12} height={0.3} />

      <Wing side={1} />
      <Wing side={-1} />

      {/* the covered porch */}
      <Solid size={[5.1, 0.12, 1.34]} at={[0, 0.24, 0.66]} map={deck} tile={1.2} rough={0.62} />
      <Solid size={[5.06, 0.18, 1.28]} at={[0, 0.09, 0.64]} color={STONE} map={stone()} tile={0.7} />
      <Solid size={[1.5, 0.12, 0.28]} at={[0, 0.15, 1.47]} color={STONE} map={stone()} tile={0.7} />
      <Solid size={[1.75, 0.08, 0.5]} at={[0, 0.045, 1.83]} color={STONE} map={stone()} tile={0.7} />
      {[-2.4, -1.12, 1.12, 2.4].map((x) => (
        <Pillar key={x} x={x} />
      ))}
      <Solid size={[5.14, 0.16, 0.17]} at={[0, 2.54, 1.18]} radius={0.02} color="#6a432a" map={deck} rough={0.6} />
      {Array.from({ length: 11 }, (_, i) => -2.4 + i * 0.48).map((x) => (
        <Solid key={x} size={[0.08, 0.09, 1.3]} at={[x, 2.66, 0.68]} rot={[0.25, 0, 0]} color="#5a3a24" rough={0.65} />
      ))}
      <Slope eave={2.75} ridge={2.75} run={1.45} rise={0.38} at={[0, 2.62, 1.42]} seed={120} />
      <Solid size={[5.52, 0.07, 0.07]} at={[0, 2.59, 1.42]} radius={0.016} color="#5a3a26" rough={0.6} />
      <Railing at={[-1.76, 0.3, 1.18]} width={1.0} height={0.42} />
      <Railing at={[1.76, 0.3, 1.18]} width={1.0} height={0.42} />

      <mesh position={[0, 0.304, 0.34]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[0.72, 0.38]} />
        <meshStandardMaterial map={welcomeMat()} roughness={1} />
      </mesh>
      <Lantern at={[-0.84, 1.72, 0.09]} />
      <Lantern at={[0.84, 1.72, 0.09]} />
      <Urn at={[-0.86, 0.3, 0.42]} />
      <Urn at={[0.86, 0.3, 0.42]} />
      {[-0.98, 0.98].flatMap((x) => [1.85, 2.5].map((z) => <PathLight key={`${x}${z}`} at={[x, 0, z]} />))}
      <Door hinge={door} />
      <Hallway />
    </group>
  )
}
