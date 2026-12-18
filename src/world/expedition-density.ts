import { EXPEDITION_GENERATOR_VERSION, MOON_GENERATOR_VERSION } from './grid'
import { hashAt, seedHash } from './noise'

export const expeditionDensities = {
  wild: 'Unberührt',
  vereinzelt: 'Einzelner Fundort',
  normal: 'Verstreute Fundorte',
  reich: 'Dicht erschlossen',
} as const

export type ExpeditionDensity = keyof typeof expeditionDensities

/** Seed suffix that berths the ocean liner at the island, whatever its density. */
export const LINER_PORT_SUFFIX = '~liner'

export const ROCKET_PORT_SUFFIX = '~rakete'

interface ExpeditionSeed { base: string; density?: ExpeditionDensity; linerPort: boolean; rocketPort?: true }

/** Keep transport and density suffixes out of the relief seed, in either order. */
export function splitExpeditionSeed(seed: string): ExpeditionSeed {
  const result: ExpeditionSeed = { base: seed, linerPort: false }
  for (;;) {
    const end = result.base.lastIndexOf('~')
    if (end <= 0) return result
    const suffix = result.base.slice(end)
    if (suffix === LINER_PORT_SUFFIX && !result.linerPort) result.linerPort = true
    else if (suffix === ROCKET_PORT_SUFFIX && !result.rocketPort) result.rocketPort = true
    else if (!result.density && Object.hasOwn(expeditionDensities, suffix.slice(1))) result.density = suffix.slice(1) as ExpeditionDensity
    else return result
    result.base = result.base.slice(0, end)
  }
}

export function hasRocketPort(seed: string, version: number) {
  if (version < MOON_GENERATOR_VERSION) return false
  const { base, rocketPort } = splitExpeditionSeed(seed)
  return rocketPort || hashAt(0, 9620, 0, seedHash(base)) < .28
}

/** Mark a seed as a liner port, keeping an existing mark single. */
export const linerPortSeed = (seed: string) => splitExpeditionSeed(seed).linerPort ? seed : seed + LINER_PORT_SUFFIX

/** Keep the outline and geology stable when a player picks only a different density. */
export const islandLayoutSeed = (seed: string, version: number) =>
  version < EXPEDITION_GENERATOR_VERSION ? seed : splitExpeditionSeed(seed).base

export function expeditionDensity(seed: string): ExpeditionDensity {
  const { base, density } = splitExpeditionSeed(seed)
  if (density) return density
  const roll = hashAt(0, 2401, 0, seedHash(base))
  if (roll < .12) return 'wild'
  if (roll < .31) return 'vereinzelt'
  if (roll < .78) return 'normal'
  return 'reich'
}
