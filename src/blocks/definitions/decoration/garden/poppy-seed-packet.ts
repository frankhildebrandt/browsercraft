import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

class PoppySeedPacket extends DecorativeBlock {
  override placementState() { return Block.AshPoppy }
}

export default new PoppySeedPacket(Block.PoppySeedPacket, 'Maras Mohnsaat', '#be5c41', {
  category: 'garden', pattern: 'canvas', top: 'seedEnvelope', harvestByHand: true,
  shape: [[[.12, 0, .2], [.87, .15, .81]]],
})
