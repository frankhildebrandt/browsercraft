import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType } from '../block-type'
import { enclosingBox } from '../geometry'
import { NamedStateBlock } from './named-state-block'
import { turnedParts } from './quarter-turn'

/** `axis` 0 closes a passage running along local Z of an unturned prefab. */
export function watertightDoorId(axis: number, upper: boolean, open = false) {
  return Block.WatertightDoor + axis % 2 + Number(upper) * 2 + Number(open) * 4
}

const leaf: BoxParts = [[[0, 0, .38], [1, 1, .62]], [[.1, .2, .32], [.9, .28, .68]], [[.1, .7, .32], [.9, .78, .68]]]
const guides: BoxParts = [[[0, 0, .34], [.1, 1, .66]], [[.9, 0, .34], [1, 1, .66]]]
const raised: BoxParts = [...guides, [[.1, .78, .38], [.9, 1, .62]]]

/** A vertical sliding door of the engine and boiler rooms. Both halves move together. */
export class WatertightDoor extends NamedStateBlock {
  constructor() {
    super(Block.WatertightDoor, 'Wasserdichte Schotttür · geschlossen', '#555d62', {
      category: 'metal', pattern: 'stormRivets', build: false, drop: Item.IronIngot, shape: leaf,
      useReplacement: watertightDoorId(0, false, true),
      useLinks: [{ offset: [0, 1, 0], from: watertightDoorId(0, true), to: watertightDoorId(0, true, true) }],
      useBlockedNotice: 'Die Schotttür klemmt in ihrer Führung.', useTone: 82, toneVoice: 'pipe',
    })
  }

  override get stateCount() { return 8 }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const axis = offset % 2, upper = offset % 4 >= 2, open = offset >= 4
    const parts = turnedParts(open ? upper ? raised : guides : leaf, axis)
    return this.namedState(offset, `Wasserdichte Schotttür · ${open ? 'geöffnet' : 'geschlossen'}`, {
      solid: !open, useReplacement: watertightDoorId(axis, upper, !open),
      useLinks: [{ offset: [0, upper ? -1 : 1, 0], from: watertightDoorId(axis, !upper, open), to: watertightDoorId(axis, !upper, !open) }],
    }, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}
