import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { workingPier } from '../../../parts/working-pier'
import { fishingLodge } from '../../../parts/fishing-lodge'
import { diningSet } from '../../../parts/toolkit'

export default definePrefab({
  lore: { stories: [
    'In der Laube saßen zwei Fischer, die kein Wort derselben Sprache kannten. Bei Sonnenuntergang hatten sie ein Netz geflickt und kannten beide dasselbe Wort für morgen.',
  ] },
  id: 'stilt-house-6', name: 'Pfahlhäuschen mit Laube', family: 'stilt-house', residents: ['fisher'], site: 'shallows',
  profile: { width: 5, length: 4, height: 8, groundProbeReach: 7, faceWater: true, minimumWaterDepth: 2 }, trimOffset: 5,
}, p => {
  const worn = p.appearance('Erhaltung', ['Frisch geteert', 'Ausgebessert']) === 'Ausgebessert'
  workingPier(p, 5, 4, worn)
  const vines = p.appearance('Schattendach', ['Weinlaub', 'Segeltuch']) === 'Weinlaub'
  p.place(fishingLodge, [-2, 0, -1], { covering: 'cedar', wall: Block.TarredTimber })
  for (const x of [1, 4]) for (const z of [-1, 2]) p.box(x, 1, z, x, 3, z, p.palette.beam)
  p.box(1, 4, -1, 4, 4, 2, vines ? Block.WillowLeaves : Block.CanvasLinen)
  if (vines) p.box(4, 2, 0, 4, 3, 1, Block.MossTrellis)
  p.place(diningSet, [2, 1, 0], { finish: 'wicker', paired: true })
  p.cell(2, 2, 0, Block.CeramicJug)
  p.treasure(1, 1, -2, [{ id: Block.DryingNet, count: 2 }, { id: Block.WickerStool, count: 2 }])
})
