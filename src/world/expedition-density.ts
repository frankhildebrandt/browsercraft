import { EXPEDITION_GENERATOR_VERSION } from './grid'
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

/** Split a seed into the part that shapes the island, an optional density and the liner-port mark. */
export function splitExpeditionSeed(seed: string): { base: string; density?: ExpeditionDensity; linerPort: boolean } {
  const linerPort = seed.length > LINER_PORT_SUFFIX.length && seed.endsWith(LINER_PORT_SUFFIX)
  const rest = linerPort ? seed.slice(0, -LINER_PORT_SUFFIX.length) : seed
  const end = rest.lastIndexOf('~')
  const value = rest.slice(end + 1)
  return end > 0 && Object.hasOwn(expeditionDensities, value)
    ? { base: rest.slice(0, end), density: value as ExpeditionDensity, linerPort }
    : { base: rest, linerPort }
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
