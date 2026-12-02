import { AdditiveBlending, Color, DoubleSide, ShaderMaterial } from 'three'

/**
 * A shaft of light in hazy air. Put it on an open cylinder: it is brightest where you look through
 * the middle and melts away at the edges. `from` says which end the light comes out of.
 */
export function beamMaterial(color: string, from: 'top' | 'bottom') {
  return new ShaderMaterial({
    uniforms: { tint: { value: new Color(color) }, power: { value: 0 }, flip: { value: from === 'bottom' ? 1 : 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vToEye;
      varying float vAlong;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalMatrix * normal;
        vToEye = -mv.xyz;
        vAlong = uv.y;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 tint;
      uniform float power;
      uniform float flip;
      varying vec3 vNormalView;
      varying vec3 vToEye;
      varying float vAlong;
      void main() {
        float facing = abs(dot(normalize(vNormalView), normalize(vToEye)));
        float near = mix(vAlong, 1.0 - vAlong, flip);
        float a = pow(facing, 2.6) * (0.06 + 0.94 * near * near) * smoothstep(0.0, 0.07, 1.0 - near) * smoothstep(0.0, 0.12, near + 0.1);
        gl_FragColor = vec4(tint, a * power);
      }`,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
  })
}
