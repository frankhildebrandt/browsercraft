import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { drownedPortico } from '../../../parts/drowned-portico'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  lore: { stories: [
    'Zum Quellheiligtum brachte man einst leere Krüge. Die älteste Inschrift verspricht keinerlei Wunder. Sie bittet nur darum, den nächsten Krug ebenfalls voll werden zu lassen.',
  ] },
  id: 'sunken-sanctuary-1', name: 'Quellheiligtum', family: 'sunken-sanctuary', site: 'reef',
  profile: prefabProfiles.compact, trimOffset: 0,
}, p => {
  const w = p.width + 1, l = p.length + 1
  ellipse(w, l, (x, z, distance) => {
    if (distance < .68 || Math.abs(x) <= 1)
      p.post(x, 0, z, p.palette.stone)
    else
      p.post(x, 1, z, p.palette.trim)
  })
  p.box(-1, 1, -l, 1, 2, l, Block.Water)
  p.place(drownedPortico, [0, 0, -l + 1], { width: 2 })
  const layout = p.appearance('sanctuary-gates', ['single', 'opposite', 'side'])
  if (layout === 'opposite') p.place(drownedPortico, [0, 0, l - 1], { width: 2 })
  if (layout === 'side') p.place(drownedPortico, [w - 1, 0, 0], { width: 2 }, 1)
  for (const x of [-p.width + 1, p.width - 1]) {
    p.post(x, 1, 0, p.palette.stone)
    p.cell(x, 2, 0, layout === 'side' ? Block.Lanternweed : Block.Starwort)
  }
  p.cell(0, 0, 0, Block.CompassMosaic)
  p.cell(-1, 1, 1, Block.CeramicJug)
  p.treasure(1, 1, 1, [{ id: Block.CeramicJug, count: 2 }, { id: Item.BrinePearl, count: 1 }])
})
