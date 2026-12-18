import { noise, tint } from 'slop3.js/materials/patterns'
import { Tile } from '../../world/tiles'
import { leaves, meadow, turf } from './foliage'
import { furrows, rock, sand, soil } from './ground'
import { paint } from './surface'
import type { Surface } from './surface'
import { bark, lantern, planks, rings } from './wood'
import { biomeSurfaces } from './biome-surfaces'
import { forageSurfaces } from './forage-surfaces'
import { treeSpriteSurfaces } from './tree-sprite-surfaces'
import { geologySurfaces } from './geology-surfaces'
import { furnaceSurface } from './furnace'
import { solarCells } from './solar-cells'
import { constructionSurfaces } from './construction'
import { decorationSurfaces } from './decorations'
import { woodenSurfaces } from './wooden-surfaces'

export function makeSurfaces(): Record<number, Surface> {
  const grass = meadow()
  return {
    ...biomeSurfaces(),
    ...forageSurfaces(),
    ...treeSpriteSurfaces(),
    ...geologySurfaces(),
    ...constructionSurfaces(),
    ...decorationSurfaces(),
    ...woodenSurfaces(),
    [Tile.Meadow]: grass,
    [Tile.Turf]: turf(grass),
    [Tile.Earth]: paint(soil),
    [Tile.Furrows]: paint(furrows),
    [Tile.Stone]: paint((u, v) => rock(u, v)),
    [Tile.Sand]: paint(sand),
    [Tile.Bark]: paint(bark),
    [Tile.Rings]: paint(rings),
    [Tile.Leaves]: leaves(),
    [Tile.Boards]: paint((u, v) => planks(u, v)),
    [Tile.Slabs]: paint((u, v) => rock(u, v, 'slab')),
    [Tile.Bench]: paint((u, v) => planks(u, v, 'bench')),
    [Tile.BenchTop]: paint((u, v) => planks(u, v, 'benchTop')),
    [Tile.Ore]: paint((u, v) => rock(u, v, 'ore')),
    [Tile.FurnaceSide]: paint((u, v) => furnaceSurface(u, v)),
    [Tile.FurnaceTop]: paint((u, v) => furnaceSurface(u, v, true)),
    [Tile.SolarCells]: paint(solarCells),
    [Tile.Glow]: paint((u, v) => lantern(u, v)),
    [Tile.Bedrock]: paint((u, v) => rock(u, v, 'bedrock')),
    [Tile.Water]: paint((u, v) => ({
      color: tint([33, 98, 138], [108, 192, 213], noise(u, v, 7, 401)), height: .5, roughness: .25,
    })),
  }
}
