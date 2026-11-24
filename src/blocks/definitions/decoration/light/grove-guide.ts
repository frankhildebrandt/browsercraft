import { Block, Item } from '../../../../world/block-ids'
import type { BlockType } from '../../../block-type'
import type { LightEmission } from '../../../light'
import { DecorativeBlock } from '../../../families/decorative-block'
import { architectureDirections } from '../../../geometry'

function trailLight(direction: number): LightEmission {
  const [x, z] = architectureDirections[direction]
  return { kind: 'glow', color: 0x72edb7, reach: 11, power: 11, height: .69,
    particles: { color: [1.21, 3, 2.14], motion: 'trail', heading: Math.atan2(z, x) },
    distant: { color: [.49, 1, .74], core: [1.6, 2.75, 2.15] } }
}

class GroveGuide extends DecorativeBlock {
  constructor() {
    super(Block.GroveGuide, 'Sporenweiser', '#65997c', { category: 'light', pattern: 'rootBraid', top: 'veil',
      shape: [[[.14, 0, .14], [.86, .19, .86]], [[.32, .19, .32], [.68, .52, .68]], [[.12, .5, .12], [.88, .79, .88]]],
      useReplacement: Block.GroveGuide + 4, ingredients: [[Block.RootWicker, 2], [Item.Dewcaps, 2], [Item.Crystal, 1]],
    })
  }

  override get stateCount() { return 8 }
  override placementState(facing: number) { return this.id + facing }

  override stateAt(offset: number): BlockType {
    if (offset === 0) return this
    return this.secondaryState(offset, { useReplacement: this.id + (offset + 4) % 8,
      light: offset >= 4 ? trailLight(offset % 4) : undefined })
  }
}

export default new GroveGuide()
