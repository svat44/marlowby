import { useEffect, useState, type ReactNode } from 'react'
import { Mesh, MeshStandardMaterial, type Group } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { poster } from '../lib/textures'

/*
 * The home: "Loft 16 interior" by dasy444, under the Sketchfab Standard license. That license does not
 * allow the model file to be shared, so it is left out of the repository (see docs/CREDITS.md). Without
 * the file the page shows the room built in code instead.
 */
const MODEL = '/models/loft-interior.glb'
/** The top of the coffee table, as the model is built. */
const TABLE = { x: -1.14, y: 1.09, z: -0.5 }
/** The table's own vase and plates, cleared away to make room for the boxes. */
const CLEARED = /^(Cube007|Cube008|Plane021|Plane022)/
const PAINTING = /^Plane020_Material011/

function prepare(scene: Group) {
  const art = new MeshStandardMaterial({ map: poster(0), roughness: 0.7 })
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return
    if (CLEARED.test(o.name)) o.visible = false
    // the artwork that came with it is not ours to show, so our own poster hangs there
    if (PAINTING.test(o.name)) o.material = art
    o.receiveShadow = true
    o.castShadow = true
  })
  return scene
}

/**
 * Sets the loft down so its coffee table top is at `tableTop`, centred, running left to right.
 * Shows `otherwise` if the model is not there.
 */
export function Loft({ tableTop, otherwise }: { tableTop: number; otherwise: ReactNode }) {
  const [scene, setScene] = useState<Group | null | undefined>(undefined)
  useEffect(() => {
    let alive = true
    new GLTFLoader()
      .loadAsync(MODEL)
      .then((gltf) => {
        if (alive) setScene(prepare(gltf.scene))
      })
      .catch(() => {
        if (alive) setScene(null)
      })
    return () => {
      alive = false
    }
  }, [])
  if (scene === undefined) return null
  if (scene === null) return <>{otherwise}</>
  // turned a quarter, so the long table runs across the picture
  return (
    <group position={[TABLE.z, tableTop - TABLE.y, -TABLE.x]} rotation={[0, -Math.PI / 2, 0]}>
      <primitive object={scene} />
    </group>
  )
}
