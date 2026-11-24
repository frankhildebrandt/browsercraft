import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

interface ListeningPool { length: number; step: number; rim: number }

/** Line a still-water basin with a one-step shelf and a lantern at the deeper end. */
export function listeningPool(p: PrefabBuilder, { length, step, rim }: ListeningPool) {
  p.box(-2, -2, -1, 2, 0, length, rim)
  p.box(-1, -1, 0, 1, 0, length - 1, Block.Air)
  p.box(-1, -1, 0, 1, -1, length - 1, Block.Water)
  p.box(-1, -1, step, 1, -1, step, Block.TideLimestone)
  p.cell(-2, 1, length - 1, Block.QuartzLantern)
  p.cell(2, 1, 0, Block.CeramicJug)
}
