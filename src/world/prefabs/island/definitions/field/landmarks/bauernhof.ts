import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'Als Hagel das Feld zerlegte, blieb im Küchengarten ein Beet unter dem Wäschekorb heil. Aus seinem Saatgut zog die Bäuerin im folgenden Jahr den ganzen Hof wieder groß.',
  ] },
  id: 'landmark-bauernhof', name: 'Bauernhof mit Küchengarten', site: 'field', family: 'farm-landmark', residents: ['farmer', 'farmer'],
  size: [6, 7], levels: 1, finish: 'wood', facades: ['Gesims', 'Erker'], roofs: ['Satteldach', 'Walmdach'],
  interior: ['Wohnräume', 'Gasthaus'] }, (p, { l, w }) => {
  const beds = p.appearance('Hofseite', ['Garten', 'Vorratshof'])
  const crop = beds === 'Garten' ? Block.BogFern : Block.Reeds
  for (let x = w + 2; x <= w + 6; x++) {
    p.box(x, 0, -5, x, 0, 4, x % 2 ? Block.TilledEarth : Block.GardenPaving)
    for (const z of [-5, 4]) p.post(x, -1, z, p.palette.stone)
    if (x % 2) for (let z = -4; z <= 3; z += 2) p.cell(x, 1, z, crop)
  }
  const path = w + 2 + w % 2
  for (const z of [-2, 2]) p.workspot('harvest', path, z, [path + 1, z], 1)
  for (const z of [-5, 4]) p.box(w + 2, 1, z, w + 6, 1, z, Block.OakFence)
  for (const x of [-w + 1, -w + 2]) {
    p.post(x, 0, l + 3, p.palette.stone)
    p.box(x, 1, l + 3, x, beds === 'Garten' ? 1 : 2, l + 3, Block.HayBale)
  }
})
