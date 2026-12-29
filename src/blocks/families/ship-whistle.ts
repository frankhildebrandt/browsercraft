import { Block, Item } from '../../world/block-ids'
import { whistleLink } from '../../world/prefabs/island/parts/titanic/machinery-plan'
import type { BoxParts } from '../block-geometry'
import type { BlockType, BlockUseLink } from '../block-type'
import { enclosingBox } from '../geometry'
import type { LightEmission } from '../light'
import { NamedStateBlock } from './named-state-block'
import { turnedOffset } from './quarter-turn'

/** Pitch of a blast in hertz. */
export const WHISTLE_BLAST = 110
const plume: LightEmission = {
  kind: 'glow', color: 0xf4f6ff, reach: 6, power: 4, height: 1.1,
  particles: { color: [1.9, 1.9, 2], motion: 'mist' }, distant: { color: [.95, .95, 1], core: [1.8, 1.8, 1.9] },
}

export const whistlePullId = (bearing: number, pulled = false) => Block.WhistlePull + bearing % 4 + Number(pulled) * 4

function cord(pulled: boolean): BoxParts {
  const grip = pulled ? .2 : .42
  return [[[.46, grip + .1, .46], [.54, 1, .54]], [[.36, grip, .36], [.64, grip + .12, .64]]]
}

function blast(bearing: number, pulled: boolean): BlockUseLink[] {
  return [{ offset: turnedOffset(whistleLink, bearing), from: Block.SteamWhistle + Number(pulled), to: Block.SteamWhistle + Number(!pulled) }]
}

/** The cord in the wheelhouse opens the triple-chime whistle on the first funnel and lets it fall silent again. */
export class WhistlePull extends NamedStateBlock {
  constructor() {
    super(Block.WhistlePull, 'Zug der Dampfpfeife', '#b9893f', {
      category: 'metal', pattern: 'rope', build: false, drop: Block.RopeCoil, shape: cord(false), solid: false,
      useReplacement: whistlePullId(0, true), useLinks: blast(0, false), useBlockedNotice: 'Die Dampfpfeife am Schornstein fehlt.',
    })
  }

  override get stateCount() { return 8 }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const bearing = offset % 4, pulled = offset >= 4
    const parts = cord(pulled)
    return this.namedState(offset, pulled ? 'Zug der Dampfpfeife · gezogen' : this.name, {
      useReplacement: whistlePullId(bearing, !pulled), useLinks: blast(bearing, pulled), useTone: pulled ? WHISTLE_BLAST : undefined, toneVoice: 'pipe',
    }, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}

const chimes: BoxParts = [
  [[.4, 0, .4], [.6, .3, .6]], [[.1, .3, .38], [.9, .42, .62]],
  [[.12, .42, .4], [.32, .9, .6]], [[.4, .42, .4], [.6, 1, .6]], [[.68, .42, .4], [.88, .8, .6]],
]

/** Three brass bells on one manifold. The sounding state trails steam. */
export class SteamWhistle extends NamedStateBlock {
  constructor() {
    super(Block.SteamWhistle, 'Dreiklang-Dampfpfeife', '#c79a45', {
      category: 'metal', pattern: 'polished', build: false, drop: Item.CopperIngot, shape: chimes,
    })
  }

  override get stateCount() { return 2 }

  override stateAt(offset: number): BlockType {
    return offset ? this.namedState(offset, 'Dreiklang-Dampfpfeife · unter Dampf', { light: plume }) : this
  }
}
