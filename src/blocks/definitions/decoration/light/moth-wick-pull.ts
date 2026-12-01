import { Block, Item } from '../../../../world/block-ids'
import type { BlockType, BlockUseLink } from '../../../block-type'
import { DecorativeBlock } from '../../../families/decorative-block'

/** One cord uncovers both lamps and lifts the wooden shutter beneath the handle. */
function linkedShutter(axis: number, open: boolean): BlockUseLink[] {
  const links: BlockUseLink[] = [
    { offset: [0, -1, 0], from: Block.BrambleRelief, to: Block.Air },
    ...[-2, 2].map((side): BlockUseLink => ({
      offset: axis ? [0, 2, side] : [side, 2, 0], from: Block.PolishedObsidian, to: Block.Witchglass,
    })),
  ]
  return open ? links.map(({ offset, from, to }) => ({ offset, from: to, to: from })) : links
}

class WickPull extends DecorativeBlock {
  constructor() {
    super(Block.MothWickPull, 'Dochtzug', '#c59052', {
      category: 'metal', pattern: 'metal', build: false, drop: Item.CopperIngot,
      shape: [[[.32, .78, .32], [.68, 1, .68]], [[.45, .36, .45], [.55, .8, .55]],
        [[.2, .22, .2], [.8, .39, .8]], [[.33, .09, .33], [.67, .22, .67]]],
      useReplacement: Block.MothWickPull + 2, useLinks: linkedShutter(0, false),
      useBlockedNotice: 'Die Klappe oder einer der beiden Augenflecken klemmt.',
    })
  }

  override get stateCount() { return 4 }

  override stateAt(offset: number): BlockType {
    if (offset === 0) return this
    const open = offset >= 2
    return this.secondaryState(offset, {
      useReplacement: this.id + (offset + 2) % 4, useLinks: linkedShutter(offset % 2, open),
      useTone: open ? 659 : undefined,
    })
  }
}

export default new WickPull()
