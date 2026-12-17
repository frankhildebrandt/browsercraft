import { Block } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'

/** Piles support both the signal and its service deck. The trail meets the deck beside the ladder. */
export function beaconLanding(p: IslandPrefab, width: number, back: number, front: number, floor: number) {
  const { beam } = p.palette
  p.box(-width, 0, back, width, 0, front, floor)
  for (const x of [-width, 0, width]) for (const z of [back, front]) p.post(x, -1, z, beam)
  for (const x of [-width, width]) p.cell(x, 1, front, Block.MooringBollard)
  p.post(-1, 0, front, beam)
  const bottom = Math.max(-3, p.ground(-1, front + 1) + 1)
  if (bottom <= 0) p.box(-1, bottom, front + 1, -1, 0, front + 1, Block.OakLadder + (p.rotation + 2) % 4)
  p.access(0, front + 1, 0)
  p.workspot('watch', 0, 0, [0, back], 1)
}
