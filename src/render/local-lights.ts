import { selectLights } from 'slop3.js/lighting/budget'
import type { FireSource } from '../game/fire'
import type { Vec3 } from '../world/grid'

/** Point lights allocated up front; the graphics settings decide how many of them light surfaces. */
export const LIGHT_CAPACITY = 128
/** Fragment uniform vectors the lit materials need besides their point lights. */
const MATERIAL_UNIFORMS = 384
/** Uniform vectors per point light: three.js' light struct plus a quarter of the packed fade weights. */
const UNIFORMS_PER_LIGHT = 4.25
const MIN_POINT_LIGHTS = 4

/**
 * How many point lights the lit shaders can hold within `maxFragmentUniforms` vectors, so a large light budget never
 * fails to compile on a GPU with fewer uniforms than the Apple and desktop GPUs it was measured on.
 */
export function supportedPointLights(maxFragmentUniforms: number) {
  const fitting = Math.floor((maxFragmentUniforms - MATERIAL_UNIFORMS) / UNIFORMS_PER_LIGHT)
  return Math.max(MIN_POINT_LIGHTS, Math.min(LIGHT_CAPACITY, fitting))
}

/** Share of a lamp's light that the midday sun outshines; lamps keep the rest. */
export const DAYLIGHT_DIMMING = .75

/** Strength factor for local lights at a daylight level from 0 (night) to 1 (midday). */
export function daylightDimming(daylight: number) {
  return 1 - DAYLIGHT_DIMMING * Math.min(1, Math.max(0, daylight))
}

export const isFlame = (kind: FireSource['kind']) => kind === 'burning' || kind === 'campfire' || kind === 'torch'

export function lightPosition({ cell: [x, y, z], light, height, flame }: FireSource): Vec3 {
  if (flame) return [x + flame[0], y + flame[1] + (light.flameOffset ?? 0), z + flame[2]]
  return [x + .5, y + (height ?? light.height), z + .5]
}

/** Reserve a slot per 12-block region unless the light field already covers distant areas. */
export function pickLocalLights<T extends FireSource>(nearestFirst: readonly T[], limit: number,
  eligible?: (source: T) => boolean, spread = true): T[] {
  return selectLights(nearestFirst, limit, { spacing: spread ? 12 : 0, eligible })
}
