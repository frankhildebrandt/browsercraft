import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.SunpodPatch, plant: 'Sonnenkapselpolster', biome: 'sonnengeoden',
  item: Item.Sunpods, name: 'Sonnenkapseln', shape: 'rosette', nutrition: 14, color: '#f7b95f',
})
