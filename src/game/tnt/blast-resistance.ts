import { blocks } from '../../blocks/catalog'
import { isLava } from '../../world/lava-level'
import { isWater } from '../../world/water-level'

/** Extra resistance per tool tier a block needs, so rock and ore hold out longer than soil of similar hardness. */
const TIER_TOUGHNESS = .3

/**
 * How much blast the block `id` withstands, derived from its hardness and tool tier. Liquids, the dock, unbreakable
 * blocks and unknown cells return Infinity: no explosion moves them.
 */
export function blastResistance(id: number): number {
  const block = blocks[id]
  if (!block || isWater(id) || isLava(id) || block.dock || !Number.isFinite(block.hardness)) return Infinity
  return block.hardness * (1 + block.tier * TIER_TOUGHNESS)
}
