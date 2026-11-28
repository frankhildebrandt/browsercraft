import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({ id: 'urban-erkerhaus', residents: ['villager'], name: 'Backstein-Erkerhaus', site: 'urban', family: 'town-housing',
  size: [4, 5], levels: 2, finish: 'brick', facades: ['Erker', 'Loggia'], roofs: ['Satteldach', 'Walmdach'],
  interior: ['Wohnräume'] }, (p, { l }) => {
  for (const x of [-3, 3]) p.cell(x, 1, l, Block.BlueCeramic)
})
