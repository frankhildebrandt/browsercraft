import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { HOUSE, WELL, inOctagon, insideOctagon, side } from './plan'

/**
 * The octagonal drum between terrace and dome: quartz pillars at its edges, copper windows in the straight sides and
 * a band of crystal inlay where the builders of the model wrote their verses. The front side is the door.
 */
export function drum(p: PrefabBuilder, { accent }: { accent: number }) {
  const { drum: half, hall, dome } = HOUSE
  for (let x = -half; x <= half; x++) for (let z = -half; z <= half; z++) {
    if (!inOctagon(half, x, z)) continue
    p.cell(x, hall, z, B.MarbleTiles)
    if (insideOctagon(half, x, z)) {
      p.box(x, hall + 1, z, x, dome - 1, z, B.Air)
      continue
    }
    const near = Math.min(Math.abs(x), Math.abs(z))
    if (near === side(half)) {
      p.box(x, hall + 1, z, x, dome - 1, z, B.QuartzPillar)
      continue
    }
    const straight = near < side(half)
    p.cell(x, hall + 1, z, B.GraniteAshlar)
    p.box(x, hall + 2, z, x, dome - 2, z, straight ? B.CopperWindow + (p.rotation + Number(Math.abs(x) > Math.abs(z))) % 2 : accent)
    p.cell(x, dome - 1, z, accent)
  }
  p.box(-1, hall + 1, half, 1, dome - 2, half, B.Air)
}

/** Rails around the opening for the cascade, seats to look up from, and the stall of the finds outside the door. */
export function hallFurnishing(p: PrefabBuilder) {
  const y = HOUSE.hall + 1
  const { half, back, front } = WELL
  for (const x of [-half - 1, half + 1]) p.box(x, y, back + 1, x, y, front + 1, B.CopperFence)
  p.box(-half, y, front + 1, half, y, front + 1, B.CopperFence)
  for (const s of [-1, 1]) {
    p.box(s * 5, y, -1, s * 5, y, 1, B.UpholsteredBench)
    p.cell(s * 4, y, 4, B.QuartzLantern)
  }
  // The stall with boxed finds for sale stands against the drum beside the door.
  p.box(-4, y, 7, -3, y, 7, B.DiningTable)
  p.cell(-4, y + 1, 7, B.Quartz)
}
