import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { fenceForm } from './oak-fence'

export default new ArchitecturalBlock(Block.StoneFence, 'Steinzaun', '#8a989d', fenceForm, Block.CutStone)
