import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType } from '../block-type'
import { enclosingBox } from '../geometry'
import { NamedStateBlock } from './named-state-block'
import { turnedParts } from './quarter-turn'

/** States 0–1 rest and 2–3 turn. The low bit is the shaft axis: 0 along the local Z of an unturned prefab. */
export const engineCrankId = (bearing: number, running: boolean) => Block.EngineCrank + bearing % 2 + Number(running) * 2

/** The main bearings stay in the voxel mesh. The renderer adds the web, rod and crosshead as a moving model. */
const bearings: BoxParts = [[[.08, 0, 0], [.92, .26, .2]], [[.08, 0, .8], [.92, .26, 1]], [[.4, .26, 0], [.6, .58, 1]]]

export class EngineCrank extends NamedStateBlock {
  constructor() {
    super(Block.EngineCrank, 'Kurbelwelle · steht', '#7d8782', {
      category: 'metal', pattern: 'metal', build: false, drop: Item.IronIngot, shape: bearings,
    })
  }

  override get stateCount() { return 4 }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const parts = turnedParts(bearings, offset % 2)
    return this.namedState(offset, offset >= 2 ? 'Kurbelwelle · läuft' : this.name, {},
      { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}
