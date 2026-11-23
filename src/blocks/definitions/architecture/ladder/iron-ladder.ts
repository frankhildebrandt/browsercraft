import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { ladderForm } from './oak-ladder'

export default new ArchitecturalBlock(Block.IronLadder, 'Eisenleiter', '#808792', ladderForm, Block.IronCasement)
