import { ShaderChunk } from 'three'

const POINT_LOOP = '#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )'
const DIRECT = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
const GUARD = 'if ( directLight.visible ) '

/**
 * Let lit materials skip the lighting model for point lights that contribute nothing: unlit slots (intensity 0) and
 * pixels beyond a light's reach. The scene keeps a fixed number of point lights so their shaders compile once; this
 * keeps the unused ones nearly free. Patches three's shared chunk once, before any material compiles.
 */
export function skipDarkPointLights() {
  const chunk = ShaderChunk.lights_fragment_begin
  const loop = chunk.indexOf(POINT_LOOP)
  const call = chunk.indexOf(DIRECT, loop)
  if (loop < 0 || call < 0) throw new Error('three.js: Die Punktlicht-Schleife in lights_fragment_begin hat sich geändert.')
  if (chunk.slice(call - GUARD.length, call) === GUARD) return
  ShaderChunk.lights_fragment_begin = chunk.slice(0, call) + GUARD + chunk.slice(call)
}
