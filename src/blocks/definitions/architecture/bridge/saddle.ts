import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import type { Box } from '../../../geometry'

const saddle: readonly Box[] = [
  [[.31, 0, .31], [.69, .22, .69]],
  [[.39, .22, .39], [.61, 1, .61]],
  [[.34, .22, .43], [.66, .42, .57]],
  [[.32, .36, .39], [.68, .61, .61]],
]

export default new ArchitecturalBlock(Block.BridgeSaddle, 'Seilsattel', '#686766',
  { kind: 'bridge', states: 1, output: 2, suffix: 'sattel', boxes: () => saddle }, Block.IronCasement)
