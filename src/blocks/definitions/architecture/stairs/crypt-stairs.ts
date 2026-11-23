import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { stairsForm } from './oak-stairs'

export default new ArchitecturalBlock(Block.CryptStairs, 'Kryptentreppe', '#4d485a', stairsForm, Block.CryptMasonry)
