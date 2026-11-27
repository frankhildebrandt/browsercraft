import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.SlopePlumBush, plant: 'Hangpflaumenstrauch', biome: 'nebelterrassen',
  item: Item.SlopePlums, name: 'Hangpflaumen', shape: 'brush', nutrition: 13, color: '#aa6298',
})
