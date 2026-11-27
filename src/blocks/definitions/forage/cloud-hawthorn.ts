import { Block, Item } from '../../../world/block-ids'
import { ForageBlock } from '../../families/forage-block'

export default new ForageBlock({
  block: Block.CloudHawthorn, plant: 'Winddornstrauch', biome: 'windklamm',
  item: Item.CloudHaws, name: 'Winddornbeeren', shape: 'brush', nutrition: 7, color: '#d98c39',
})
