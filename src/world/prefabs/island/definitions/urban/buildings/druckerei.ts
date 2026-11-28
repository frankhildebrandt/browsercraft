import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'In der Druckerei ging mitten im Unwetter das große W aus. Die Setzerin drehte ein M um und druckte die Warnung trotzdem. Auf dem erhaltenen Blatt steht das W noch ein wenig schief.',
    'Die Lehrlinge legten ihren ersten Wochenlohn zusammen und kauften eine Uhr. Von da an konnte der Meister den Feierabend kaum mehr überhören.',
    'Hier gab es beim großen Stromausfall Suppe für die ganze Straße. Die Schüsseln wandern bis heute von Haus zu Haus zurück.',
  ] },
  id: 'urban-druckerei', name: 'Alte Druckerei', site: 'urban', family: 'town-industry',
  size: [6, 7], levels: 2, finish: 'brick', facades: ['Werkstatttore', 'Glasfront'], roofs: ['Sägezahn', 'Flachdach'],
  interior: ['Werkstatt'] }, (p, { w, l, storey, floors }) => {
  p.box(-w, 0, l - 2, -w, storey * floors + 7, l - 2, Block.TuffBricks)
  p.cell(-w, storey * floors + 8, l - 2, Block.CopperGrille)
})
