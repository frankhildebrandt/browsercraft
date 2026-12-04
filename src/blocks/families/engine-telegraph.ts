import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType } from '../block-type'
import { enclosingBox } from '../geometry'
import { NamedStateBlock } from './named-state-block'

/** Orders in dial sequence. The bridge only ever rings one of the four speeds ahead or astern. */
export const telegraphOrders = ['Stopp', 'Langsame Fahrt voraus', 'Halbe Fahrt voraus', 'Volle Fahrt voraus', 'Langsame Fahrt zurück'] as const
export const bridgeOrders = telegraphOrders.slice(1)
const ENGINE_STATES = telegraphOrders.length

export const engineTelegraphId = (order: number) => Block.EngineTelegraph + order
/** `order` counts the four bridge orders from zero. */
export const bridgeTelegraphId = (order: number) => Block.EngineTelegraph + ENGINE_STATES + order

/** Swing the handle across the dial in equal steps from full astern to full ahead. */
function pedestal(order: number): BoxParts {
  const swing = [.5, .38, .28, .2, .64][order]
  return [
    [[.32, 0, .32], [.68, .1, .68]], [[.42, .1, .42], [.58, .56, .58]],
    [[.2, .54, .36], [.8, .98, .64]], [[swing - .05, .7, .3], [swing + .05, 1, .7]],
  ]
}

/** One pedestal serves both ends of the chain: the engine room answers the order shown on the bridge. */
export class EngineTelegraph extends NamedStateBlock {
  constructor() {
    super(Block.EngineTelegraph, `Maschinentelegraf · ${telegraphOrders[0]}`, '#c89b3f', {
      category: 'metal', pattern: 'polished', build: false, drop: Item.CopperIngot, shape: pedestal(0),
      useReplacement: engineTelegraphId(1), useTone: 1568, toneVoice: 'bowl',
    })
  }

  override get stateCount() { return ENGINE_STATES + bridgeOrders.length }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const bridge = offset >= ENGINE_STATES
    const order = bridge ? offset - ENGINE_STATES + 1 : offset
    const parts = pedestal(order)
    const name = bridge ? `Brückentelegraf · Befehl: ${telegraphOrders[order]}` : `Maschinentelegraf · ${telegraphOrders[order]}`
    return this.namedState(offset, name, {
      useReplacement: bridge ? undefined : engineTelegraphId((order + 1) % ENGINE_STATES), useTone: bridge ? undefined : 1568,
    }, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}
