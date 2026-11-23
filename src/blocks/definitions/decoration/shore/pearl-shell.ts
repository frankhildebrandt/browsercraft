import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.PearlShell, 'Perlmuschel', '#ddbaab', {
  category: 'shore', pattern: 'shell', solid: false, aquatic: true,
  shape: [
    [[.19, 0, .27], [.81, .14, .75]],
    [[.22, .14, .52], [.78, .29, .77]],
    [[.30, .29, .62], [.70, .41, .79]],
    [[.43, .14, .36], [.57, .25, .49]],
  ],
})
