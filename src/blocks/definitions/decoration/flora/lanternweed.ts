import { bloomLight } from './starwort'
import { Block } from '../../../../world/block-ids'
import { FloraBlock } from '../../../families/flora-block'

export default new FloraBlock(Block.Lanternweed, 'Laternentang', '#2fc8af', {
  pattern: 'lanternweed', aquatic: true, light: bloomLight,
  shape: [
    [[.45, 0, .44], [.55, .80, .56]],
    [[.29, .66, .34], [.44, .79, .55]],
    [[.22, .79, .28], [.44, 1, .54]],
    [[.56, .49, .46], [.73, .59, .55]],
    [[.60, .59, .38], [.81, .78, .60]],
    [[.38, .80, .39], [.62, .98, .61]],
  ],
})
