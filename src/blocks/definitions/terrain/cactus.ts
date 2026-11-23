import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Cactus, 'Kaktusblock', '#57935d', .37,
  { dark: [45, 94, 57], light: [104, 157, 91], pattern: 'cactus' }, { rootsOnPlanter: true })
