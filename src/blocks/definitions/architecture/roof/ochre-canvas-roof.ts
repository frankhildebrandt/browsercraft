import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { roofForm } from './oak-roof'

export default new ArchitecturalBlock(Block.OchreCanvasRoof, 'Ockerfarbene Zeltplane', '#b48253', roofForm, Block.CanvasOchre, { wood: true })
