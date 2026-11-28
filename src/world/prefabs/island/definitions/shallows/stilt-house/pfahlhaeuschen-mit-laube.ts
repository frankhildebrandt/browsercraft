import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { shelter } from '../../../parts/shelter'

export default definePrefab({
  lore: { stories: [
    'In der Laube saßen zwei Fischer, die kein Wort derselben Sprache kannten. Bei Sonnenuntergang hatten sie ein Netz geflickt und kannten beide dasselbe Wort für morgen.',
  ] },
  id: 'stilt-house-6', name: 'Pfahlhäuschen mit Laube', family: 'stilt-house', residents: ['fisher'], site: 'shallows',
  profile: prefabProfiles.roomy, trimOffset: 5,
}, prefab => {
  const { width: w, length: l, height: h } = prefab
  const { wood, beam } = prefab.palette
  for (const x of [-w, 0, w])
    for (const z of [-l, l])
      prefab.post(x, 1, z, beam)
  prefab.box(-w, 1, -l, w, 1, l + 2, wood)
  prefab.place(shelter, [0, 1, 0], { halfWidth: w, halfLength: l, height: Math.max(4, h - 1), slope: 1 })
  for (const x of [-w, w])
    prefab.box(x, 2, l + 1, x, 2, l + 2, beam)
  prefab.cell(1, 2, l + 1, Block.RopeCoil)
  prefab.box(-w, 1, l + 3, 0, 1, l + 4, wood)
  prefab.post(-w, 1, l + 4, beam)
})
