import { rainbowGlsl } from 'slop3.js/webgl/rainbow'
import { sunHaloGlsl } from 'slop3.js/webgl/sun-halo'
import { sheetGlowGlsl } from 'slop3.js/webgl/lightning'

/** Inner and outer angular radius in degrees of the primary rainbow around the antisolar point; red lies outside. */
export const RAINBOW_PRIMARY = [40.2, 42.4] as const
/** Inner and outer angular radius in degrees of the fainter secondary bow; its colours are reversed. */
export const RAINBOW_SECONDARY = [50.5, 53.8] as const

export { haloDegrees as SUN_HALO } from 'slop3.js/webgl/sun-halo'

const bands = [...RAINBOW_PRIMARY, ...RAINBOW_SECONDARY].map(value => value.toFixed(1)).join(', ')

/** Pass the same angular ranges and weather strengths to the WebGL and WebGPU skies. */
export const weatherSkyShader = /* glsl */ `
  uniform float rainbow;
  uniform float sheetLightning;
  uniform float halo;
  ${rainbowGlsl}
  ${sunHaloGlsl}
  ${sheetGlowGlsl}

  vec3 weatherLight(vec3 ray) {
    return s3Rainbow(ray, sunDirection, rainbow, vec4(${bands}))
      + s3SunHalo(ray, sunDirection, halo)
      + s3SheetGlow(ray, lightningHeading, sheetLightning, stormFlash, cloudiness);
  }
`
