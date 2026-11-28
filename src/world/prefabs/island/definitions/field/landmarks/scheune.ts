import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'Im harten Winter überließ der Bauer den Heuboden den Reisenden. Im Frühjahr fand er unter dem Stroh fünf Tassen, jede in einer anderen Töpfersprache signiert.',
  ] },
  id: 'landmark-scheune', name: 'Scheune mit Heuboden', site: 'field', family: 'farm-landmark',
  size: [7, 8], levels: 2, storey: 5, finish: 'wood', facades: ['Werkstatttore', 'Arkaden'],
  fixedLevels: true, roofs: ['Satteldach', 'Walmdach'], interior: ['Lager'] }, (p, { w, l, storey, floors }) => {
  const stalls = p.appearance('Scheunennutzung', ['Heulager', 'Ställe']) === 'Ställe'
  p.box(-2, 1, l, 2, 4, l, Block.Air)
  p.box(-3, storey, l, 3, storey, l, p.palette.beam)
  for (const x of [-3, 3]) p.box(x, 1, l, x, 4, l, p.palette.beam)
  for (let z = -l + 2; z <= l - 2; z += 3) {
    p.box(2, storey + 1, z, 3, storey + 2, z, Block.HayBale)
    if (stalls) p.box(-w + 2, 1, z, -2, 1, z, Block.OakFence)
    else p.box(-w + 2, 1, z, -w + 1, 1, z, Block.HayBale)
  }
  for (const x of [-w + 1, w - 1]) {
    p.box(x, 1, l, x, storey * floors - 1, l, p.palette.beam)
    p.post(x, 0, l + 2, p.palette.stone)
    p.cell(x, 1, l + 2, Block.HayBale)
  }
})
