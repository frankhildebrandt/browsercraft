import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({ id: 'urban-kanalhaus', residents: ['villager'], name: 'Schmales Gassenhaus', site: 'urban', family: 'town-housing',
  size: [3, 5], levels: 3, finish: 'brick', facades: ['Erker', 'Gesims'], roofs: ['Satteldach', 'Flachdach'], interior: ['Wohnräume'] },
(p, { l }) => {
  p.box(-2, 3, l, 2, 3, l, Block.BlueCeramic)
  p.cell(0, 3, l, Block.CopperWindow + p.rotation % 2)
})
