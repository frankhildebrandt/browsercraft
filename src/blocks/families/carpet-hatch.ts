import { Block } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType } from '../block-type'
import { enclosingBox, type Box } from '../geometry'
import { NamedStateBlock } from './named-state-block'
import { turnedBox, turnedParts } from './quarter-turn'

/** `wall` is the side the ladder below leans on. The open leaf stands on the opposite side. */
export const carpetHatchId = (wall: number, open = false) => Block.CarpetHatch + wall % 4 + Number(open) * 4

const lid: BoxParts = [[[0, .78, 0], [1, 1, 1]]]
const raised: BoxParts = [[[0, .1, 0], [1, 1, .14]], [[.16, 0, .9], [.24, 1, .98]], [[.76, 0, .9], [.84, 1, .98]],
  [[.24, .2, .91], [.76, .28, .97]], [[.24, .53, .91], [.76, .61, .97]], [[.24, .86, .91], [.76, .94, .97]]]
const grip: Box = [[.1, 0, .86], [.9, 1, 1]]

/** A rug nailed onto a trapdoor. Closed, it lies flush with the floor. Open, a few rungs lead on to the room above. */
export class CarpetHatch extends NamedStateBlock {
  constructor() {
    super(Block.CarpetHatch, 'Teppichluke', '#943f49', {
      category: 'interior', pattern: 'boards', top: 'rug', shape: lid, falls: false, fuel: true,
      ingredients: [[Block.RedCarpet, 1], [Block.Boards, 2]],
      useReplacement: carpetHatchId(0, true), useTone: 98, useBlockedNotice: 'Du stehst auf der Luke.',
    })
  }

  override get stateCount() { return 8 }
  override placementState(facing: number) { return carpetHatchId(facing) }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const wall = offset % 4, open = offset >= 4
    const parts = open ? turnedParts(raised, wall) : lid
    return this.namedState(offset, open ? 'Teppichluke · geöffnet' : 'Teppichluke', {
      solid: !open, useReplacement: carpetHatchId(wall, !open),
      rungs: open ? { side: wall, box: turnedBox(grip, wall) } : undefined,
    }, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}
