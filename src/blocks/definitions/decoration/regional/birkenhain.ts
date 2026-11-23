import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.birkenhain, 'Birkenintarsie', '#c3a67b', {
  category: 'wood', pattern: 'parquet', fuel: true, output: 4, ingredients: [[Block.BirchBoards, 3], [Block.BirchLog, 1]],
})
