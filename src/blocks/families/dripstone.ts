import { Block } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType } from '../block-type'
import { enclosingBox, type Box } from '../geometry'
import { DecorativeBlock } from './decorative-block'

export const Drip = { Tip: 0, Foot: 1, HangingTip: 2, Root: 3, Shaft: 4 } as const

const taper = (widths: readonly number[]): BoxParts => widths.map((width, i): Box =>
  [[.5 - width, i / widths.length, .5 - width], [.5 + width, (i + 1) / widths.length, .5 + width]]) as [Box, ...Box[]]
const turned = (parts: BoxParts): BoxParts => parts.map(([[x0, y0, z0], [x1, y1, z1]]): Box =>
  [[x0, 1 - y1, z0], [x1, 1 - y0, z1]]) as [Box, ...Box[]]

const tip = taper([.24, .17, .1, .05]), foot = taper([.44, .35, .28])
const shapes: readonly BoxParts[] = [tip, foot, turned(tip), turned(foot), taper([.3, .26, .3])]

/** One stone grows from the floor, from the ceiling or into a pillar, depending on its state. */
export class Dripstone extends DecorativeBlock {
  constructor() {
    super(Block.Dripstone, 'Tropfstein', '#a8947a', {
      category: 'stone', pattern: 'dripstone', shape: tip, falls: false, output: 2, ingredients: [[Block.Travertine, 2]],
    })
  }

  override get stateCount() { return shapes.length }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const parts = shapes[offset]
    return this.secondaryState(offset, {}, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}
