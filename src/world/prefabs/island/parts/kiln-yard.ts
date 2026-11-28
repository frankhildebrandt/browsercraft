import { Block } from '../../../block-ids'
import { ellipse } from '../ellipse'
import type { IslandPrefab } from '../island-prefab'
import type { PrefabBuilder, PrefabChest } from '../prefab-builder'
import { approach } from './regional/fittings'
import { slateGable } from './slate-gable'

/** Lay a level, grounded work yard and leave a clear walk from the field. */
export function kilnYard(p: IslandPrefab, halfWidth: number, halfLength: number, paving: number) {
  p.foundation(halfWidth, halfLength, p.palette.stone, -1)
  p.box(-halfWidth, 0, -halfLength, halfWidth, 0, halfLength, paving)
  for (let x = -halfWidth; x <= halfWidth; x++) for (let z = -halfLength; z <= halfLength; z++) {
    p.box(x, 1, z, x, Math.max(3, p.ground(x, z)), z, Block.Air)
  }
  approach(p, halfLength + 1)
}

interface FiringOvenOptions {
  body: 'round' | 'square'
  brick: number
  flue: number
  weathered: boolean
}

/** Build the masonry around an exposed, usable furnace and its tapered flue. */
export function firingOven(p: PrefabBuilder, { body, brick, flue, weathered }: FiringOvenOptions) {
  const curb = weathered ? Block.GraphiteClinker : Block.Terracotta
  if (body === 'round') {
    ellipse(2, 2, (x, z) => p.box(x, 1, z, x, Math.abs(x) + Math.abs(z) === 2 ? 3 : 4, z, brick))
    ellipse(1, 1, (x, z) => p.cell(x, 5, z, brick))
  } else {
    p.box(-2, 1, -2, 2, 3, 1, brick)
    p.box(-2, 4, -2, 2, 4, 1, curb)
  }
  p.box(0, 5, -1, 0, flue, -1, brick)
  p.cell(0, flue, -1, curb)
  p.cell(0, flue + 1, -1, Block.IronFence)
  p.box(-1, 0, 2, 1, 0, 3, Block.SlagBrick)
  for (const x of [-1, 1]) {
    p.box(x, 1, 2, x, 2, 2, brick)
    p.cell(x, 3, 2, Block.BrickStairs + (p.rotation + (x < 0 ? 1 : 3)) % 4)
  }
  p.cell(0, 3, 2, curb)
  p.box(0, 1, 2, 0, 2, 2, Block.Air)
  p.cell(0, 1, 1, Block.Furnace)
  p.cell(0, 2, 1, curb)
  p.workspot('stoke', 0, 4, [0, 1], 1)
}

interface DryingShelterOptions {
  ware: 'pottery' | 'bricks'
  racks: number
  roof: number
  stock: PrefabChest['loot']
}

/** Shelter the bench and the work in progress while keeping the front and side open. */
export function dryingShelter(p: PrefabBuilder, { ware, racks, roof, stock }: DryingShelterOptions) {
  const { beam, wood } = p.palette
  for (const x of [-2, 2]) for (const z of [-2, 2]) p.box(x, 1, z, x, 4, z, beam)
  p.box(-2, 3, -2, 2, 4, -2, wood)
  p.place(slateGable, [0, 0, 0], { width: 2, length: 2, eaves: 5, tile: roof, wall: wood, underlay: wood,
    flatCourse: roof === Block.SlateRoof ? Block.BlueSlate : Block.ClayRoofTile })
  p.box(-1, 1, -1, 1, 1, -1, wood)
  for (let i = 0; i < racks; i++) {
    const block = ware === 'bricks' ? i % 2 ? Block.RedClay : Block.Brick : i === 1 ? Block.ClayPlanter : Block.CeramicJug
    p.cell(i - 1, 2, -1, block)
  }
  p.cell(0, 1, 0, Block.Bench)
  p.cell(-1, 2, 0, Block.CopperLantern)
  p.cell(-1, 1, 0, Block.FreightCrate)
  p.treasure(1, 1, 1, stock)
  p.workspot('stock', 0, 2, [0, -1], 1)
}
