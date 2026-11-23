import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.SaltbeanBramble, plant: 'Salzbohnenranke', biome: 'sturmwerften',
  item: Item.Saltbeans, name: 'Salzbohnen', shape: 'pod', color: '#bac48b',
})
