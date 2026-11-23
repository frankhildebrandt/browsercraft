import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({ id: 'landmark-forsthaus', name: 'Großes Forsthaus', site: 'forest', family: 'forest-landmark',
  size: [7, 7], levels: 2, finish: 'wood', facades: ['Erker', 'Loggia'], roofs: ['Satteldach', 'Walmdach'],
  interior: ['Gasthaus', 'Wohnräume'] }, (p, { w, l, boards }) => {
  for (const x of [-w + 1, w - 1]) {
    p.post(x, 0, -l - 2, p.palette.stone)
    p.box(x, 1, -l, x, 2, -l - 2, boards)
    p.cell(x, 3, -l - 2, Block.PaperLantern)
  }
})
