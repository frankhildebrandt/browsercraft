import { Block, Item } from '../../../../world/block-ids'
import { ForageBlock } from '../../../families/forage-block'

export default new ForageBlock({
  block: Block.GlowfigBough, plant: 'Leuchtfeigenstrauch', biome: 'wurzelwildnis',
  item: Item.Glowfigs, name: 'Leuchtfeigen', shape: 'pod', color: '#ec9a76',
})
