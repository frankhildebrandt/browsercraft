import type { Wood } from '../../world/wood-species'
import type { Box } from '../geometry'
import { BlockType } from '../block-type'

const EDGE = .14
const panels: readonly Box[] = [
  [[0, 0, 0], [1, 1, EDGE]], [[1 - EDGE, 0, 0], [1, 1, 1]],
  [[0, 0, 1 - EDGE], [1, 1, 1]], [[0, 0, 0], [EDGE, 1, 1]],
]
const panelBox = (offset: number) => panels[(offset % 4 + (offset & 4 ? 3 : 0)) % 4]
const panelGeometry = (offset: number) => ({ render: 'furniture', box: panelBox(offset) } as const)

export class DoorBlock extends BlockType {
  constructor(id: number, name: string, color: string, readonly timber: Wood, readonly finish?: number) {
    super(id, name, color, .55, { ...panelGeometry(0), occludes: false, preferredTool: 'axe', burnTicks: 22 })
  }

  override get stateCount() { return 16 }
  override stateAt(offset: number): BlockType {
    return offset === 0 ? this : this.secondaryState(offset, {}, panelGeometry(offset))
  }
  get index() { return this.timber.index }
  get log() { return this.timber.log }

  stateId(facing: number, open: boolean, upper: boolean) {
    return this.id + facing + (open ? 4 : 0) + (upper ? 8 : 0)
  }

  panel(offset: number) {
    const facing = offset % 4
    const open = Boolean(offset & 4)
    return { kind: this, facing, open, upper: Boolean(offset & 8), box: panelBox(offset) }
  }
}
