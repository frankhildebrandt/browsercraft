import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.FrostSloeBush, plant: 'Reifschlehenstrauch', biome: 'reifgrat',
  item: Item.FrostSloes, name: 'Reifschlehen', shape: 'brush', nutrition: 7, color: '#709ccc',
})
