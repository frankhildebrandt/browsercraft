import { Block } from '../../../world/block-ids'
import { WoodenBlock } from '../../families/wooden-block'

export default new WoodenBlock(Block.Torch, 'Fackel', '#ffb34f', .22, {
  solid: false, render: 'torch', occludes: false,
})
