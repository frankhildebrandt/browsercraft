import { Block } from './block-ids'
import type { ExpandedBiome } from './expanded-biomes'
import { rockTerraces, smoothRelief } from 'slop3.js/terrain/relief'
import { noise } from './noise'
import { WATERLINE } from './ocean'
import type { UplandLake } from './upland-lakes'

export const steppeBiome = {
  grauweite: {
    name: 'Grauweite', terrain: [Block.SteppeDust, Block.WindLimestone, Block.ShellGravel],
    tree: 'oak', log: Block.AcaciaLog, leaves: Block.AcaciaLeaves, treeHeight: 4, density: .019,
    relief: [38, 8, 6, 3, 'karst', 12], accent: Block.WindLimestone, minerals: [Block.CopperOre, Block.Quartz],
  },
} as const satisfies Record<string, ExpandedBiome>

/** Keep broad, walkable flats between bands of eroded limestone. */
export function steppeHeight(height: number, x: number, z: number, coast: number, seed: number, scale: number) {
  const inland = smoothRelief(5, 28, coast) * smoothRelief(22, 41, Math.hypot(x, z))
  if (inland === 0) return height
  const stretch = Math.sqrt(scale)
  const broad = noise(x / (72 * stretch), z / (96 * stretch), seed + 2803)
  const shelf = 45 + broad * 9
  const ridges = noise((x + z * .35) / (35 * stretch), z / (106 * stretch), seed + 2804)
  const crest = smoothRelief(.54, .85, ridges) * (15 + 22 * broad)
  const bench = shelf + crest
  const natural = bench + (rockTerraces(bench, 5) - bench) * smoothRelief(3, 23, crest) * .62
  return Math.floor(height + (natural - height) * inland * .82)
}

export function steppeLayer(height: number, coast: number, grain: number): [number, number] {
  if (height <= WATERLINE + 2 && coast < 14) return [Block.ShellGravel, Block.WindLimestone]
  const exposed = grain > .70 || height > WATERLINE + 31 + grain * 8
  return [exposed ? Block.WindLimestone : Block.SteppeDust, Block.WindLimestone]
}

/** Taller vegetation is confined to the freshwater banks. */
export function springMoisture(lakes: readonly UplandLake[], x: number, z: number, height: number) {
  for (const lake of lakes) {
    if (height < lake.level || height > lake.level + 8) continue
    const shore = lake.proximity(x, z, 1.82)
    if (shore < 1 || shore > 1.82) continue
    return (1 - smoothRelief(1.17, 1.82, shore)) * (1 - smoothRelief(4, 8, height - lake.level))
  }
  return 0
}
