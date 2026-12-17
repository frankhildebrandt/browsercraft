import { Block } from '../../../block-ids'
import { ellipse } from '../ellipse'
import type { PrefabBuilder } from '../prefab-builder'

/** Raise a shell bed from the seabed around one reachable clam. */
export function reefBank(p: PrefabBuilder, { width, length, coral, sample }: {
  width: number; length: number; coral: number; sample: (x: number, z: number) => number
}) {
  const clamBed = Math.min(-1, p.ground(0, 0) + 1 + Number(sample(0, 0) > .45))
  ellipse(width, length, (x, z, distance) => {
    const roll = sample(x, z)
    if (distance > .7 && roll < .31) return
    const center = x === 0 && z === 0
    const height = 1 + Number(distance < .45 && roll > .45)
    const top = Math.min(-1, p.ground(x, z) + height)
    p.post(x, top - 1, z, p.palette.stone)
    p.cell(x, top, z, center || roll > .52 ? Block.TideLimestone : p.palette.growth)
    if (center) return
    if (roll > .78) p.cell(x, top + 1, z, coral)
    else if (roll > .67) p.cell(x, top + 1, z, Block.PearlShell)
  })
  p.box(-1, clamBed + 1, -1, 1, clamBed + 3, 1, Block.Water)
  p.cell(0, clamBed + 1, 0, Block.PearlClam)
}

/** Root a colony in the local seabed even where the bank slopes away. */
export function colony(p: PrefabBuilder, x: number, z: number, rise: number, bed: number, tip: number) {
  const y = p.ground(x, z) + rise
  p.post(x, y, z, bed)
  p.cell(x, y + 1, z, tip)
}

/** A clear water column lets a diver harvest the clam from above. */
export function pearlPocket(p: PrefabBuilder, x: number, z: number) {
  const y = p.ground(x, z) + 1
  p.post(x, y, z, Block.TideLimestone)
  p.cell(x, y + 1, z, Block.PearlClam)
  p.box(x, y + 2, z, x, y + 3, z, Block.Water)
}
