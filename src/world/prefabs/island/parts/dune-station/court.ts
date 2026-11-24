import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { entranceSteps } from '../entrance-steps'

interface SunkenCourt { depth: number; wall: number; floor: number; trim: number }

/** Break a retaining wall into masonry bays on the exposed side of the courtyard. */
function retainingPiers(p: IslandPrefab, trim: number) {
  const { width: w, length: l } = p
  for (const side of [-1, 1]) for (let z = -l + 4; z < l; z += 6) {
    const x = side * (w + 1)
    p.post(x, -2, z, Block.SandstoneAshlar)
    p.cell(x, -1, z, trim)
  }
  for (const x of [-w + 1, -w + 5, w - 5, w - 1]) {
    p.post(x, -2, l + 1, Block.SandstoneAshlar)
    p.cell(x, -1, l + 1, trim)
  }
}

/** Cut a shaded courtyard and build a three-wide stair from its public terrace. */
export function sunkenCourt(p: IslandPrefab, { depth, wall, floor, trim }: SunkenCourt) {
  const { width: w, length: l } = p
  p.foundation(w, l, wall, -1)
  p.box(-w, 0, -l, w, 0, l, wall)
  p.box(-w, 1, -l, w, 4, l, Block.Air)
  p.box(1 - w, 1 - depth, 1 - l, w - 1, 4, l - 2, Block.Air)
  p.box(1 - w, -depth, 1 - l, w - 1, -depth, l - 2, floor)

  for (const x of [-w, w]) {
    p.box(x, -depth, -l, x, 1, l, wall)
    p.box(x, -2, -l, x, -2, l, Block.Gypsum)
    p.box(x, 2, -l, x, 2, l, trim)
  }
  p.box(-w, 1 - depth, -l, w, 2, -l, wall)
  p.box(-w, 3, -l, w, 3, -l, trim)
  for (let step = 0; step < depth; step++) {
    const z = l - 2 - step
    p.box(-2, -depth, z, 2, -step - 1, z, wall)
    p.box(-1, -step, z, 1, -step, z, Block.LimestoneStairs + p.rotation)
    for (const side of [-2, 2]) p.cell(side, -step, z, trim)
  }
  p.box(-1, 0, l - 1, 1, 0, l, floor)
  p.box(-1, -depth, l - 7, 1, -depth, l - 2 - depth, Block.TravertineTile)
  for (const side of [-1, 1]) {
    p.box(side * 3, 1, l - 1, side * (w - 1), 1, l - 1, Block.CopperFence)
    p.cell(side * 2, 1, l - 1, trim)
    p.cell(side * 2, 2, l - 1, Block.SaltLantern)
  }
  retainingPiers(p, trim)
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
}
