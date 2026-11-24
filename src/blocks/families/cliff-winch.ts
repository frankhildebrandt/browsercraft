import { Block, Item } from '../../world/block-ids'
import type { BlockType, BlockUseLink } from '../block-type'
import { architectureDirections } from '../geometry'
import type { LightEmission } from '../light'
import { DecorativeBlock } from './decorative-block'

export type BridgeSpan = 3 | 4 | 5

export function cliffWinchId(span: BridgeSpan, facing: number, deployed = false) {
  return Block.CliffWinch + (span - 3) * 8 + facing + Number(deployed) * 4
}

function bridgeLinks(span: BridgeSpan, facing: number): BlockUseLink[] {
  const [x, z] = architectureDirections[facing]
  const links: BlockUseLink[] = []
  for (let run = 1; run <= span; run++) {
    for (let lane = -2; lane <= 2; lane++) {
      const dx = x * run - z * lane, dz = z * run + x * lane
      links.push({ offset: [dx, -1, dz], from: Block.Air, to: Block.LarchBoards })
      if (Math.abs(lane) === 2) links.push({ offset: [dx, 0, dz], from: Block.Air, to: Block.RidgeRope })
    }
  }
  return links
}

const engagedLight: LightEmission = { kind: 'glow', color: 0xf2b179, reach: 8, power: 8, height: .7,
  distant: { color: [1, .69, .4], core: [2.8, 1.87, 1.03] } }

/** Fold out a complete bridge in one world edit after every deck and railing cell is checked. */
export class CliffWinch extends DecorativeBlock {
  constructor() {
    super(Block.CliffWinch, 'Klappstegwinde', '#a18665', { category: 'metal', pattern: 'stormRivets',
      shape: [
        [[.08, 0, .08], [.92, .18, .92]], [[.11, .18, .25], [.27, .74, .75]],
        [[.73, .18, .25], [.89, .74, .75]], [[.18, .37, .24], [.81, .66, .76]],
        [[.39, .66, .38], [.61, .92, .62]],
      ],
      useReplacement: cliffWinchId(3, 0, true), useLinks: bridgeLinks(3, 0),
      ingredients: [[Block.LarchBoards, 15], [Block.RidgeRope, 6], [Item.IronIngot, 2]],
    })
  }

  override get stateCount() { return 24 }
  override placementState(facing: number) { return cliffWinchId(3, facing) }

  override stateAt(offset: number): BlockType {
    if (offset === 0) return this
    const facing = offset % 4, deployed = offset % 8 >= 4
    const span = (3 + Math.floor(offset / 8)) as BridgeSpan
    return this.secondaryState(offset, { drop: deployed ? Item.IronIngot : Block.CliffWinch,
      useReplacement: deployed ? undefined : cliffWinchId(span, facing, true),
      useLinks: deployed ? undefined : bridgeLinks(span, facing), light: deployed ? engagedLight : undefined })
  }
}
