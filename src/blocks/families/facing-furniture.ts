import type { BoxParts } from '../block-geometry'
import type { BlockType } from '../block-type'
import { enclosingBox } from '../geometry'
import { DecorativeBlock, type DecorationOptions } from './decorative-block'
import { turnedParts } from './quarter-turn'

/** Furniture with one authored shape that turns with the builder in four bearings. */
export class FacingFurniture extends DecorativeBlock {
  readonly #shape: BoxParts

  constructor(id: number, name: string, color: string, options: DecorationOptions & { shape: BoxParts }) {
    super(id, name, color, options)
    this.#shape = options.shape
  }

  override get stateCount() { return 4 }
  override placementState(facing: number) { return this.id + facing % 4 }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const parts = turnedParts(this.#shape, offset)
    return this.secondaryState(offset, {}, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}
