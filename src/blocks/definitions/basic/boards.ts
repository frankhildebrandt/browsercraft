import { Block } from '../../../world/block-ids'
import { WoodenBlock } from '../../families/wooden-block'

export default new WoodenBlock(Block.Boards, 'Eichenbretter', '#cb9354', .45, {
  preferredTool: 'axe', burnTicks: 20, textures: 'Boards',
})
