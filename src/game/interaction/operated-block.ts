import { blocks, isChest } from '../../blocks/catalog'
import { toggledGate } from '../../world/architecture-blocks'
import { doorStates } from '../../world/construction'
import { stationFor } from '../crafting'

/** Whether the use action operates `block` (station, chest, door, gate, instrument, seat, bed or switchable furniture). */
export function operatesBlock(block: number) {
  const type = blocks[block]
  return Boolean(stationFor(block) || isChest(block) || doorStates[block] || type?.inspection || type?.rest ||
    type?.useReplacement !== undefined || toggledGate(block) !== undefined)
}
