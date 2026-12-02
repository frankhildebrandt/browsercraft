import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { roofForm } from './oak-roof'

export default new ArchitecturalBlock(Block.LarchShinglePitch, 'Gespaltenes Lärchendach', '#927761',
  roofForm, Block.LarchShingles, { wood: true })
