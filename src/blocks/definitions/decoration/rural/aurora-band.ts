import { Block, Item } from '../../../../world/block-ids'
import { blockAudioProfiles } from '../../../block-audio'
import { WeavingPanel } from '../../../families/weaving-panel'

export default new WeavingPanel(Block.AuroraBand, 'Polarlicht-Leitband', '#29445e', [[[0, 0, .43], [1, 1, .57]]], {
  category: 'interior', pattern: 'auroraWeave', audio: blockAudioProfiles.cloth, harvestByHand: true,
  recipeStation: 'loom', ingredients: [[Block.CanvasLinen, 2], [Item.Crystal, 1]], output: 2,
  light: { kind: 'glow', color: 0x77ead6, reach: 5, power: 2.5, height: .5,
    distant: { color: [.32, .78, .68], core: [.64, 1.14, 1.02] } },
})
