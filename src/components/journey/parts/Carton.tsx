import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Matrix4, MeshStandardMaterial, type Object3D } from 'three'
import { CITIES } from '../data'
import { pieces, type Piece } from '../lib/model'
import { lidPrint, shippingLabel } from '../lib/textures'
import { BOX } from '../path'

/*
 * The delivery box: "Ration cardboard box" by Sousinho (CC BY 4.0), with its military printing removed,
 * the straps in Marlowby coral and our own label. See docs/CREDITS.md.
 */
export const CARTON_MODEL = '/models/delivery-carton.glb'

const cache = new WeakMap<Object3D, Piece[]>()

/** The model's pieces, centred on the middle of its base. */
export function useCartonParts() {
  const { scene } = useGLTF(CARTON_MODEL)
  let parts = cache.get(scene)
  if (!parts) {
    const strap = new MeshStandardMaterial({ color: '#d4573d', roughness: 0.55 })
    parts = pieces(scene, new Matrix4().makeTranslation(0.016, -0.002, 0.006)).map((part) =>
      part.path.some((name) => /strap/i.test(name)) ? { ...part, material: strap } : part,
    )
    cache.set(scene, parts)
  }
  return parts
}

/**
 * Sits on its base, 1.44 across, 1.03 tall and 2.16 long, before `scale`. The label is on both long sides.
 * `centred` puts the origin in the middle of the box instead, for turning it about itself.
 */
export function Carton({ scale = 1, centred = false }: { scale?: number; centred?: boolean }) {
  const parts = useCartonParts()
  const label = useMemo(() => shippingLabel(CITIES[0].label.name, CITIES[0].label.coords, CITIES[0].accent), [])
  const print = useMemo(() => lidPrint(), [])
  return (
    <group scale={scale}>
      <group position={[0, centred ? -BOX.h / 2 : 0, 0]}>
        {parts.map((part, i) => (
          <mesh key={i} geometry={part.geometry} material={part.material} castShadow receiveShadow />
        ))}
        {/* printed on whichever side or top is in view, in the clear card between the straps */}
        {[1, -1].map((side) => (
          <group key={side} rotation={[0, (side * Math.PI) / 2, 0]}>
            <mesh position={[side * -0.37, 0.53, 0.7245]}>
              <planeGeometry args={[0.6, 0.352]} />
              <meshStandardMaterial map={label} roughness={0.75} polygonOffset polygonOffsetFactor={-3} />
            </mesh>
            <mesh position={[side * 0.37, 0.52, 0.7245]}>
              <planeGeometry args={[0.6, 0.41]} />
              <meshStandardMaterial map={print} transparent roughness={0.8} polygonOffset polygonOffsetFactor={-3} />
            </mesh>
          </group>
        ))}
        {/* and on both ends, which are what show as it tumbles */}
        {[1, -1].map((end) => (
          <mesh key={end} position={[0, 0.52, end * 1.086]} rotation={[0, end > 0 ? 0 : Math.PI, 0]}>
            <planeGeometry args={[1.12, 0.766]} />
            <meshStandardMaterial map={print} transparent roughness={0.8} polygonOffset polygonOffsetFactor={-3} />
          </mesh>
        ))}
        <mesh position={[0, 1.038, 0.37]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
          <planeGeometry args={[0.62, 0.43]} />
          <meshStandardMaterial map={print} transparent roughness={0.8} polygonOffset polygonOffsetFactor={-3} />
        </mesh>
      </group>
    </group>
  )
}

useGLTF.preload(CARTON_MODEL)
