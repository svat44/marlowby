import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import {
  BoxGeometry, DoubleSide, MathUtils, Matrix4, MeshStandardMaterial, PlaneGeometry, type Group, type Object3D,
} from 'three'
import { CITIES } from '../data'
import { pieces, type Piece } from '../lib/model'
import { lidInside, softShadow } from '../lib/textures'
import { instanced, rng, seg, type Inst, type V3 } from '../lib/util'
import { cityGoods } from './Goods'

/* The keepsake box: "Wooden box" by PrafullSingh (CC BY 4.0), with the mesh lightened. See docs/CREDITS.md. */
const MODEL = '/models/wooden-box.glb'
/** Makes the box 0.42 wide. Its lid hinges along the back edge. */
const SIZE = 0.2
const HINGE: V3 = [0, 0.8 * SIZE, -0.655 * SIZE]
const LID_PART = /^(box_cover|metal_strap_[12]|lock_patch_[12])(_|$)/
/** How tall the shut box is, and half its width and depth. */
export const WOOD = { height: 0.9 * SIZE, seam: 0.79 * SIZE, halfWide: 1.04 * SIZE, halfDeep: 0.66 * SIZE }

/** Where each good rests, and where it floats to once the box is open. */
const SLOTS: { rest: V3; open: V3; turn: number }[] = [
  { rest: [-0.094, 0.079, -0.026], open: [-0.29, 0.14, 0.07], turn: 0.34 },
  { rest: [0.004, 0.079, -0.048], open: [-0.2, 0.345, -0.01], turn: 0.24 },
  { rest: [0.098, 0.079, -0.024], open: [0.2, 0.345, -0.01], turn: -0.24 },
  { rest: [0.0, 0.079, 0.044], open: [0.29, 0.14, 0.07], turn: -0.34 },
]

type Parts = { body: Piece[]; lid: Piece[] }
const cache = new WeakMap<Object3D, Parts>()

function useWoodParts() {
  const { scene } = useGLTF(MODEL)
  let parts = cache.get(scene)
  if (!parts) {
    // turned round so the latch faces the front
    const fit = new Matrix4().makeRotationY(Math.PI).premultiply(new Matrix4().makeScale(SIZE, SIZE, SIZE))
    parts = { body: [], lid: [] }
    for (const part of pieces(scene, fit)) {
      if (part.path.some((name) => LID_PART.test(name))) {
        part.geometry.translate(-HINGE[0], -HINGE[1], -HINGE[2])
        parts.lid.push(part)
      } else parts.body.push(part)
    }
    cache.set(scene, parts)
  }
  return parts
}

/** Crumpled tissue and springy paper shred, so the inside looks packed by hand. */
function Filler({ color }: { color: string }) {
  const tissue = useMemo(() => {
    const g = new PlaneGeometry(0.35, 0.21, 80, 52)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const ridge = (a: number, b: number) => 1 - Math.abs(Math.sin(a) * Math.cos(b))
      const edge = Math.max(Math.abs(x) / 0.175, Math.abs(y) / 0.105)
      pos.setZ(i, ridge(x * 71 + y * 33, y * 59 - x * 17) * 0.014 + ridge(x * 163 - y * 91, y * 141 + x * 57) * 0.006 + Math.pow(edge, 6) * 0.05)
    }
    g.rotateX(-Math.PI / 2)
    g.computeVertexNormals()
    return g
  }, [])

  const shred = useMemo(() => {
    const r = rng(88)
    const tints = ['#e9cfa4', '#d9b783', '#f4e6c8', color]
    const list: Inst[] = Array.from({ length: 760 }, () => ({
      p: [(r() - 0.5) * 0.31, 0.095 + r() * 0.018, (r() - 0.5) * 0.175],
      r: [(r() - 0.5) * 1.1, r() * Math.PI * 2, (r() - 0.5) * 1.1],
      s: [0.6 + r() * 0.9, 1, 1],
      c: tints[Math.floor(r() * tints.length)],
    }))
    return instanced(new BoxGeometry(0.03, 0.0012, 0.0032), new MeshStandardMaterial({ roughness: 0.9 }), list, { receive: true })
  }, [color])

  return (
    <group>
      <mesh geometry={tissue} position={[0, 0.082, 0]} receiveShadow>
        <meshStandardMaterial color={color} roughness={0.62} side={DoubleSide} flatShading />
      </mesh>
      <primitive object={shred} />
    </group>
  )
}

type Props = {
  city?: number
  /** Read every frame: 0 shut, 1 open with the goods raised. */
  open?: () => number
  /** Read every frame: which of the goods is being pointed at, if any. */
  focus?: () => number | null
  /** Only the boxes you can open need anything inside. */
  filled?: boolean
  shadow?: boolean
  /** Printed on the card inside the lid, in place of the city's name. */
  title?: string
}

/** The Marlowby wooden box. It sits on its base, 0.42 wide, latch toward +z. */
export function WoodBox({ city = 0, open, focus, filled = false, shadow = false, title }: Props) {
  const info = CITIES[city]
  const lid = useRef<Group>(null)
  const goods = useRef<Group>(null)
  const inside = useRef<Group>(null)
  const frames = useRef(0)
  const parts = useWoodParts()
  const raised = useRef([0, 0, 0, 0])

  useFrame(({ clock }, dt) => {
    const o = open?.() ?? 0
    const pointed = focus?.() ?? null
    // a shut box keeps its contents out of sight (some goods stand taller than the lid), though not on the
    // first frames, when everything on screen is compiled up front
    if (inside.current) inside.current.visible = o > 0.001 || ++frames.current < 4
    if (lid.current) {
      // swung back on its hinges, going a little too far and dropping back to rest
      const k = MathUtils.clamp(o / 0.55, 0, 1)
      const swung = k * k * (3 - 2 * k)
      const bounce = Math.sin(MathUtils.clamp((o - 0.42) / 0.3, 0, 1) * Math.PI) * 0.09
      lid.current.rotation.x = -1.86 * swung - bounce
    }
    goods.current?.children.forEach((item, i) => {
      const k = seg(o, 0.34 + i * 0.08, 0.68 + i * 0.08)
      const { rest, open: up, turn } = SLOTS[i]
      // the one being read about steps forward, grows and turns to show itself off
      const lifted = (raised.current[i] = MathUtils.damp(raised.current[i], pointed === i ? k : 0, 8, Math.min(dt, 0.05)))
      item.position.set(
        rest[0] + (up[0] - rest[0]) * k * (1 - lifted * 0.22),
        rest[1] + (up[1] - rest[1]) * k + Math.sin(clock.elapsedTime * 1.3 + i * 1.7) * 0.005 * k + lifted * 0.035,
        rest[2] + (up[2] - rest[2]) * k + lifted * 0.13,
      )
      item.scale.setScalar(0.94 + lifted * 0.32)
      item.rotation.set(
        i === 3 ? -0.16 * k : 0,
        turn * k * (1 - lifted) + Math.sin(clock.elapsedTime * 0.7 + i) * 0.07 * k * (1 - lifted) + Math.sin(clock.elapsedTime * 1.5) * 0.45 * lifted,
        0,
      )
    })
  })

  return (
    <group>
      {shadow && (
        <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.62, 0.42]} />
          <meshBasicMaterial map={softShadow()} transparent depthWrite={false} />
        </mesh>
      )}
      {parts.body.map((part, i) => (
        <mesh key={i} geometry={part.geometry} material={part.material} castShadow receiveShadow />
      ))}
      <group ref={lid} position={HINGE}>
        {parts.lid.map((part, i) => (
          <mesh key={i} geometry={part.geometry} material={part.material} castShadow receiveShadow />
        ))}
        {filled && (
          <mesh position={[0, -0.0045, 0.131]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.3, 0.206]} />
            <meshStandardMaterial map={lidInside(title ?? info.label.name, info.accent)} roughness={0.78} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
        )}
      </group>

      {filled && (
        <group ref={inside}>
          <Filler color={info.tissue} />
          <group ref={goods}>
            {/* each product is wrapped so it can be moved as one piece */}
            {cityGoods(city).map((item, i) => (
              <group key={i} position={SLOTS[i].rest}>
                {item}
              </group>
            ))}
          </group>
        </group>
      )}
    </group>
  )
}

useGLTF.preload(MODEL)
