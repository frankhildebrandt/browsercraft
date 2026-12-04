import type { BlockGeometry } from '../block-geometry'
import { BlockType, type BlockProperties } from '../block-type'
import { DecorativeBlock } from './decorative-block'

/** A decoration whose positions read differently in the target display, such as an order on a telegraph. */
export abstract class NamedStateBlock extends DecorativeBlock {
  /** Build a secondary state that shares the item and texture but shows its own name. */
  protected namedState(offset: number, name: string, overrides: BlockProperties = {}, geometry?: BlockGeometry): BlockType {
    return new BlockType(this.id + offset, name, this.color, this.hardness,
      this.optionsWith({ drop: this.drop, build: false, creative: false, ...overrides }, geometry))
  }
}
