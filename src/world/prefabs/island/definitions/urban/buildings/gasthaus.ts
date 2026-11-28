import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({ id: 'urban-gasthaus', residents: ['innkeeper'], name: 'Gasthaus zur Stadtlaterne', site: 'urban', family: 'town-housing',
  size: [6, 5], levels: 2, finish: 'brick', facades: ['Loggia', 'Gesims'], roofs: ['Satteldach', 'Dachgarten'],
  interior: ['Gasthaus'] }, (p, { l }) => {
  p.box(-2, 3, l, 2, 3, l + 1, Block.WoodPaneling)
  for (const x of [-2, 2]) p.cell(x, 4, l + 1, Block.PaperLantern)
})
