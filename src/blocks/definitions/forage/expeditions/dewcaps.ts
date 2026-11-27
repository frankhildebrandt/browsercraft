import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.DewcapPatch, plant: 'Taukappenpolster', biome: 'sporendelta',
  item: Item.Dewcaps, name: 'Taukappen', shape: 'mushroom', nutrition: 14, color: '#eb9bd4',
})
