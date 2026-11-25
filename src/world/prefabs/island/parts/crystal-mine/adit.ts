import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Join a dry loading apron to the lined descent through the mine portal. */
export function aditMouth(p: PrefabBuilder, { depth, portal, rubble }: {
  depth: number; portal: 'Holzjoch' | 'Steinrahmen'; rubble: boolean
}) {
  const { stone, trim, beam } = p.palette
  const columns = portal === 'Holzjoch' ? beam : stone
  for (let z = 0; z <= 2; z++) {
    for (let x = -3; x <= 3; x++) p.post(x, 0, z, stone)
  }
  p.box(-2, 1, 0, 2, 3, 2, Block.Air)
  p.box(0, 1, 0, 0, 1, 2, Block.MineTrack + p.rotation % 2)
  for (const side of [-1, 1]) {
    p.box(side * 2, 1, 0, side * 2, 3, 0, columns)
    p.cell(side * 2, 2, 1, Block.QuartzLantern)
  }
  p.box(-3, 4, 0, 3, 4, 0, columns)
  p.cell(0, 4, 0, trim)
  p.cell(-2, 1, 2, Block.RopeCoil)
  p.cell(2, 1, 2, rubble ? Block.StoneHalf : Block.FreightCrate)
  for (let step = 0; step <= depth; step++) {
    const z = -step - 1, y = -step
    p.box(-2, y - 1, z, 2, y + 4, z, stone)
    p.box(-1, y + 1, z, 1, y + 3, z, Block.Air)
    p.box(-1, y, z, 1, y, z, Block.StoneStairs + p.rotation)
  }
}

/** Support the straight rail line and leave a vein exposed in the working face. */
export function aditGallery(p: PrefabBuilder, { run, gem, rubble }: { run: number; gem: number; rubble: boolean }) {
  const { stone, beam } = p.palette
  p.box(-2, 0, -1, 2, 4, run, stone)
  p.box(-1, 1, 0, 1, 3, run, Block.Air)
  p.box(0, 1, 0, 0, 1, run, Block.MineTrack + p.rotation % 2)
  for (let z = 2; z < run; z += 4) {
    for (const x of [-2, 2]) p.box(x, 1, z, x, 3, z, beam)
    p.box(-1, 3, z, 1, 3, z, Block.Deadwood + (p.rotation + 1) % 2)
    p.cell(-1, 2, z, Block.QuartzLantern)
  }
  p.box(-1, 1, -1, 0, 1, -1, gem)
  p.box(1, 2, -1, 1, 3, -1, gem)
  p.cell(0, 2, -1, Block.Ore)
  p.cell(1, 1, 1, Block.GlowMoss)
  if (rubble) p.cell(-1, 1, 1, Block.StoneHalf)
}
