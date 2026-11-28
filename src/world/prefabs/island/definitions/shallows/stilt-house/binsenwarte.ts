import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { shelter } from '../../../parts/shelter'

export default definePrefab({
  lore: { stories: [
    'In der Binsenwarte ließ eine Sammlerin die Halme durch ihre Finger gleiten. An kleinen Knicken erkannte sie die Strömung, noch ehe am Horizont eine Welle zu sehen war.',
    'Beim Hochwasser kam die Hebamme im Boot durchs Fenster. Das Kind lernte später als Erstes rudern.',
  ] },
  id: 'stilt-house-4', name: 'Binsenwarte', family: 'stilt-house', residents: ['fisher'], site: 'shallows',
  profile: prefabProfiles.broad, trimOffset: 3,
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
})
