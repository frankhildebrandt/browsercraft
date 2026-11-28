import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { shelter } from '../../../parts/shelter'

export default definePrefab({
  lore: { stories: [
    'Der erste Kescher dieser Hütte war aus einer alten Gardine gemacht. Er riss beim größten Fang. Der Fisch entkam, doch die viel feineren Maschen retteten die übrige Brut.',
  ] },
  id: 'stilt-house-1', name: 'Kescherhütte', family: 'stilt-house', residents: ['fisher'], site: 'shallows',
  profile: prefabProfiles.compact, trimOffset: 0,
}, prefab => {
  const { width: w, length: l, height: h } = prefab
  const { beam } = prefab.palette
  for (const x of [-w, 0, w])
    for (const z of [-l, l])
      prefab.post(x, 1, z, beam)
  prefab.box(-w, 1, -l, w, 1, l + 2, Block.Driftwood)
  prefab.place(shelter, [0, 1, 0], { halfWidth: w, halfLength: l, height: Math.max(4, h - 1), slope: .58 })
  for (const x of [-w, w])
    prefab.box(x, 2, l + 1, x, 2, l + 2, beam)
  prefab.cell(1, 2, l + 1, Block.RopeCoil)
})
