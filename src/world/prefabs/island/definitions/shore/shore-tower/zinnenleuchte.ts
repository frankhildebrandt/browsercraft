import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  lore: { stories: [
    'Zwischen den Zinnen stand das Licht auch bei schwerstem Wind ruhig. Der Baumeister hatte die Lücken nach der Breite seiner ausgebreiteten Mantelärmel bemessen.',
  ] },
  id: 'shore-tower-6', name: 'Zinnenleuchte', family: 'shore-tower', residents: ['warden'], site: 'shore',
  profile: prefabProfiles.roomy, trimOffset: 5,
}, prefab => {
  const w = 3, h = prefab.height + 3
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
})
