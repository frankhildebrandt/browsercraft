import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { roofForm } from './oak-roof'

export default new ArchitecturalBlock(Block.ClayRoof, 'Tonziegeldach', '#ba654d', roofForm, Block.ClayRoofTile)
