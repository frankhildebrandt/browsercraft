import { Block } from '../../../../../block-ids'
import { defineLandmark, portico } from '../../../parts/building/landmark'

export default defineLandmark({ id: 'landmark-karawanserei', name: 'Karawanserei am Handelsweg', site: 'field', family: 'field-landmark',
  size: [9, 7], levels: 1, storey: 5, facades: ['Arkaden', 'Gesims'], roofs: ['Dachgarten', 'Flachdach'],
  interior: ['Markthalle', 'Gasthaus'] }, (p, { w, l }) => {
  portico(p, w - 1, l + 3, 4, p.palette.stone)
  for (const x of [-w + 1, w - 1]) {
    p.box(x, 2, l, x, 2, l + 3, Block.BambooSlats)
    p.post(x, 0, l + 2, Block.Sandstone)
    p.cell(x, 1, l + 2, Block.CeramicJug)
  }
})
