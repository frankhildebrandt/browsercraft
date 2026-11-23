import { Block } from '../../world/block-ids'
import { woodVariant } from '../../world/wood-species'
import type { Wood } from '../../world/wood-species'
import { BlockType } from '../block-type'

export class WoodenBlock extends BlockType {
  forWood(wood: Wood): WoodenBlock {
    const id = woodVariant(this.id, wood)
    const name = this.id === Block.Boards ? wood.prefix + 'bretter' : `${this.name} (${wood.name})`
    return new WoodenBlock(id, name, wood.color, this.hardness, this.optionsWith({ drop: id }))
  }
}
