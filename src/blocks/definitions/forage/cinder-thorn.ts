import { Block, Item } from '../../../world/block-ids'
import { ForageBlock } from '../../families/forage-block'

export default new ForageBlock({
  block: Block.CinderThorn, plant: 'Glutdorn', biome: 'rotbruch',
  item: Item.CinderPods, name: 'Glutdornschoten', shape: 'pod', color: '#df8648',
})
