import { Block, Item } from '../../world/block-ids'
import type { Vec3 } from '../../world/grid'
import type { BlockType, BlockUseLink } from '../block-type'
import { architectureDirections } from '../geometry'
import { DecorativeBlock } from './decorative-block'
import { resonanceBowlId, resonancePitches, type ResonancePitch } from './resonance-bowl'

export function resonanceSealId(silent: ResonancePitch, facing: number, open = false) {
  return Block.ResonanceSeal + silent * 8 + Number(open) * 4 + facing
}

function chord(silent: ResonancePitch, facing: number): BlockUseLink[] {
  const [dx, dz] = architectureDirections[facing]
  const at = (x: number, y: number, z: number): Vec3 => [dz * x + dx * z, y, -dx * x + dz * z]
  const links: BlockUseLink[] = resonancePitches.map(pitch => {
    const state = resonanceBowlId(pitch, pitch !== silent)
    return { offset: at((pitch - 1) * 3, 0, 3), from: state, to: state }
  })
  for (let x = -1; x <= 1; x++) for (let y = 0; y <= 1; y++) {
    links.push({ offset: at(x, y, -2), from: Block.WindAshlar, to: Block.Air })
  }
  return links
}

/** Keep the tuned bowls intact and release the passage only when their chord matches the floor clue. */
export class ResonanceSeal extends DecorativeBlock {
  constructor() {
    super(Block.ResonanceSeal, 'Klangweiser', '#507f83', { category: 'stone', pattern: 'springMosaic', build: false, drop: Item.Crystal,
      shape: [[[.11, 0, .11], [.89, .2, .89]], [[.25, .19, .25], [.75, .65, .75]], [[.08, .61, .08], [.92, .95, .92]]],
      useReplacement: resonanceSealId(0, 0, true), useLinks: chord(0, 0),
      useBlockedNotice: 'Das Klangtor bleibt still. Vergleiche die Schalen mit dem Bodenbild.',
    })
  }

  override get stateCount() { return 24 }

  override stateAt(offset: number): BlockType {
    if (offset === 0) return this
    const silent = Math.floor(offset / 8) as ResonancePitch
    const facing = offset % 4, open = offset % 8 >= 4
    return this.secondaryState(offset, { useReplacement: open ? undefined : resonanceSealId(silent, facing, true),
      useLinks: open ? undefined : chord(silent, facing), useTone: open ? { frequency: 523.25, voice: 'bowl' } : undefined,
      light: open ? { kind: 'glow', color: 0xa4e6d3, reach: 9, power: 8, height: .83,
        distant: { color: [.54, 1, .86], core: [1.1, 2.4, 1.92] } } : undefined })
  }
}
