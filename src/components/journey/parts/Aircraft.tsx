import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { stage } from '../lib/active'
import { useGLTF } from '@react-three/drei'
import { Euler, Matrix4, Mesh, MeshPhysicalMaterial, Vector3, type MeshStandardMaterial } from 'three'
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js'
import { pieces } from '../lib/model'
import { decal } from '../lib/textures'

/* "Airplane | aircraft" by Best top (CC BY 4.0), repainted in Marlowby colours. See docs/CREDITS.md. */
const MODEL = '/models/airplane-marlowby.glb'
/** Brings the model to 5.8 units long, upright, nose toward +x. */
const SIZE = 0.0044
const FIT = new Matrix4()
  .makeScale(SIZE, SIZE, SIZE)
  .multiply(new Matrix4().makeTranslation(159.5, -5, 0))
  .multiply(new Matrix4().makeRotationX(-Math.PI / 2))

const LIGHTS: { at: [number, number, number]; color: string; blink: boolean }[] = [
  { at: [-1.12, 0.22, 3.17], color: '#38ff7a', blink: false },
  { at: [-1.12, 0.22, -3.17], color: '#ff3b30', blink: false },
  { at: [-1.16, 0.22, 3.19], color: '#ffffff', blink: true },
  { at: [-1.16, 0.22, -3.19], color: '#ffffff', blink: true },
  { at: [-0.4, 0.43, 0], color: '#ff5a3c', blink: true },
]

export function Aircraft() {
  const { scene } = useGLTF(MODEL)
  const strobes = useRef<(Mesh | null)[]>([])

  const { parts, lettering } = useMemo(() => {
    const paint = new Map<MeshStandardMaterial, MeshPhysicalMaterial>()
    const parts = pieces(scene, FIT).map(({ geometry, material }) => {
      let glossy = paint.get(material)
      if (!glossy) {
        glossy = new MeshPhysicalMaterial({ map: material.map, roughness: 0.34, metalness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.14 })
        glossy.name = material.name
        paint.set(material, glossy)
      }
      return { geometry, material: glossy }
    })
    // the name is projected onto the curved fuselage, once on each side
    const size = new Vector3(1.55, 0.29, 0.3)
    const lettering = parts
      .filter((part) => part.material.name.endsWith('body'))
      .flatMap((part) => {
        const target = new Mesh(part.geometry)
        return [1, -1].map((side) =>
          new DecalGeometry(target, new Vector3(0.78, 0.11, side * 0.3), new Euler(0, side > 0 ? 0 : Math.PI, 0), size),
        )
      })
      .filter((geometry) => geometry.attributes.position.count > 0)
    return { parts, lettering }
  }, [scene])

  useFrame(({ clock }) => {
    if (stage.set !== 1) return
    const flash = clock.elapsedTime % 1.35
    strobes.current.forEach((light) => {
      if (light) light.visible = flash < 0.07 || (flash > 0.17 && flash < 0.23)
    })
  })

  return (
    <group>
      {parts.map((part, i) => (
        <mesh key={i} geometry={part.geometry} material={part.material} castShadow />
      ))}
      {lettering.map((geometry, i) => (
        <mesh key={i} geometry={geometry}>
          <meshStandardMaterial map={decal('MARLOWBY', '#0d544f', 170)} transparent depthWrite={false} roughness={0.35} polygonOffset polygonOffsetFactor={-4} />
        </mesh>
      ))}
      {LIGHTS.map((light, i) => (
        <mesh
          key={i}
          position={light.at}
          ref={(mesh) => {
            if (light.blink) strobes.current[i] = mesh
          }}
        >
          <sphereGeometry args={[light.blink ? 0.026 : 0.022, 10, 10]} />
          <meshStandardMaterial color={light.color} emissive={light.color} emissiveIntensity={light.blink ? 14 : 4} />
        </mesh>
      ))}
    </group>
  )
}

useGLTF.preload(MODEL)
