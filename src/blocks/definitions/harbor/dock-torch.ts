import { Block } from '../../../world/block-ids'
import { DockBlock } from '../../families/dock-block'

export default new DockBlock(Block.DockTorch, 'Stegfackel', '#ffb34f', undefined, {
  solid: false, render: 'torch', occludes: false,
})
