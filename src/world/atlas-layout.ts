import { decorativeBlocks } from '../blocks/definitions/decoration/catalog'
import type { DecorativeBlock } from '../blocks/families/decorative-block'
import { doorKinds } from '../blocks/definitions/doors/catalog'
import { forageBlocks } from '../blocks/definitions/forage/catalog'
import { geologicalBlocks } from '../blocks/definitions/geology/catalog'
import { terrainBlocks } from '../blocks/definitions/terrain/catalog'
import { otherWoods } from './wood-species'
import type { Wood } from './wood-species'

/** Assign atlas slots independently of the persisted block IDs. */
class TileRange {
  private readonly slots: Map<number, number>
  readonly end: number

  constructor(start: number, blocks: readonly { id: number }[]) {
    this.slots = new Map(blocks.map((block, index) => [block.id, start + index]))
    this.end = start + blocks.length
  }

  get(id: number) { return this.slots.get(id) }
  tile(id: number) {
    const tile = this.get(id)
    if (tile === undefined) throw new Error(`Kein Texturfeld für Block ${id}.`)
    return tile
  }
}

/** Another block whose side already shows the finish of this block's top, so both can share one tile. */
function twinSide({ id, color, top }: DecorativeBlock) {
  return top && decorativeBlocks.find(other => other.id !== id && other.pattern === top && other.color === color && !other.light)
}

const terrain = new TileRange(17, terrainBlocks)
const forage = new TileRange(terrain.end, forageBlocks)
const geology = new TileRange(forage.end, geologicalBlocks)
const rings = new TileRange(geology.end, geologicalBlocks.filter(block => block.finish === 'wood'))
const furnace = rings.end
const chest = furnace + 2
const tnt = chest + 2
const doors = tnt + 3
const decorSides = new TileRange(doors + doorKinds.filter(door => door.finish === undefined).length * 2, decorativeBlocks)
const sharedTops = new Map(decorativeBlocks.flatMap(block => {
  const twin = twinSide(block)
  return twin ? [[block.id, twin.id] as const] : []
}))
const decorTops = new TileRange(decorSides.end, decorativeBlocks.filter(block => block.top && !sharedTops.has(block.id)))
const WOOD_TILES = 6
const treeTiles = decorTops.end + otherWoods.length * WOOD_TILES

export const TILE_RESOLUTION = 128
export const ATLAS_TILES = Math.ceil(Math.sqrt(treeTiles + 7))
// Eight texels leave one padded texel at the third mip level and fit 28 rows within 4096.
export const TILE_GUTTER = 8
export const TILE_STRIDE = TILE_RESOLUTION + TILE_GUTTER * 2
export const ATLAS_SIZE = TILE_STRIDE * ATLAS_TILES

export const Tile = {
  Meadow: 0, Turf: 1, Earth: 2, Stone: 3, Sand: 4, Bark: 5, Rings: 6,
  Leaves: 7, Boards: 8, Slabs: 9, Bench: 10, BenchTop: 11, Ore: 12, Glow: 13, Bedrock: 14, Water: 15, Furrows: 16,
  FurnaceSide: furnace, FurnaceTop: furnace + 1, ChestSide: chest, ChestTop: chest + 1,
  TntSide: tnt, TntTop: tnt + 1, TntBottom: tnt + 2,
  SolarCells: treeTiles + 6,
} as const

export const biomeTile = (id: number) => terrain.tile(id)
export const forageTile = (id: number) => forage.tile(id)
export const geologyTile = (id: number) => geology.tile(id)
export const speciesRingsTile = (id: number) => rings.tile(id)
export const doorTile = (species: number, upper: boolean) => doors + species * 2 + Number(upper)
export const decorativeTile = (id: number, top = false) =>
  (top ? decorTops.get(id) : undefined) ?? decorSides.get(top ? sharedTops.get(id) ?? id : id)
export const WoodTile = { Boards: 0, Bench: 1, BenchTop: 2, Chest: 3, ChestTop: 4, Glow: 5 } as const
export const woodTile = (wood: Wood, face: typeof WoodTile[keyof typeof WoodTile]) =>
  decorTops.end + (wood.index - 1) * WOOD_TILES + face
export const TreeTile = { Leaves: treeTiles, Seeded: treeTiles + 1, Shoot: treeTiles + 2, Sapling: treeTiles + 3,
  YoungTree: treeTiles + 4, Seed: treeTiles + 5 } as const
