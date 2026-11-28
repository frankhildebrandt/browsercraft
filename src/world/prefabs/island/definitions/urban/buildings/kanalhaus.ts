import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'Das Gassenhaus war für eine Treppe fast zu schmal. Bei einem Umzug reichten die Nachbarn die Möbel von Fenster zu Fenster. So lernte die neue Familie die ganze Gasse vor dem Einzug kennen.',
  ] },
  id: 'urban-kanalhaus', residents: ['villager'], name: 'Schmales Gassenhaus', site: 'urban', family: 'town-housing',
  size: [3, 5], levels: 3, finish: 'brick', facades: ['Erker', 'Gesims'], roofs: ['Satteldach', 'Flachdach'], interior: ['Wohnräume'] },
(p, { l }) => {
  p.box(-2, 3, l, 2, 3, l, Block.BlueCeramic)
  p.cell(0, 3, l, Block.CopperWindow + p.rotation % 2)
})
