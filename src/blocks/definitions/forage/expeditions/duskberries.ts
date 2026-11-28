import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.DuskberryBush, plant: 'Dämmerbeerenstrauch', biome: 'daemmerhain',
  item: Item.Duskberries, name: 'Dämmerbeeren', shape: 'brush', nutrition: 8, color: '#a68be9',
})
