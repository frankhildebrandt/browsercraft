import { Block } from '../../../../block-ids'
import { defineLandmark } from '../../parts/building/landmark'

export default defineLandmark({ id: 'expedition-terrace-villa', name: 'Terrassenherberge', site: 'field', family: 'expedition-villa',
  size: [6, 5], levels: 2, facades: ['Loggia', 'Arkaden'], roofs: ['Dachgarten'], interior: ['Pflanzenhaus', 'Gasthaus'] }, p => {
  for (const side of [-1, 1]) {
    const x = side * (p.width - 2)
    p.post(x, 0, p.length + 2, Block.TideLimestone)
    p.cell(x, 1, p.length + 2, Block.ClayPlanter)
    p.cell(x, 2, p.length + 2, p.roll(122, x) > .45 ? Block.GlowMoss : Block.Moonbell)
  }
})
