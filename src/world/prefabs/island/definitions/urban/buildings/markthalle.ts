import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'In der Markthalle ertönte einmal vorzeitig die Schlussglocke. Alle sahen auf und entdeckten das undichte Dach, ehe der Regen die Vorräte traf. Der kleine Übeltäter durfte künftig das Wetter beobachten.',
  ] },
  id: 'urban-markthalle', name: 'Überdachte Markthalle', site: 'urban', family: 'town-civic', residents: ['grocer', 'builder'],
  size: [8, 7], levels: 1, storey: 5, finish: 'brick', facades: ['Arkaden'], roofs: ['Glasdach', 'Walmdach'],
  interior: ['Markthalle'] }, (p, { l, wall }) => {
  p.workspot('stock', -1, 2 - l, [-2, 2 - l], 1)
  p.workspot('hammer', 0, l - 1, [1, l - 1], 1)
  for (const x of [-4, 4]) {
    p.post(x, 3, l + 2, wall)
    p.cell(x, 4, l + 2, Block.CopperLantern)
  }
})
