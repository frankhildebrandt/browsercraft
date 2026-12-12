import { Item } from '../../../world/block-ids'
import { ForageBlock } from '../../families/forage-block'

export default new ForageBlock({
  block: 129, plant: 'Brombeerstrauch', biome: 'temperate',
  item: Item.Blackberries, name: 'Brombeeren', shape: 'brush', nutrition: 8, color: '#9860bb',
})
