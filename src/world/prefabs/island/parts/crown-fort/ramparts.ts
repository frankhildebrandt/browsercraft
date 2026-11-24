import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'

/** Walk from the gate court onto either curtain wall and around the rear. */
export function crownRamparts(p: IslandPrefab, height: number, breach: boolean) {
  const { width: w, length: l } = p
  const stair = Block.CrownStairs + (p.rotation + 2) % 4
  const back = -l + 1
  const top = l - height - 2
  p.box(-w + 1, height, back, w - 1, height, back, Block.CrownPaving)
  for (const sign of [-1, 1]) {
    const x = sign * (w - 1), rail = sign * (w - 2)
    p.box(x, height, back, x, height, top, Block.CrownPaving)
    p.box(rail, height + 1, back + 1, rail, height + 1, top, Block.StoneFence)
    for (let z = back; z <= top; z++) {
      if ((z + l) % 3 === 0 || breach && sign > 0 && z >= -7 && z <= -4) continue
      p.cell(sign * w, height + 1, z, Block.StoneFence)
    }
    for (let step = 1; step <= height; step++) {
      const z = l - 1 - step
      p.post(x, step - 1, z, Block.CrownAshlar)
      p.cell(x, step, z, stair)
      p.post(rail, step, z, Block.MossedAshlar)
      p.cell(rail, step + 1, z, Block.StoneFence)
    }
    p.cell(sign * w, height + 1, back, Block.CrownAshlar)
    p.cell(sign * w, height + 2, back, Block.WardLantern)
  }
  p.box(-w + 2, height + 1, -l, w - 2, height + 1, -l, Block.StoneFence)
  for (let x = -w + 2; x <= w - 2; x++) {
    const edge = p.writtenBlock(p.world(x, height + 1, back + 1))
    if (edge === undefined || edge === Block.Air) p.cell(x, height + 1, back + 1, Block.StoneFence)
  }
  for (const x of [-w + 2, w - 2]) p.cell(x, height + 1, back + 2, Block.BrambleRelief)
}
