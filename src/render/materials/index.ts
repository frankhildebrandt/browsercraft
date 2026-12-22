import { noise, tint } from 'slop3.js/materials/patterns'
import { Tile } from '../../world/tiles'
import { leaves, meadow, turf } from './foliage'
import { furrows, rock, sand, soil } from './ground'
import { paintAll, recipe, type Recipes } from './surface'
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

/** Every block tile of the atlas, unpainted. */
export function surfaceRecipes(): Recipes {
  return {
    ...biomeSurfaces(),
    ...forageSurfaces(),
    ...treeSpriteSurfaces(),
    ...geologySurfaces(),
    ...constructionSurfaces(),
    ...decorationSurfaces(),
    ...woodenSurfaces(),
    [Tile.Meadow]: meadow,
    [Tile.Turf]: () => turf(meadow()),
    [Tile.Earth]: recipe(soil),
    [Tile.Furrows]: recipe(furrows),
    [Tile.Stone]: recipe((u, v) => rock(u, v)),
    [Tile.Sand]: recipe(sand),
    [Tile.Bark]: recipe(bark),
    [Tile.Rings]: recipe(rings),
    [Tile.Leaves]: leaves,
    [Tile.Boards]: recipe((u, v) => planks(u, v)),
    [Tile.Slabs]: recipe((u, v) => rock(u, v, 'slab')),
    [Tile.Bench]: recipe((u, v) => planks(u, v, 'bench')),
    [Tile.BenchTop]: recipe((u, v) => planks(u, v, 'benchTop')),
    [Tile.Ore]: recipe((u, v) => rock(u, v, 'ore')),
    [Tile.FurnaceSide]: recipe((u, v) => furnaceSurface(u, v)),
    [Tile.FurnaceTop]: recipe((u, v) => furnaceSurface(u, v, true)),
    [Tile.SolarCells]: recipe(solarCells),
    [Tile.Glow]: recipe((u, v) => lantern(u, v)),
    [Tile.Bedrock]: recipe((u, v) => rock(u, v, 'bedrock')),
    [Tile.Water]: recipe((u, v) => ({
      color: tint([33, 98, 138], [108, 192, 213], noise(u, v, 7, 401)), height: .5, roughness: .25,
    })),
  }
}

export const makeSurfaces = () => paintAll(surfaceRecipes())
