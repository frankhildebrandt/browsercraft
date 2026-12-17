import type { IslandOutline } from 'slop3.js/terrain/islands'
import { SHAPED_ISLAND_GENERATOR_VERSION } from './grid'
import { hashAt, seedHash } from './noise'
import { islandLayoutSeed } from './expedition-density'

export const islandOutlines = {
  wild: 'Organische Küste', tee: 'T-Insel', elbow: 'L-Insel', atoll: 'O-Insel · Lagune', strip: 'I-Insel',
  rectangle: 'Rechteck', square: 'Quadrat', horseshoe: 'U-Insel', cross: 'Kreuz', crescent: 'Sichel',
  diamond: 'Raute', twin: 'Doppelinsel', fork: 'Y-Insel', oval: 'Oval', archipelago: 'Archipel',
} as const satisfies Record<IslandOutline, string>

export type { IslandOutline }
const outlines = Object.keys(islandOutlines) as IslandOutline[]

export const validOutline = (value: unknown): value is IslandOutline =>
  typeof value === 'string' && Object.hasOwn(islandOutlines, value)

export function islandOutline(seed: string, generator: number, selected?: IslandOutline): IslandOutline {
  if (generator < SHAPED_ISLAND_GENERATOR_VERSION) return 'wild'
  return selected ?? outlines[Math.floor(hashAt(0, 607, 0, seedHash(islandLayoutSeed(seed, generator))) * outlines.length)]
}

export const validSavedOutline = (value: unknown, generator: number) =>
  value === undefined || (validOutline(value) && (generator >= SHAPED_ISLAND_GENERATOR_VERSION || value === 'wild'))
