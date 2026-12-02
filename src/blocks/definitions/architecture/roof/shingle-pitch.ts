import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { roofForm } from './oak-roof'

export default new ArchitecturalBlock(Block.ShinglePitch, 'Silbernes Schindeldach', '#928b7f',
  roofForm, Block.WeatheredShingles, { wood: true })
