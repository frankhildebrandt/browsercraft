import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'Im Forsthaus verzeichnete die Försterin auch Bäume, die sie stehen ließ. Nach ihrem Tod sah man auf der Karte, dass ihre ausgelassenen Stämme einen schattigen Weg zur Schule bildeten.',
  ] },
  id: 'landmark-forsthaus', residents: ['forester'], name: 'Großes Forsthaus', site: 'forest', family: 'forest-landmark',
  size: [7, 7], levels: 2, finish: 'wood', facades: ['Erker', 'Loggia'], roofs: ['Satteldach', 'Walmdach'],
  interior: ['Gasthaus', 'Wohnräume'] }, (p, { w, l, boards }) => {
  for (const x of [-w + 1, w - 1]) {
    p.workspot('chop', x, -l - 3, [x, -l - 2])
    p.post(x, 0, -l - 2, p.palette.stone)
    p.box(x, 1, -l, x, 2, -l - 2, boards)
    p.cell(x, 3, -l - 2, Block.PaperLantern)
  }
})
