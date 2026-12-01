import { Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType } from '../block-type'
import { enclosingBox } from '../geometry'
import { DecorativeBlock } from './decorative-block'

function plunger(height: number): BoxParts {
  return [
    [[.12, 0, .12], [.88, .11, .88]],
    [[.37, .1, .37], [.63, height, .63]],
    [[.19, height, .19], [.81, height + .14, .81]],
  ]
}

/** The plunger admits a fresh puff of air on each stroke, including the return stroke. */
export class OrganKey extends DecorativeBlock {
  constructor(id: number, name: string, frequency: number) {
    super(id, name, '#e1c995', { category: 'interior', pattern: 'polished', shape: plunger(.32),
      build: false, drop: Item.StormRivet, useReplacement: id + 1, useTone: frequency, toneVoice: 'pipe' })
  }

  override get stateCount() { return 2 }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const parts = plunger(.14)
    return this.secondaryState(offset, { useReplacement: this.id }, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}
