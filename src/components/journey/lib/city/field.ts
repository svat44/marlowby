/*
 * Light and air over the city.
 *
 * The sun never moves here, so its shadows are worked out once, from a height map of every roof: for each
 * spot on the map, how high you have to be to see the sun. The same map says how hemmed in a spot is,
 * which darkens the bottoms of the streets. Both then cost a single texture look-up for each pixel, and
 * reach right across downtown, much further than ordinary real-time shadows could.
 */
import {
  ClampToEdgeWrapping, DataTexture, HalfFloatType, LinearFilter, RGBAFormat, Vector4, type Material,
} from 'three'
import type { V3 } from '../util'

/** Toward the low sun that lights the walls and throws the shadows. */
export const CITY_LIGHT: V3 = [-0.9, 0.4, 0.2]

const X0 = -196
const Z0 = -128
const CELL = 0.125
const WIDE = 1320
const DEEP = 1720

/** Filled in once the city model has loaded. Shared by every material that sits in the city. */
export const cityAir = {
  cityMap: { value: blank() },
  cityBounds: { value: new Vector4(X0, Z0, WIDE * CELL, DEEP * CELL) },
}

function blank() {
  const map = new DataTexture(new Uint16Array(4), 1, 1, RGBAFormat, HalfFloatType)
  map.needsUpdate = true
  return map
}

/**
 * `roofs` holds the corners of every flat top, nine numbers to a triangle, in page units. The map is worked
 * out in a worker, so the page keeps scrolling meanwhile; until it arrives the city is simply all in sun.
 */
export function buildCityField(roofs: Float32Array) {
  const worker = new Worker(new URL('./field.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = (e: MessageEvent<Uint16Array<ArrayBuffer>>) => {
    const map = new DataTexture(e.data, WIDE, DEEP, RGBAFormat, HalfFloatType)
    map.magFilter = map.minFilter = LinearFilter
    map.wrapS = map.wrapT = ClampToEdgeWrapping
    map.needsUpdate = true
    cityAir.cityMap.value = map
    worker.terminate()
  }
  worker.postMessage({ roofs, x0: X0, z0: Z0, cell: CELL, wide: WIDE, deep: DEEP, light: CITY_LIGHT }, [roofs.buffer])
}

export const AIR_GLSL = /* glsl */ `
uniform sampler2D cityMap;
uniform vec4 cityBounds;
vec4 cityAt(vec2 xz) { return texture2D(cityMap, (xz - cityBounds.xy) / cityBounds.zw); }
/* 0 in a building's shadow, 1 in the sun, soft between */
float sunSeen(vec3 p) { float edge = cityAt(p.xz).r; return smoothstep(edge - 0.05, edge + 0.14, p.y); }
/* how much of the sky a spot can see */
float openSky(vec3 p) {
  vec4 map = cityAt(p.xz);
  return 1.0 - 0.5 * clamp((map.g - p.y) / 1.5, 0.0, 1.0) - 0.36 * clamp((map.b - p.y) / 4.5, 0.0, 1.0);
}
/* evening haze: warm where you look toward the sun, blue away from it, and thickest near the ground */
vec3 cityHaze(vec3 colour, vec3 p, vec3 eye, float density) {
  vec3 ray = p - eye;
  float reach = length(ray);
  float sunward = max(dot(normalize(ray.xz + 1e-4), normalize(vec2(-0.52, 0.85))), 0.0);
  vec3 haze = mix(vec3(0.2, 0.2, 0.36), vec3(0.62, 0.31, 0.19), pow(sunward, 2.2));
  haze = mix(haze, vec3(1.0, 0.56, 0.27), pow(sunward, 14.0) * 0.7);
  float low = exp(-max(0.5 * (p.y + eye.y), 0.0) * 0.11);
  float amount = 1.0 - exp(-max(reach - 4.0, 0.0) * density * (0.5 + 0.9 * low));
  return mix(colour, haze, clamp(amount, 0.0, 0.94));
}
`

/** Puts the sun's shadows and the dim of narrow streets onto the lighting. `at` and `out` are GLSL. */
export const shadeLighting = (at: string, out: string) => /* glsl */ `
#include <lights_fragment_end>
{
  vec3 spot = ${at} + ${out} * 0.13;
  float sunny = sunSeen(spot);
  reflectedLight.directDiffuse *= sunny;
  reflectedLight.directSpecular *= sunny;
  float sky = openSky(spot);
  reflectedLight.indirectDiffuse *= sky;
  reflectedLight.indirectSpecular *= sky;
}
`

export const HAZE_FOG = /* glsl */ `
#ifdef USE_FOG
  gl_FragColor.rgb = cityHaze(gl_FragColor.rgb, vAir, cameraPosition, fogDensity);
#endif
`

/** Lets an ordinary material stand in the city: shadowed by its neighbours and softened by the haze. */
export function underCitySky<M extends Material>(material: M): M {
  const before = material.onBeforeCompile
  // materials that start out with different shaders must not end up sharing one
  const kind = `city:${before.toString()}`
  const own = before.bind(material)
  material.onBeforeCompile = (shader, renderer) => {
    own(shader, renderer)
    Object.assign(shader.uniforms, cityAir)
    shader.vertexShader =
      'varying vec3 vAir;\n' +
      shader.vertexShader.replace(
        '#include <fog_vertex>',
        `#include <fog_vertex>
         {
           vec4 here = vec4(transformed, 1.0);
           #ifdef USE_INSTANCING
             here = instanceMatrix * here;
           #endif
           vAir = (modelMatrix * here).xyz;
         }`,
      )
    shader.fragmentShader =
      `varying vec3 vAir;\n${AIR_GLSL}\n` +
      shader.fragmentShader
        .replace('#include <lights_fragment_end>', shadeLighting('vAir', 'vec3(0.0, 0.3, 0.0)'))
        .replace('#include <fog_fragment>', HAZE_FOG)
  }
  material.customProgramCacheKey = () => kind
  return material
}
