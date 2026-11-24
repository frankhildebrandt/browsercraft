import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import { DecorativeBlock } from './decorative-block'

const basin: BoxParts = [
  [[.08, 0, .08], [.92, .19, .92]], [[.18, .19, .18], [.82, .43, .82]],
  [[.12, .43, .12], [.88, .62, .88]], [[.34, .62, .34], [.66, .84, .66]],
]

/** Provide a reversible source of local bath mist while preserving the placed item. */
export function bathStone(steaming: boolean) {
  return new DecorativeBlock(steaming ? Block.SteamingBathStone : Block.BathStone,
    steaming ? 'Dampfender Quellstein' : 'Quellstein', steaming ? '#8ccbc6' : '#5d8074', {
      category: 'stone', shape: basin, pattern: steaming ? 'lens' : 'springMosaic',
      build: !steaming, drop: Block.BathStone, useReplacement: steaming ? Block.BathStone : Block.SteamingBathStone,
      light: steaming ? { kind: 'glow', color: 0xa7e4d5, reach: 9, power: 7, height: .69,
        particles: { color: [.79, .92, .97], motion: 'mist' }, distant: { color: [.6, .9, .86], core: [1.6, 2.2, 2.15] } } : undefined,
      ingredients: steaming ? undefined : [[Block.TideLimestone, 3], [Item.Crystal, 1], [Block.CopperPanel, 1]],
    })
}
