import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { roofForm } from './oak-roof'

export default new ArchitecturalBlock(Block.RawhideRoof, 'Naturfarbene Zelthaut (Dachbahn)', '#c7a574', roofForm, Block.Rawhide, { wood: true })
