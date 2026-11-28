import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'Im Erker stellte der Schneider abends eine Kerze zu seinen letzten Nähten. Der Kutscher gegenüber sah daran, wann seine Tochter noch auf der Straße spielen durfte.',
    'Als der Winter die Türen zuschneite, reichte man das Brot von Fenster zu Fenster. Die Endstücke kamen immer warm zurück.',
  ] },
  id: 'urban-erkerhaus', residents: ['villager'], name: 'Backstein-Erkerhaus', site: 'urban', family: 'town-housing',
  size: [4, 5], levels: 2, finish: 'brick', facades: ['Erker', 'Loggia'], roofs: ['Satteldach', 'Walmdach'],
  interior: ['Wohnräume'] }, (p, { l }) => {
  for (const x of [-3, 3]) p.cell(x, 1, l, Block.BlueCeramic)
})
