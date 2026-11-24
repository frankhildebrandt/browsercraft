import { Block } from '../../world/block-ids'
import { BlockType } from '../block-type'
import type { BlockOptions } from '../block-type'

export class DockBlock extends BlockType {
  constructor(id: number, name: string, color: string, readonly finish?: number, options: BlockOptions = {}) {
    super(id, name, color, Infinity, { audio: finish, ...options, build: false, dock: true, drop: Block.Air })
  }
}
