import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { roofForm } from './oak-roof'

export default new ArchitecturalBlock(Block.CanvasRoof, 'Helle Zeltplane', '#dac6a1', roofForm, Block.CanvasLinen, { wood: true })
