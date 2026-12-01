import { Block } from '../../../../world/block-ids'
import type { Box } from '../../../geometry'
import { WeavingPanel } from '../../../families/weaving-panel'

const heddle: Box = [[0, .66, .39], [1, .75, .61]]
const threads: Box[] = []
for (const [x, bottom] of [[.125, .04], [.375, .13], [.625, .04], [.875, .13]]) {
  threads.push([[x - .018, bottom + .12, .48], [x + .018, 1, .52]],
    [[x - .071, bottom, .43], [x + .071, bottom + .18, .57]])
}

export default new WeavingPanel(Block.WeightedWarp, 'Gewichtswebstuhl', '#ceaa7d', [heddle, ...threads], {
  category: 'rural', pattern: 'rope', station: 'loom', harvestByHand: true,
})
