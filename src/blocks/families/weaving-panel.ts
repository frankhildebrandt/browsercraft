import type { BlockType } from '../block-type'
import type { BoxParts } from '../block-geometry'
import { enclosingBox, oriented } from '../geometry'
import { DecorativeBlock, type DecorationOptions } from './decorative-block'

/** Hang a textile or its working warp across either horizontal axis. */
export class WeavingPanel extends DecorativeBlock {
  constructor(id: number, name: string, color: string, private readonly profile: BoxParts,
    options: Omit<DecorationOptions, 'shape'>) {
    super(id, name, color, { ...options, shape: profile })
  }

  override get stateCount() { return 2 }
  override placementState(facing: number) { return this.id + facing % 2 }

  override stateAt(offset: number): BlockType {
    if (offset === 0) return this
    const [first, ...others] = this.profile
    const parts: BoxParts = [oriented(first, offset), ...others.map(part => oriented(part, offset))]
    return this.secondaryState(offset, {}, { render: 'furniture', box: enclosingBox(parts), parts })
  }
}
