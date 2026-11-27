import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.CliffCaperPatch, plant: 'Klippenkapernpolster', biome: 'windnadeln',
  item: Item.CliffCapers, name: 'Klippenkapern', shape: 'rosette', nutrition: 6, color: '#c59a55',
})
