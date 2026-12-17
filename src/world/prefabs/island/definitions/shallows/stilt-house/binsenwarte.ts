import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { workingPier } from '../../../parts/working-pier'
import { houseRoof } from '../../../parts/toolkit'

export default definePrefab({
  lore: { stories: [
    'In der Binsenwarte ließ eine Sammlerin die Halme durch ihre Finger gleiten. An kleinen Knicken erkannte sie die Strömung, noch ehe am Horizont eine Welle zu sehen war.',
    'Beim Hochwasser kam die Hebamme im Boot durchs Fenster. Das Kind lernte später als Erstes rudern.',
  ] },
  id: 'stilt-house-4', name: 'Binsenwarte', family: 'stilt-house', residents: ['fisher'], site: 'shallows',
  profile: { width: 3, length: 4, height: 8, groundProbeReach: 7, faceWater: true, minimumWaterDepth: 2 }, trimOffset: 3,
}, p => {
  const worn = p.appearance('Erhaltung', ['Frisch geteert', 'Ausgebessert']) === 'Ausgebessert'
  workingPier(p, 3, 4, worn)
  const h = p.appearance('Beobachtungshöhe', [4, 5, 6])
  for (const x of [-2, 2]) for (const z of [-4, 0]) p.post(x, h + 3, z, p.palette.beam)
  p.box(-2, h, -4, 2, h, 0, p.palette.wood)
  for (const x of [-2, 2]) {
    p.box(x, h + 1, -3, x, h + 1, -1, Block.OakFence)
    p.box(x, 1, -3, x, 2, -1, Block.BambooSlats)
  }
  p.box(-1, h + 1, -4, 1, h + 1, -4, Block.RidgeHandrail)
  p.box(0, 1, 0, 0, h, 0, p.palette.beam)
  p.box(0, 1, 1, 0, h, 1, Block.OakLadder + (p.rotation + 2) % 4)
  p.place(houseRoof, [0, h + 4, -2], { halfWidth: 2, halfLength: 2, form: 'gable', covering: 'thatch' })
  p.cell(1, h + 1, -2, Block.ChartPlinth)
  p.treasure(-1, h + 1, -2, [{ id: Block.Reeds, count: 6 }, { id: Block.BambooSlats, count: 2 }])
})
