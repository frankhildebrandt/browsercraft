import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  id: 'shore-tower-7', name: 'Feuerturm', family: 'shore-tower', site: 'shore',
  profile: prefabProfiles.wide, trimOffset: 6,
}, prefab => {
  const style = prefab.appearance('tower-profile', ['classic', 'wide', 'tall'])
  const w = style === 'wide' ? 2 : 1
  const h = prefab.height + (style === 'tall' ? 7 : 3)
  const { stone, trim, wood } = prefab.palette
  prefab.foundation(w + 1, w + 1)
  for (let z = -w; z <= w; z++)
    for (let x = -w; x <= w; x++) {
      if (Math.max(Math.abs(x), Math.abs(z)) !== w)
        continue
      for (let y = 1; y <= h; y++) {
        if (x === 0 && z === w && y <= 2)
          continue
        if (y % 3 === 2 && ((x === 0 && z === -w) || (z === 0 && Math.abs(x) === w)))
          continue
        prefab.cell(x, y, z, y % 3 === 0 ? trim : stone)
      }
    }
  prefab.box(-w - 1, h + 1, -w - 1, w + 1, h + 1, w + 1, trim)
  for (const x of [-w, w])
    for (const z of [-w, w])
      prefab.box(x, h + 2, z, x, h + 3, z, wood)
  prefab.cell(0, h + 2, 0, Block.SeaBeacon)
  prefab.box(-w, h + 4, -w, w, h + 4, w, stone)
  if (style === 'wide') prefab.box(-1, h + 5, -1, 1, h + 5, 1, trim)
  if (style === 'tall') prefab.box(0, h + 5, 0, 0, h + 6, 0, trim)
})
