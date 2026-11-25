import { Block } from '../../world/block-ids'
import { BlockType } from '../block-type'
import quartzLantern from './decoration/light/quartz-lantern'

export default new BlockType(Block.MetroCeilingLight, 'U-Bahn-Deckenleuchte', '#cec0a1', 1, {
  render: 'furniture', falls: false, occludes: false, build: false,
  drop: Block.QuartzLantern, light: quartzLantern.light, textures: quartzLantern.textures,
  parts: [[[.17, 0, .17], [.83, .77, .83]], [[.29, .77, .29], [.71, 1, .71]]],
})
