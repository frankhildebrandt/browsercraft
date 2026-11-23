import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({ id: 'landmark-saegehaus', name: 'Sägehaus mit Holzlager', site: 'forest', family: 'forest-landmark',
  size: [7, 8], levels: 1, storey: 5, finish: 'wood', facades: ['Werkstatttore'], roofs: ['Sägezahn', 'Satteldach'],
  interior: ['Werkstatt'] }, (p, { w, l }) => {
  const stacked = p.appearance('Holzlager', ['niedrig', 'hoch']) === 'hoch' ? 3 : 2
  for (const sign of [-1, 1]) {
    const x = sign * (w - 1)
    p.post(x, 0, l + 3, p.palette.stone)
    p.box(x, 1, l + 1, x, stacked, l + 3, Block.FreightCrate)
  }
})
