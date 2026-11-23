import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { roofForm } from './oak-roof'

export default new ArchitecturalBlock(Block.CedarRoof, 'Zedernschindeldach', '#a16a4c', roofForm, Block.CedarBoards, {
  wood: true,
})
