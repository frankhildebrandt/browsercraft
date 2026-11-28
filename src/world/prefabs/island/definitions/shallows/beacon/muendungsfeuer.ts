import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  lore: { stories: [
    'Im Mündungsfeuer verbrannte einst das letzte Ruder eines gestrandeten Boots. Sein Besitzer fand am Morgen drei neue am Strand. Niemand wollte das Geschenk zurücknehmen.',
  ] },
  id: 'beacon-7', name: 'Mündungsfeuer', family: 'beacon', residents: ['warden'], site: 'shallows',
  profile: prefabProfiles.wide, trimOffset: 6,
}, prefab => {
  const w = Math.max(1, Math.floor(prefab.width / 2))
  const { stone, trim, beam } = prefab.palette
  const h = prefab.height
  ellipse(w + 1, w + 1, (x, z) => prefab.post(x, 0, z, stone))
  prefab.box(-w, 1, -w, w, 1, w, trim)
  for (const x of [-1, 1]) {
    prefab.box(x, 2, 0, x, h - 1, 0, beam)
    prefab.cell(x, h, 0, Block.SeaBeacon)
    prefab.cell(x, h + 1, 0, trim)
  }
})
