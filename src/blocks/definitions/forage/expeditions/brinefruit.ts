import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.BrinefruitBush, plant: 'Salzfruchtstrauch', biome: 'flutgarten',
  item: Item.Brinefruit, name: 'Salzfrüchte', shape: 'brush', nutrition: 12, color: '#79bdb1',
})
