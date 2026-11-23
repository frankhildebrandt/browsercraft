import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { fenceForm } from './oak-fence'

export default new ArchitecturalBlock(Block.IronFence, 'Eisenzaun', '#808792', fenceForm, Block.IronCasement)
