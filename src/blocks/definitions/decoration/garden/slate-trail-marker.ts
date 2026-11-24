import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SlateTrailMarker, 'Schiefer-Wegmarke', '#7b929b', {
  category: 'garden', pattern: 'fjordKnot', ingredients: [[Block.SlateAshlar, 2], [Block.Chalk, 1]],
  shape: [
    [[.16, 0, .18], [.86, .19, .82]],
    [[.25, .19, .27], [.75, .38, .71]],
    [[.22, .38, .39], [.79, .83, .61]],
  ],
})
