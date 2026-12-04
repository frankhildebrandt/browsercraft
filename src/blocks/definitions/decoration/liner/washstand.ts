import { Block } from '../../../../world/block-ids'
import { FacingFurniture } from '../../../families/facing-furniture'

export default new FacingFurniture(Block.Washstand, 'Waschtisch mit Marmorplatte', '#8a5a36', {
  category: 'interior', pattern: 'panel', top: 'polished', fuel: true,
  shape: [[[.06, 0, .5], [.94, .74, .98]], [[.02, .74, .44], [.98, .84, 1]], [[.3, .84, .6], [.7, .92, .92]], [[.1, .84, .9], [.9, 1, 1]]],
  ingredients: [[Block.WoodPaneling, 1], [Block.Marble, 1], [Block.CeramicJug, 1]],
})
