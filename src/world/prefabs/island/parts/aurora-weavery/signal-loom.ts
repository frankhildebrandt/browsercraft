import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

interface SignalLoom { span: number; high: number; height: number; ends: number }

/** Suspend the signal cloth between two split needle eyes, with loose ends clear of the roof. */
export function signalLoom(p: PrefabBuilder, { span, high, height, ends }: SignalLoom) {
  const axis = p.rotation % 2
  for (const side of [-1, 1]) {
    const x = side * span, tip = height + (side === high ? 2 : -1)
    p.box(x, 1, 0, x, tip - 4, 0, Block.TarredTimber)
    for (const edge of [-1, 1]) {
      p.box(x + edge, tip - 4, 0, x + edge, tip - 2, 0, Block.PaintedCedar)
    }
    p.box(x - 1, tip - 5, 0, x + 1, tip - 5, 0, Block.TarredTimber)
    p.box(x - 1, tip - 1, 0, x + 1, tip - 1, 0, Block.TarredTimber)
    p.cell(x, tip, 0, Block.CopperRidge + p.rotation)
    p.cell(x, tip - 3, 0, Block.QuartzLantern)
    for (const z of [-1, 1]) {
      for (let step = 1; step <= 3; step++) {
        const y = 13 - 2 * step
        p.box(x, y - 2, z * step, x, y, z * step, Block.LarchLog)
        p.cell(x, y + 1, z * step, Block.CopperRoof + (p.rotation + (z > 0 ? 0 : 2)) % 4)
      }
    }
  }
  for (let x = -span + 1; x < span; x++) {
    const t = (high * x + span) / (2 * span)
    const top = Math.round(height - 3 + 3 * t - 23 * t * (1 - t))
    p.cell(x, top, 0, Block.LinenCurtain + axis)
    p.box(x, top - 2, 0, x, top - 1, 0, Block.AuroraBand + axis)
    p.cell(x, top - 3, 0, Block.OchreCurtain + axis)
    const fromNeedle = span - high * x
    if (fromNeedle % 2 === 0 && fromNeedle <= ends * 2) {
      p.box(x, top - 5, 0, x, top - 4, 0, Block.LinenCurtain + axis)
    }
  }
}
