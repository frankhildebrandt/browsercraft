import { Block } from '../../../world/block-ids'
import { DockBlock } from '../../families/dock-block'
import { torchLight, torchShape } from '../basic/torch'

export default new DockBlock(Block.DockTorch, 'Stegfackel', '#ffb34f', undefined, {
  solid: false, render: 'torch', occludes: false, mountedModel: torchShape, light: torchLight,
})
