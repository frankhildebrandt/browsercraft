import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { roofForm } from './oak-roof'

export default new ArchitecturalBlock(Block.RussetHideRoof, 'Rötelrote Zelthaut (Dachbahn)', '#bd6146', roofForm, Block.RussetHide, { wood: true })
