import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { cone, gable } from './roof-courses'

type Draw = Pick<PrefabBuilder, 'box' | 'cell'>

export function placeHall(p: Draw, x: number, z: number, width: number, depth: number, height: number, wall: number) {
  p.box(x, 1, z, x + width, height, z + depth, wall)
  p.box(x + 1, 1, z + 1, x + width - 1, height - 1, z + depth - 1, Block.Air)
  const door = x + Math.floor(width / 2) - 1
  p.box(door, 1, z, door + 3, 6, z, Block.Air)
  p.box(door - 1, 7, z - 1, door + 4, 7, z, Block.MageRoofTile)
  p.box(door, 9, z, door + 3, 12, z, Block.VioletAbbeyWindow)
  p.box(x + 2, height - 5, z, x + width - 2, height - 3, z, Block.VioletAbbeyWindow)
  p.box(x + width, height - 5, z + 6, x + width, height - 3, z + depth - 4, Block.VioletAbbeyWindow)
  p.box(x, height - 5, z + 6, x, height - 5, z + depth - 4, Block.VioletAbbeyWindow)
  for (const y of [7, height - 1]) {
    p.box(x, y, z, x + width, y, z, Block.DockBrass)
    p.box(x, y, z + depth, x + width, y, z + depth, Block.DockBrass)
    p.box(x, y, z, x, y, z + depth, Block.DockBrass)
    p.box(x + width, y, z, x + width, y, z + depth, Block.DockBrass)
  }
  for (let i = 6; i < width - 4; i += 7) {
    p.box(x + i, 1, z - 1, x + i + 1, 6, z, wall)
    p.box(x + i, 1, z + 3, x + i, height - 6, z + 3, Block.Marble)
    p.box(x + i, 1, z + depth - 3, x + i, height - 6, z + depth - 3, Block.Marble)
  }
  gable(p, x, z, width, depth, height + 1, Block.MageRoofTile, Math.min(12, Math.floor(width / 3)))
  // A single ridge lantern leaves the market floor and its aisles open.
  const lanternX = x + Math.floor(width / 2), lanternZ = z + Math.floor(depth * .67)
  const ridge = height + Math.min(12, Math.floor(width / 3), Math.floor((depth - 1) / 2))
  p.box(lanternX - 2, ridge + 1, lanternZ - 2, lanternX + 2, ridge + 4, lanternZ + 2, Block.AmberAbbeyWindow)
  cone(p, lanternX, lanternZ, 3, ridge + 5, Block.MageRoofTile)
  for (const side of [x + 3, x + width - 3]) {
    p.box(side, 1, z + 5, side, 1, z + depth - 5, Block.OakParquet)
    p.box(side, 5, z + 5, side === x + 3 ? x : x + width, 5, z + 5, Block.DockBrass)
    p.cell(side, 4, z + 5, Block.HangingLantern)
    p.cell(side, 2, z + 5, Block.PotionBottles)
    p.cell(side, 2, z + depth - 5, Block.FreightCrate)
  }
  p.cell(door + 1, 1, z + 3, Block.UpholsteredBench)
}

export function placePlaza(p: Draw, x: number, z: number, span: number, wall: number) {
  p.box(x - span, 0, z - span, x + span, 0, z + span, Block.MarbleTiles)
  p.box(x - span, 1, z - span, x + span, 8, z + span, Block.Air)
  p.box(x - 2, 0, z - 2, x + 2, 0, z + 2, Block.Water)
  p.box(x - 3, 1, z - 3, x + 3, 1, z - 3, wall)
  p.box(x - 3, 1, z + 3, x + 3, 1, z + 3, wall)
  p.box(x - 3, 1, z - 3, x - 3, 1, z + 3, wall)
  p.box(x + 3, 1, z - 3, x + 3, 1, z + 3, wall)
  p.cell(x, 1, z, Block.Air)
  for (const side of [-span + 2, span - 2]) {
    p.cell(x + side, 1, z, Block.WoodenSeat)
    p.cell(x, 1, z + side, Block.WoodenSeat)
  }
  for (let i = -span + 3; i <= span - 3; i += 4) {
    for (const [cx, cz] of [[x + i, z - span + 1], [x + i, z + span - 1], [x - span + 1, z + i], [x + span - 1, z + i]]) {
      p.box(cx, 1, cz, cx, 8, cz, Block.Marble)
      p.cell(cx, 9, cz, Block.DockBrass)
    }
  }
  p.box(x - span + 1, 7, z - span + 1, x + span - 1, 7, z - span + 1, Block.MageRoofTile)
  p.box(x - span + 1, 7, z + span - 1, x + span - 1, 7, z + span - 1, Block.MageRoofTile)
  p.box(x - span + 1, 7, z - span + 1, x - span + 1, 7, z + span - 1, Block.MageRoofTile)
  p.box(x + span - 1, 7, z - span + 1, x + span - 1, 7, z + span - 1, Block.MageRoofTile)
  p.cell(x, 6, z + span - 1, Block.PaperLantern)
}
