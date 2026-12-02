import { Mesh, type BufferGeometry, type Matrix4, type MeshStandardMaterial, type Object3D } from 'three'

export type Piece = {
  geometry: BufferGeometry
  material: MeshStandardMaterial
  /** Names of the mesh and everything above it, for telling parts apart. */
  path: string[]
}

/** Flattens a downloaded model into loose pieces, each already in the model's own world space. */
export function pieces(scene: Object3D, then?: Matrix4): Piece[] {
  const found: Piece[] = []
  scene.updateMatrixWorld(true)
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return
    const geometry = (o.geometry as BufferGeometry).clone().applyMatrix4(o.matrixWorld)
    if (then) geometry.applyMatrix4(then)
    geometry.computeBoundingBox()
    const path: string[] = []
    for (let at: Object3D | null = o; at; at = at.parent) path.push(at.name)
    found.push({ geometry, material: o.material as MeshStandardMaterial, path })
  })
  return found
}
