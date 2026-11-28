import { Block, Item } from '../../../world/block-ids'
import { ForageBlock } from '../../families/forage-block'

export default new ForageBlock({
  block: Block.GreyBarleyPatch, plant: 'Graugerste', biome: 'kronenfall',
  item: Item.GreyBarley, name: 'Graugerstenähren', shape: 'grain', nutrition: 30, color: '#c0a26d',
})
