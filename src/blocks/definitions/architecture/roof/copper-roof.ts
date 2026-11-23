import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { roofForm } from './oak-roof'

export default new ArchitecturalBlock(Block.CopperRoof, 'Kupferdach', '#64a394', roofForm, Block.OxidizedCopper)
