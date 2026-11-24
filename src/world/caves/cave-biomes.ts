import type { IslandBiome } from '../biomes'
import { Block } from '../block-ids'

export type CaveStyle = 'mine' | 'geode' | 'spring' | 'magma' | 'ossuary' | 'frost'

const volcanic = new Set<IslandBiome>(['vulkan', 'rotbruch', 'basaltwueste'])
const wet = new Set<IslandBiome>(['mondseen', 'leuchtmoor', 'sumpf', 'regenwald', 'nebelwald', 'mangroven', 'flutgarten', 'sporendelta'])
const cold = new Set<IslandBiome>(['alpen', 'frostfjord', 'winterlande', 'windklamm', 'reifgrat'])
const ancient = new Set<IslandBiome>(['nebelkrone', 'grauweite', 'kronenfall', 'wueste', 'mediterran'])
const crystal = new Set<IslandBiome>(['kristallhochland', 'sonnengeoden', 'marmorkarst', 'kupfercanyon'])

export function caveStyle(biome: IslandBiome, roll: number): CaveStyle {
  if (volcanic.has(biome)) return roll < .22 ? 'mine' : 'magma'
  if (wet.has(biome)) return roll < .21 ? 'geode' : 'spring'
  if (cold.has(biome)) return roll < .58 ? 'frost' : 'mine'
  if (ancient.has(biome)) return roll < .65 ? 'ossuary' : 'mine'
  if (crystal.has(biome)) return roll < .81 ? 'geode' : 'mine'
  return roll < .19 ? 'spring' : roll < .36 ? 'geode' : 'mine'
}

const names: Record<CaveStyle, readonly [string, string]> = {
  mine: ['Felsstollen', 'Eisenklamm'], geode: ['Kristallgrotte', 'Quarzschlucht'],
  spring: ['Quellgrotte', 'Farnklamm'], magma: ['Schwefelgrotte', 'Basaltschlucht'],
  ossuary: ['Verborgene Krypta', 'Salzschlucht'], frost: ['Frostgrotte', 'Gletscherklamm'],
}

export const caveName = (style: CaveStyle, gorge: boolean) => names[style][Number(gorge)]
export const caveLiquid = (style: CaveStyle) => style === 'magma' ? Block.Lava
  : style === 'spring' || style === 'frost' ? Block.Water : undefined
