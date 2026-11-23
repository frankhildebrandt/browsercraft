import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({ id: 'landmark-mosaikvilla', name: 'Villa mit Mosaikhof', site: 'field', family: 'field-landmark',
  size: [8, 6], levels: 2, facades: ['Loggia', 'Arkaden'], roofs: ['Walmdach', 'Satteldach'],
  interior: ['Wohnräume', 'Gasthaus'] }, (p, { l }) => {
  for (let x = -3; x <= 3; x++) for (let z = l + 1; z <= l + 4; z++) {
    p.post(x, -1, z, p.palette.stone)
    p.cell(x, 0, z, (x + z) % 2 === 0 ? Block.DelftTile : Block.IvoryTile)
  }
  for (const x of [-3, 3]) {
    p.cell(x, 1, l + 3, Block.StonePlanter)
    p.cell(x, 2, l + 3, p.palette.growth)
  }
})
