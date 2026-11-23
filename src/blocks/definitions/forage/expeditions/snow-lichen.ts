import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.SnowLichen, plant: 'Schneeflechtenpolster', biome: 'nordwerk',
  item: Item.SnowLichen, name: 'Schneeflechte', shape: 'rosette', color: '#a5c9c6',
})
