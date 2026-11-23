import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  id: 'grove-6', name: 'Flechtenlabyrinth', family: 'grove', site: 'forest',
  profile: prefabProfiles.roomy, trimOffset: 5,
}, prefab => {
  const w = prefab.width + 2, l = prefab.length + 2
  ellipse(w, l, (x, z, distance) => {
    if (prefab.roll(13, x, z) < .81 || distance < .5)
      return
    if (prefab.roll(20, x, z) > .45) {
      prefab.cell(x, prefab.ground(x, z) + 1, z, Block.ShelfFungus)
      return
    }
    const h = 1 + Math.floor(prefab.roll(16, x, z) * (prefab.height - 2))
    prefab.post(x, h, z, prefab.palette.beam)
    const r = 1 + Number(prefab.roll(15, x, z) > .69)
    ellipse(r, r, (dx, dz) => prefab.cell(x + dx, h + 1, z + dz, prefab.palette.growth))
    prefab.cell(x, h + 2, z, prefab.palette.trim)
  })
  prefab.post(0, 1, 0, prefab.palette.stone)
  prefab.cell(0, 2, 0, Block.RootTotem)
})
