import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { entranceSteps } from '../../../parts/entrance-steps'
import { shelter } from '../../../parts/shelter'

export default definePrefab({
  id: 'woodland-hut-7', name: 'Bretterhaus in den Kronen', family: 'woodland-hut', site: 'forest',
  profile: prefabProfiles.wide, trimOffset: 6,
}, prefab => {
  const w = Math.max(2, prefab.width - 1), l = prefab.length, floor = 4
  for (const x of [-w, w])
    for (const z of [-l, l])
      prefab.post(x, floor, z, prefab.palette.beam)
  prefab.box(-w, floor, -l, w, floor, l + 1, prefab.palette.wood)
  prefab.place(shelter, [0, floor, 0], { halfWidth: w, halfLength: l, height: Math.max(4, prefab.height - 2), slope: .58 })
  prefab.place(entranceSteps, [0, floor, l + 1], { width: 2 })
  prefab.cell(-w, floor + 1, l + 1, Block.RootTotem)
  for (const x of [-w - 1, w + 1])
    prefab.cell(x, prefab.ground(x, l) + 1, l, Block.ShelfFungus)
})
