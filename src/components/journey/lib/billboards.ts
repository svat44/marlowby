import { Color, InstancedMesh, Matrix4, PlaneGeometry, Quaternion, ShaderMaterial, Vector3, type Texture } from 'three'

/** One flat picture that always faces the camera, placed many times. */
export type Board = { at: [number, number, number]; width: number; height: number }

const plane = new PlaneGeometry(1, 1)

/**
 * Many camera-facing pictures (cloud puffs, trails) drawn in one go. Three's own sprites cost one draw
 * each, which adds up to hundreds; this is one draw for the lot. Same look as a SpriteMaterial.
 */
export function billboards(map: Texture, boards: Board[], { color = '#ffffff', opacity = 1, rotation = 0 } = {}) {
  const material = new ShaderMaterial({
    uniforms: { map: { value: map }, tint: { value: new Color(color) }, opacity: { value: opacity }, spin: { value: rotation } },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float spin;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        // the instance's place and size, then the corner laid out flat to the screen
        vec4 centre = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec2 size = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
        size *= vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
        vec2 corner = position.xy * size;
        float c = cos(spin);
        float s = sin(spin);
        centre.xy += vec2(c * corner.x - s * corner.y, s * corner.x + c * corner.y);
        gl_Position = projectionMatrix * centre;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform vec3 tint;
      uniform float opacity;
      varying vec2 vUv;
      void main() {
        vec4 c = texture2D(map, vUv);
        gl_FragColor = vec4(c.rgb * tint, c.a * opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new InstancedMesh(plane, material, boards.length)
  const m = new Matrix4()
  const q = new Quaternion()
  const at = new Vector3()
  const scale = new Vector3()
  boards.forEach((b, i) => mesh.setMatrixAt(i, m.compose(at.set(...b.at), q, scale.set(b.width, b.height, 1))))
  mesh.instanceMatrix.needsUpdate = true
  // the boards spread well beyond the single plane's bounds
  mesh.frustumCulled = false
  return mesh
}
