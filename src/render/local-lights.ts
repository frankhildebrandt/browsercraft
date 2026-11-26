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

/** The first `limit` eligible sources; stops checking once enough are found, since eligibility traces rays. */
function firstEligible<T>(sources: readonly T[], limit: number, eligible: (source: T) => boolean) {
  const result: T[] = []
  for (const source of sources) {
    if (result.length === limit) break
    if (eligible(source)) result.push(source)
  }
  return result
}

/**
 * Spread the light budget across nearby areas before lighting dense groups. With `spread` off, take the nearest
 * eligible sources: the light field then lights everything farther away, and the point lights stay close.
 */
export function pickLocalLights<T extends FireSource>(nearestFirst: readonly T[], limit: number,
  eligible: (source: T) => boolean = () => true, spread = true): T[] {
  if (!spread) return firstEligible(nearestFirst, limit, eligible)
  const result: T[] = []
  const remainder: T[] = []
  const areas = new Set<string>()
  for (const source of nearestFirst) {
    const [x, y, z] = source.cell
    const area = `${Math.floor(x / 12)},${Math.floor(y / 12)},${Math.floor(z / 12)}`
    if (areas.has(area)) remainder.push(source)
    else if (eligible(source)) {
      areas.add(area)
      result.push(source)
      if (result.length === limit) return result
    }
  }
  for (const source of remainder) {
    if (eligible(source)) result.push(source)
    if (result.length === limit) break
  }
  return result
}
