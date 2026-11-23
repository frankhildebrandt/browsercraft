import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.HarborOatPatch, plant: 'Hafenhaferbüschel', biome: 'hafermark',
  item: Item.HarborOats, name: 'Hafenhafer', shape: 'grain', color: '#d3b767',
})
