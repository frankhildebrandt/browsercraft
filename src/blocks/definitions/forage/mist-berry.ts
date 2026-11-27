import { Block, Item } from '../../../world/block-ids'
import { ForageBlock } from '../../families/forage-block'

export default new ForageBlock({
  block: Block.MistBerryBramble, plant: 'Nebelbeerstrauch', biome: 'nebelkrone',
  item: Item.MistBerries, name: 'Nebelbeeren', shape: 'brush', nutrition: 7, color: '#a79fdb',
})
