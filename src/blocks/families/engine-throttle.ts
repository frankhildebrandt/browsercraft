import { Block, Item } from '../../world/block-ids'
import { crankLinks, telegraphLink, valveLink } from '../../world/prefabs/island/parts/titanic/machinery-plan'
import type { BoxParts } from '../block-geometry'
import type { BlockType, BlockUseLink } from '../block-type'
import { enclosingBox } from '../geometry'
import { bridgeOrders, engineTelegraphId } from './engine-telegraph'
import { engineCrankId } from './engine-crank'
import { NamedStateBlock } from './named-state-block'
import { turnedOffset } from './quarter-turn'
import { stopValveId } from './stop-valve'

const OPEN = bridgeOrders.length * 4

/** `order` counts the four bridge orders from zero. */
export function throttleId(order: number, bearing: number, open = false) {
  return Block.Throttle + (open ? OPEN + bearing % 4 : order * 4 + bearing % 4)
}

function lever(open: boolean): BoxParts {
  const throw_ = open ? .22 : .62
  return [
    [[.2, 0, .2], [.8, .14, .8]], [[.4, .14, .4], [.6, .5, .6]],
    [[.26, .46, .26], [.74, .58, .74]], [[throw_, .56, .44], [throw_ + .12, .98, .56]],
  ]
}

/** Start or stop the eight cranks. Starting needs steam at the stop valve and the order answered on the telegraph. */
function steamChest(order: number, bearing: number, open: boolean): BlockUseLink[] {
  const cranks = crankLinks.map((offset): BlockUseLink => ({
    offset: turnedOffset(offset, bearing), from: engineCrankId(bearing, open), to: engineCrankId(bearing, !open),
  }))
  if (open) return cranks
  const valve = stopValveId(0, 0, true), answer = engineTelegraphId(order + 1)
  return [
    { offset: turnedOffset(valveLink, bearing), from: valve, to: valve },
    { offset: turnedOffset(telegraphLink, bearing), from: answer, to: answer },
    ...cranks,
  ]
}

/** The manoeuvring valve on the starting platform sets both reciprocating engines turning. */
export class EngineThrottle extends NamedStateBlock {
  constructor() {
    super(Block.Throttle, 'Manövrierventil · geschlossen', '#8d9a94', {
      category: 'metal', pattern: 'metal', build: false, drop: Item.IronIngot, shape: lever(false),
      useReplacement: throttleId(0, 0, true), useLinks: steamChest(0, 0, false),
      useBlockedNotice: 'Die Maschine bleibt stehen. Sie braucht Dampf vom Hauptabsperrventil und den Befehl der Brücke am Maschinentelegrafen.',
    })
  }

  override get stateCount() { return OPEN + 4 }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const bearing = offset % 4
    if (offset < OPEN) {
      const order = Math.floor(offset / 4)
      return this.secondaryState(offset, { useReplacement: throttleId(order, bearing, true), useLinks: steamChest(order, bearing, false) })
    }
    const parts = lever(true)
    return this.namedState(offset, 'Manövrierventil · geöffnet', {
      useReplacement: throttleId(0, bearing), useLinks: steamChest(0, bearing, true), useBlockedNotice: undefined,
      useTone: 65, toneVoice: 'pipe',
    }, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}
