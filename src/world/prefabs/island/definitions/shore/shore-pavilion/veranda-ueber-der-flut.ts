import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { shoreTerrace, timberBay } from '../../../parts/shore-terrace'
import { houseRoof } from '../../../parts/toolkit'

export default definePrefab({
  lore: { stories: [
    'Von der Veranda ließ ein Kind seinen Papierkahn hinab. Eine Woche später kam er mit einem roten Faden zurück. Die Nachbarin gegenüber hatte den kleinen Hafen entdeckt.',
  ] },
  id: 'shore-pavilion-7', name: 'Veranda über der Flut', family: 'shore-pavilion', site: 'shore',
  profile: { width: 4, length: 5, height: 9, groundProbeReach: 7,
    maxGroundRelief: 6, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 6,
}, p => {
  shoreTerrace(p, 4, 5)
  const side = p.appearance('Bootssteg', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  p.place(timberBay, [0, 0, -1], { w: 3, l: 2, height: 3 })
  p.place(houseRoof, [0, 4, -1], { halfWidth: 3, halfLength: 2, form: 'shed', covering: 'cedar' })
  for (const x of [-4, 4]) p.box(x, 1, 1, x, 1, 5, Block.OakFence)
  p.box(-3, 1, 5, 3, 1, 5, Block.OakFence)
  p.cell(side * 2, 1, 5, Block.Air)
  p.box(side * 2, 0, 6, side * 3, 0, 8, p.palette.wood)
  for (const x of [side * 2, side * 3]) p.post(x, 0, 8, p.palette.beam)
  p.cell(side * 3, 1, 8, Block.MooringBollard)
  for (const x of [-2, 2]) p.cell(x, 1, 2, Block.WickerChair + p.rotation)
  p.treasure(-side * 2, 1, -2, [{ id: Block.Driftwood, count: 4 }, { id: Block.CanvasLinen, count: 1 }])
})
