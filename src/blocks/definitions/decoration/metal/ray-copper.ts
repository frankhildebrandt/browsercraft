import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.RayCopper, 'Getriebenes Flossenkupfer', '#458e82', {
  category: 'metal', pattern: 'rayCopper', build: false, drop: Block.CopperPanel,
})
