import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.WindgrainPatch, plant: 'Windkornbüschel', biome: 'donnerweiden',
  item: Item.Windgrain, name: 'Windkorn', shape: 'grain', nutrition: 28, color: '#e7c581',
})
