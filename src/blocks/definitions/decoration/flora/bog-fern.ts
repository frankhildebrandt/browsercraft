import { Block } from '../../../../world/block-ids'
import { FloraBlock } from '../../../families/flora-block'

export default new FloraBlock(Block.BogFern, 'Moorfarn', '#608449', {
  pattern: 'fronds',
  shape: [
    [[.45, 0, .46], [.55, .61, .55]],
    [[.22, .22, .42], [.45, .33, .61]],
    [[.09, .30, .46], [.26, .40, .56]],
    [[.55, .39, .41], [.79, .52, .61]],
    [[.75, .48, .46], [.91, .57, .56]],
  ],
})
