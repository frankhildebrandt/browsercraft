import { Block, Item } from '../../../world/block-ids'
import { ForageBlock } from '../../families/forage-block'

export default new ForageBlock({
  block: Block.ThornPearBush, plant: 'Dornbirnenstrauch', biome: 'grauweite',
  item: Item.ThornPear, name: 'Dornbirne', shape: 'pod', nutrition: 14, color: '#c59762',
})
