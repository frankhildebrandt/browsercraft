import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.HarborOatPatch, plant: 'Hafenhaferbüschel', biome: 'hafermark',
  item: Item.HarborOats, name: 'Hafenhafer', shape: 'grain', nutrition: 30, color: '#d3b767',
})
