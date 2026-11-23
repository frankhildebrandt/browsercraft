import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { entranceSteps } from '../../../parts/entrance-steps'
import { shelter } from '../../../parts/shelter'

export default definePrefab({
  id: 'woodland-hut-1', name: 'Waldschuppen', family: 'woodland-hut', site: 'forest',
  profile: prefabProfiles.compact, trimOffset: 0,
}, prefab => {
  const w = Math.max(2, prefab.width - 1), l = prefab.length, floor = 2
  for (const x of [-w, w])
    for (const z of [-l, l])
      prefab.post(x, floor, z, prefab.palette.beam)
  prefab.box(-w, floor, -l, w, floor, l + 1, prefab.palette.wood)
  prefab.place(shelter, [0, floor, 0], { halfWidth: w, halfLength: l, height: Math.max(4, prefab.height - 2), slope: .58 })
  prefab.place(entranceSteps, [0, floor, l + 1], { width: 1 })
  for (const x of [-w - 1, w + 1])
    prefab.cell(x, prefab.ground(x, l) + 1, l, Block.ShelfFungus)
})
