import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.DepotCart, 'Erzlore der Kehrbogenbahn', '#ac542f', {
  category: 'metal', pattern: 'stormRivets', top: 'metal', build: false,
  shape: [
    [[.06, .04, .11], [.22, .31, .37]], [[.78, .04, .11], [.94, .31, .37]],
    [[.06, .04, .64], [.22, .31, .9]], [[.78, .04, .64], [.94, .31, .9]],
    [[.15, .26, .08], [.85, .42, .92]], [[.09, .40, .05], [.91, .55, .95]],
    [[.03, .54, .02], [.14, .88, .98]], [[.86, .54, .02], [.97, .88, .98]],
    [[.14, .54, .02], [.86, .88, .13]], [[.14, .54, .87], [.86, .88, .98]],
    [[.18, .54, .21], [.57, .81, .59]], [[.39, .54, .50], [.80, .74, .82]],
  ],
})
