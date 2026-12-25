import type { IslandBiome } from '../biomes'
import { Block } from '../block-ids'

export type CaveStyle = 'mine' | 'geode' | 'spring' | 'magma' | 'ossuary' | 'frost'

const volcanic = new Set<IslandBiome>(['vulkan', 'rotbruch', 'basaltwueste'])
const wet = new Set<IslandBiome>(['mondseen', 'leuchtmoor', 'sumpf', 'regenwald', 'nebelwald', 'mangroven', 'flutgarten', 'sporendelta'])
const cold = new Set<IslandBiome>(['alpen', 'frostfjord', 'winterlande', 'windklamm', 'reifgrat'])
const ancient = new Set<IslandBiome>(['nebelkrone', 'grauweite', 'kronenfall', 'wueste', 'mediterran'])
const crystal = new Set<IslandBiome>(['kristallhochland', 'sonnengeoden', 'marmorkarst', 'kupfercanyon'])

/** The kind of underground a biome has below it. */
export function caveCharacter(biome: IslandBiome) {
  if (volcanic.has(biome)) return 'volcanic'
  if (wet.has(biome)) return 'wet'
  if (cold.has(biome)) return 'cold'
  if (ancient.has(biome)) return 'ancient'
  return crystal.has(biome) ? 'crystal' : 'mild'
}

export function caveStyle(biome: IslandBiome, roll: number): CaveStyle {
  if (volcanic.has(biome)) return roll < .22 ? 'mine' : 'magma'
  if (wet.has(biome)) return roll < .21 ? 'geode' : 'spring'
  if (cold.has(biome)) return roll < .58 ? 'frost' : 'mine'
  if (ancient.has(biome)) return roll < .65 ? 'ossuary' : 'mine'
  if (crystal.has(biome)) return roll < .81 ? 'geode' : 'mine'
  return roll < .19 ? 'spring' : roll < .36 ? 'geode' : 'mine'
}

interface CaveClimate { readonly water: number; readonly lava: number }

/** Share of networks holding a lake or a lava sea at either depth. */
export function caveClimate(biome: IslandBiome): Record<'upper' | 'deep', CaveClimate> {
  if (volcanic.has(biome)) return { upper: { water: 0, lava: .6 }, deep: { water: 0, lava: .95 } }
  if (wet.has(biome)) return { upper: { water: .75, lava: 0 }, deep: { water: .3, lava: .5 } }
  if (ancient.has(biome)) return { upper: { water: .3, lava: 0 }, deep: { water: .1, lava: .65 } }
  return { upper: { water: .48, lava: 0 }, deep: { water: .15, lava: .65 } }
}

const names: Record<CaveStyle, readonly [string, string]> = {
  mine: ['Felsstollen', 'Eisenklamm'], geode: ['Kristallgrotte', 'Quarzschlucht'],
  spring: ['Quellgrotte', 'Farnklamm'], magma: ['Schwefelgrotte', 'Basaltschlucht'],
  ossuary: ['Verborgene Krypta', 'Salzschlucht'], frost: ['Frostgrotte', 'Gletscherklamm'],
}

export const caveName = (style: CaveStyle, gorge: boolean) => names[style][Number(gorge)]
export const caveLiquid = (style: CaveStyle) => style === 'magma' ? Block.Lava
  : style === 'spring' || style === 'frost' ? Block.Water : undefined

/** Plants that cover the ground of a zone densely, repeated by how common they are. */
const lush = new Map<number, readonly number[]>([
  [Block.Moss, [Block.BogFern, Block.BogFern, Block.GlowMoss, Block.Starwort, Block.Lanternweed]],
  [Block.SporeLoam, [Block.VeilMushroom, Block.VeilMushroom, Block.GroundSpore, Block.Moonbell]],
])
const barren = new Set<number>([Block.Snow, Block.Ice])
/** Loose or living ground that dripping water does not turn to stone. */
const soft = new Set<number>([...lush.keys(), ...barren, Block.Cinder, Block.GlassScree, Block.PaleScree])

export const growsLush = (ground: number) => lush.has(ground)
export const isSoft = (ground: number) => soft.has(ground)

/** Faint lights on the cave floor, so explorers find their way between lamps. */
export function caveGrowth(biome: IslandBiome, roll: number, ground: number) {
  const plants = lush.get(ground)
  if (plants) return plants[Math.floor(roll * plants.length)]
  if (ground === Block.Cinder) return Block.SulfurVent
  if (barren.has(ground)) return Block.RimeShale
  if (volcanic.has(biome)) return Block.Sulfur
  if (cold.has(biome) || crystal.has(biome)) return roll < .6 ? Block.GlowMoss : Block.Amethyst
  return roll < .72 ? Block.GlowMoss : Block.VeilMushroom
}
