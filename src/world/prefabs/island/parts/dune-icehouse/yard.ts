import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { counter } from '../toolkit'

/** Narrow reflecting pools share a buttressed shade wall and an open-sided keeper's loggia. */
export function freezingYard(p: PrefabBuilder, { side, basins, front, door }: {
  side: number; basins: number; front: number; door: number
}) {
  for (let x = -9; x <= 9; x++) for (let z = door; z <= front; z++) p.post(x, -1, z, B.SandstoneAshlar)
  p.box(-9, 0, door, 9, 0, front, B.Sandstone)
  p.box(-1, 0, door, 1, 0, front, B.TravertineTile)
  for (let z = door + 1; z <= front; z += 3) p.cell(0, 0, z, B.CompassMosaic)
  for (let n = 0; n < basins; n++) {
    const z = door + 1 + n * 3
    p.box(side * 3, 0, z, side * 7, 0, z + 2, B.GreenCeramic)
    p.box(side * 4, 0, z, side * 6, 0, z + 1, B.Water)
    const wall = side * 8
    p.box(wall, 1, z, wall, 4, z + 2, B.AmberClay)
    p.box(wall, 4, z, wall, 4, z + 2, B.SandstoneCarving)
    p.box(wall, 5, z, wall, 5, z + 2, B.SandstoneAshlarHalf)
    p.box(side * 9, 1, z, side * 9, 3, z, B.SandstoneAshlar)
    p.cell(wall, 6, z, B.SandstoneAshlarHalf)
    p.cell(wall - side, 3, z, B.CopperGrille)
  }
  const end = front - 2, outer = -8 * side, inner = -4 * side
  p.box(outer, 1, door + 1, outer, 3, end, B.AmberClay)
  for (const z of [door + 1, end]) {
    for (const x of [outer, inner]) {
      p.box(x, 1, z, x, 3, z, B.AcaciaLog)
      p.cell(x, 4, z, B.DockBrass)
    }
  }
  p.box(outer, 4, door + 1, inner, 4, end, B.AcaciaBoards)
  p.box(outer, 5, door + 1, outer, 5, end, B.OchreTile)
  p.box(inner, 4, door + 1, inner, 4, end, B.WindCloth)
  for (let z = door + 1; z <= end; z++) {
    const cloth = (z - door) % 4 < 2 ? B.CanvasLinen : B.TealHide
    p.cell(inner + side, 4, z, cloth)
    p.box(inner + 2 * side, 3, z, inner + 2 * side, 4, z, cloth)
  }
  p.bed(-7 * side, 1, door + 3, 2)
  p.place(counter, [-6 * side, 1, end], { length: 1, finish: 'market', object: 'jug' })
  p.cell(-5 * side, 1, end - 1, B.WickerStool)
  p.cell(inner, 3, end - 1, B.HangingLantern)
  p.workspot('stock', -5 * side, door + 2, [-7 * side, door + 3], 1)
  p.workspot('sweep', -2 * side, front - 1, [0, front - 1], 1)
}
