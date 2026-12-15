import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { AISLE, PAVING } from './shelter'
import { clearAbove, YARD_DEPTH, type Bay } from './plan'

/** The paved yard in front of the fire mouth, cut into the slope or banked up with the last floor. */
export function stokeYard(p: PrefabBuilder, { head: { z0, floor } }: { head: Bay }) {
  const half = AISLE.eaves, front = z0 - YARD_DEPTH
  for (let x = -half - 1; x <= half + 1; x++) for (let z = front - 1; z < z0; z++) {
    const rim = Math.abs(x) > half || z < front
    clearAbove(p, x, z, floor)
    p.post(x, floor, z, p.palette.stone)
    if (!rim) p.cell(x, floor, z, Math.abs(x) <= 1 && z >= z0 - 2 ? B.BasaltBricks : PAVING.paving)
    else if (p.ground(x, z) > floor) p.box(x, floor, z, x, p.ground(x, z), z, p.palette.stone)
    else if (p.ground(x, z) < floor - 2) p.cell(x, floor + 1, z, B.LarchFence)
  }
  const billet = B.SplitFirewood + p.rotation % 2
  p.box(2, floor + 1, front, half, floor + 1, front, billet)
  p.box(3, floor + 2, front, half - 1, floor + 2, front, billet)
  p.cell(-half + 1, floor + 1, front + 1, B.LarchLog)
  p.cell(-half + 2, floor + 1, front, billet)
  for (const x of [-half, half]) {
    p.cell(x, floor + 1, z0 - 1, B.LarchLog)
    p.cell(x, floor + 2, z0 - 1, B.CopperLantern)
  }
  p.workspot('stoke', 0, z0 - 2, [0, z0], floor + 1)
}

/** Failed firings thrown out beside the lower chambers: a glazed heap that lies on the slope as it falls. */
export function sherdHeap(p: PrefabBuilder, { head: { z0 }, roll }: { head: Bay; roll: (x: number, z: number) => number }) {
  const reach = 5, cx = AISLE.eaves + 3, cz = z0 + reach + 1
  for (let x = AISLE.eaves + 1; x <= cx + reach; x++) for (let z = cz - reach - 1; z <= cz + reach + 2; z++) {
    const chance = roll(x, z)
    const height = Math.round(2.9 - Math.hypot(x - cx, (z - cz) * .75) * .75 + chance * .9)
    const y = p.ground(x, z) + 1
    for (let i = 0; i < height; i++) {
      const tone = (chance * 7 + i * 3) % 7
      p.cell(x, y + i, z, tone < 4 ? B.GreenCeramic : tone < 6.3 ? B.GlazedTerracotta : B.Terracotta)
    }
  }
}
