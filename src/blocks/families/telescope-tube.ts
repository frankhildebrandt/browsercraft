import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType } from '../block-type'
import { enclosingBox, oriented } from '../geometry'
import { DecorativeBlock } from './decorative-block'

const tube: BoxParts = [
  [[.2, .28, 0], [.8, .75, 1]], [[.32, .17, 0], [.68, .86, 1]],
  [[.13, .22, .04], [.87, .81, .21]], [[.13, .22, .79], [.87, .81, .96]],
]

/** A banded telescope section mountable along either axis. */
export class TelescopeTube extends DecorativeBlock {
  constructor() {
    super(Block.TelescopeTube, 'Teleskoptubus', '#a57748', { category: 'metal', pattern: 'stormRivets', shape: tube,
      ingredients: [[Item.CopperIngot, 2], [Item.TinIngot, 1], [Item.Glass, 1]] })
  }

  override get stateCount() { return 2 }
  override placementState(facing: number) { return this.id + facing % 2 }

  override stateAt(offset: number): BlockType {
    if (offset === 0) return this
    const [tubeCore, ...bands] = tube
    const parts: BoxParts = [oriented(tubeCore, offset), ...bands.map(box => oriented(box, offset))]
    return this.secondaryState(offset, {}, { render: 'furniture', box: enclosingBox(parts), parts })
  }
}
