import { Block } from './blocks'

export const TILE_RESOLUTION = 128
export const ATLAS_TILES = 5
export const TILE_GUTTER = 16
export const TILE_STRIDE = TILE_RESOLUTION + TILE_GUTTER * 2
export const ATLAS_SIZE = TILE_STRIDE * ATLAS_TILES

export const Tile = {
  Meadow: 0, Turf: 1, Earth: 2, Stone: 3, Sand: 4, Bark: 5, Rings: 6,
  Leaves: 7, Boards: 8, Slabs: 9, Bench: 10, BenchTop: 11, Ore: 12, Glow: 13, Bedrock: 14, Water: 15, Furrows: 16,
} as const

const side: Record<number, number> = {
  [Block.Meadow]: Tile.Turf, [Block.Earth]: Tile.Earth, [Block.Stone]: Tile.Stone,
  [Block.Sand]: Tile.Sand, [Block.Log]: Tile.Bark, [Block.Leaves]: Tile.Leaves,
  [Block.Boards]: Tile.Boards, [Block.Slabs]: Tile.Slabs, [Block.Bench]: Tile.Bench,
  [Block.Ore]: Tile.Ore, [Block.Glow]: Tile.Glow, [Block.Base]: Tile.Bedrock, [Block.Water]: Tile.Water,
  [Block.TilledEarth]: Tile.Earth, [Block.Dock]: Tile.Boards,
}

export function faceTile(block: number, dy: number): number {
  if (block === Block.Meadow && dy) return dy > 0 ? Tile.Meadow : Tile.Earth
  if (block === Block.TilledEarth && dy > 0) return Tile.Furrows
  if (block === Block.Log && dy) return Tile.Rings
  if (block === Block.Bench && dy) return dy > 0 ? Tile.BenchTop : Tile.Boards
  return side[block] ?? 0
}
