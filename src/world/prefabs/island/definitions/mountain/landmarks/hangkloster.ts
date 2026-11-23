import { Block } from '../../../../../block-ids'
import { defineLandmark, portico } from '../../../parts/building/landmark'

export default defineLandmark({ id: 'landmark-hangkloster', name: 'Hangkloster mit Vorhalle', site: 'mountain', family: 'mountain-landmark',
  size: [8, 7], levels: 1, storey: 5, facades: ['Arkaden'], roofs: ['Satteldach', 'Walmdach'],
  interior: ['Lesesaal'] }, (p, { l }) => {
  portico(p, 6, l + 3, 4, p.palette.stone)
  for (const x of [-5, 5]) {
    p.post(x, 0, l + 2, p.palette.stone)
    p.cell(x, 1, l + 2, Block.QuartzPillar)
    p.cell(x, 2, l + 2, Block.QuartzLantern)
  }
})
