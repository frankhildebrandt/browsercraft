import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { shelter } from '../../../parts/shelter'

export default definePrefab({
  lore: { stories: [
    'In der Kolonie teilte man die Fänge nach Pfählen auf. Als ein Haus einstürzte, blieb sein Anteil am Nachbarpfahl hängen, bis die Familie ihr Dach wiederhatte.',
  ] },
  id: 'stilt-house-8', residents: ['fisher', 'fisher'], name: 'Fischerkolonie', family: 'stilt-house', site: 'shallows',
  profile: prefabProfiles.grand, trimOffset: 7,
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
