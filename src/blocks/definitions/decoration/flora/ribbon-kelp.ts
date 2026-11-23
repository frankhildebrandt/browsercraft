import { Block } from '../../../../world/block-ids'
import { FloraBlock } from '../../../families/flora-block'

export default new FloraBlock(Block.RibbonKelp, 'Bandtang', '#3f8364', {
  pattern: 'fronds', aquatic: true,
  shape: [
    [[.44, 0, .44], [.56, 1, .56]],
    [[.28, .28, .47], [.44, .45, .53]],
    [[.16, .44, .47], [.33, .68, .53]],
    [[.56, .62, .47], [.71, .77, .53]],
    [[.66, .77, .46], [.82, .88, .54]],
  ],
})
