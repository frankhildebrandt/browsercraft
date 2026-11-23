import type { Wood } from '../../world/wood-species'
import type { Box } from '../../world/construction'
import { BlockType } from '../block-type'

const EDGE = .14
const panels: readonly Box[] = [
  [[0, 0, 0], [1, 1, EDGE]], [[1 - EDGE, 0, 0], [1, 1, 1]],
  [[0, 0, 1 - EDGE], [1, 1, 1]], [[0, 0, 0], [EDGE, 1, 1]],
]

export class DoorBlock extends BlockType {
  constructor(id: number, name: string, color: string, readonly timber: Wood) {
    super(id, name, color, .55, { render: 'furniture', occludes: false, preferredTool: 'axe', burnTicks: 22 })
  }

  override get stateCount() { return 16 }
  get index() { return this.timber.index }
  get log() { return this.timber.log }

  stateId(facing: number, open: boolean, upper: boolean) {
    return this.id + facing + (open ? 4 : 0) + (upper ? 8 : 0)
  }

  panel(offset: number) {
    const facing = offset % 4
    const open = Boolean(offset & 4)
    return { kind: this, facing, open, upper: Boolean(offset & 8), box: panels[(facing + (open ? 3 : 0)) % 4] }
  }
}
