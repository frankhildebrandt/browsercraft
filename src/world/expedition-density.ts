import { EXPEDITION_GENERATOR_VERSION } from './grid'
import { hashAt, seedHash } from './noise'

export const expeditionDensities = {
  wild: 'Unberührt',
  vereinzelt: 'Einzelner Fundort',
  normal: 'Verstreute Fundorte',
  reich: 'Dicht erschlossen',
} as const

export type ExpeditionDensity = keyof typeof expeditionDensities

export function splitExpeditionSeed(seed: string): { base: string; density?: ExpeditionDensity } {
  const end = seed.lastIndexOf('~')
  const value = seed.slice(end + 1)
  return end > 0 && Object.hasOwn(expeditionDensities, value)
    ? { base: seed.slice(0, end), density: value as ExpeditionDensity }
    : { base: seed }
}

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
