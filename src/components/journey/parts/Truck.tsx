import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Matrix4, MeshPhysicalMaterial, type BufferGeometry, type Group, type MeshStandardMaterial } from 'three'
import { pieces } from '../lib/model'
import { softShadow, truckSide } from '../lib/textures'
import { Cargo } from './Cargo'

/* "Truck" by ROY (CC BY 4.0), shortened into a delivery truck and repainted; its load box is replaced. See docs/CREDITS.md. */
const MODEL = '/models/delivery-truck.glb'
const SIZE = 0.34
/** The cargo body is squeezed behind this line (model units, +z is the nose). */
const CAB_BACK = 4.45
const SQUEEZE = 0.52
const TYRE = 0.695 * SIZE
/** Stands the truck on its wheels, centred, with its nose toward +x. */
const PLACE = new Matrix4()
  .makeScale(SIZE, SIZE, SIZE)
  .multiply(new Matrix4().makeRotationY(Math.PI / 2))
  .multiply(new Matrix4().makeTranslation(0, 2.29, -3.01))

const PAINT: Record<string, ConstructorParameters<typeof MeshPhysicalMaterial>[0]> = {
  bodycolour: { color: '#f1e9d8', roughness: 0.4, metalness: 0.05, clearcoat: 0.7, clearcoatRoughness: 0.25 },
  head_paint: { color: '#0e5b55', roughness: 0.28, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 },
  glass: { color: '#0c1a22', roughness: 0.05, metalness: 0.9, clearcoat: 1 },
  windglass: { color: '#10222c', roughness: 0.04, metalness: 0.9, clearcoat: 1 },
  full_glass: { color: '#10222c', roughness: 0.04, metalness: 0.9, clearcoat: 1 },
  light_emit: { color: '#fff4d8', emissive: '#ffe0a0', emissiveIntensity: 2.4 },
}

type Part = { geometry: BufferGeometry; material: MeshStandardMaterial }

function build(parts: ReturnType<typeof pieces>) {
  const paint = new Map<string, MeshPhysicalMaterial>()
  const finish = (material: MeshStandardMaterial) => {
    const look = PAINT[material.name]
    if (!look) return material
    let made = paint.get(material.name)
    if (!made) {
      made = new MeshPhysicalMaterial(look)
      paint.set(material.name, made)
    }
    return made
  }
  const body: Part[] = []
  const front: Part[] = []
  const rear: Part[] = []
  for (const { geometry, material, path } of parts) {
    const mine = geometry.clone()
    const part = { geometry: mine, material: finish(material) }
    const box = geometry.boundingBox!
    const middle = (box.min.z + box.max.z) / 2
    if (path.some((name) => name.startsWith('wheels_'))) {
      // keep one front axle and one rear axle, and bring the rear one forward
      if (middle > 4.5) front.push(part)
      else if (middle < -1.5 && middle > -3.2) {
        mine.translate(0, 0, 2.65)
        rear.push(part)
      }
    } else {
      if (material.name === 'bodycolour') continue // the load space is built in Cargo, so it can open
      if (path.some((name) => name.startsWith('Truck_body'))) {
        if (['tyres', 'wheels', 'wheel_hub'].includes(material.name)) continue // the spare wheel
        const at = mine.attributes.position
        for (let i = 0; i < at.count; i++) {
          const z = at.getZ(i)
          if (z < CAB_BACK) at.setZ(i, CAB_BACK + (z - CAB_BACK) * SQUEEZE)
        }
      }
      body.push(part)
    }
  }
  for (const part of body) part.geometry.applyMatrix4(PLACE)
  const axle = (wheels: Part[], z: number) => {
    // turn each pair about its own axle
    const centre = { x: (z - 3.01) * SIZE, y: (-1.595 + 2.29) * SIZE }
    for (const part of wheels) part.geometry.applyMatrix4(PLACE).translate(-centre.x, -centre.y, 0)
    return { wheels, at: [centre.x, centre.y, 0] as [number, number, number] }
  }
  return { body, axles: [axle(front, 5.73), axle(rear, 0.2)] }
}

/** The Marlowby delivery truck. Its nose points toward +x. */
export function Truck({ doors }: { doors: () => number }) {
  const { scene } = useGLTF(MODEL)
  const root = useRef<Group>(null)
  const wheels = useRef<(Group | null)[]>([])
  const { body, axles } = useMemo(() => build(pieces(scene)), [scene])

  // wheels turn by however far the truck has actually moved
  useFrame(() => {
    const parent = root.current?.parent
    if (!parent) return
    wheels.current.forEach((wheel) => {
      if (wheel) wheel.rotation.z = -parent.position.x / TYRE
    })
  })

  return (
    <group ref={root}>
      <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.5, 1.9]} />
        <meshBasicMaterial map={softShadow()} transparent depthWrite={false} />
      </mesh>
      {body.map((part, i) => (
        <mesh key={i} geometry={part.geometry} material={part.material} castShadow receiveShadow />
      ))}
      <Cargo doors={doors} />
      {axles.map((axle, a) => (
        <group
          key={a}
          position={axle.at}
          ref={(group) => {
            wheels.current[a] = group
          }}
        >
          {axle.wheels.map((part, i) => (
            <mesh key={i} geometry={part.geometry} material={part.material} castShadow />
          ))}
        </group>
      ))}
      {/* lettering on both sides of the cargo box */}
      {[1, -1].map((side) => (
        <mesh key={side} position={[(1.12 - 3.01) * SIZE, (0.78 + 2.29) * SIZE, side * 0.4875]} rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
          <planeGeometry args={[5.7 * SIZE, 2.1 * SIZE]} />
          <meshStandardMaterial map={truckSide()} transparent roughness={0.4} polygonOffset polygonOffsetFactor={-4} />
        </mesh>
      ))}
    </group>
  )
}

useGLTF.preload(MODEL)
