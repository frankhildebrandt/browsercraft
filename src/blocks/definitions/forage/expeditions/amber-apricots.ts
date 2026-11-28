import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.AmberApricotBush, plant: 'Bernsteinaprikosenstrauch', biome: 'kupferarkaden',
  item: Item.AmberApricots, name: 'Bernsteinaprikosen', shape: 'pod', nutrition: 14, color: '#f5a24a',
})
