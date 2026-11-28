import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  lore: { stories: [
    'Die Schaluppe brach an der Naht in zwei Hälften. Die Matrosen banden sie nebeneinander und erreichten wie auf einem Floß den Strand. Nur der alte Name blieb zweigeteilt.',
  ] },
  id: 'wreck-2', name: 'Geborstene Schaluppe', family: 'wreck', site: 'shallows',
  profile: prefabProfiles.shallow, trimOffset: 1,
}, prefab => {
  const w = prefab.width, l = prefab.length + 3
  const { wood, beam } = prefab.palette
  for (let z = -l; z <= l; z++) {
    const half = Math.max(0, w - Math.floor(Math.abs(z / l) ** 2 * w))
    const lift = Number(z >= l - 2) + Number(z === l)
    prefab.post(0, lift, z, beam)
    for (let x = -half; x <= half; x++) {
      if (prefab.roll(8, x, z) > .17)
        prefab.cell(x, lift, z, prefab.roll(13, x, z) > .47 ? Block.Driftwood : wood)
    }
    for (const x of [-half, half]) {
      if (prefab.roll(10, x, z) < .25 + (x > 0 ? .18 : 0))
        continue
      prefab.box(x, lift + 1, z, x, lift + 2 + Number(x < 0), z, beam)
    }
  }
  const mast = prefab.height - 1
  prefab.box(0, 1, -1, 0, mast, -1, beam)
  prefab.box(-2, mast - 1, -1, 1, mast - 1, -1, wood)
  prefab.cell(0, 2, l - 2, Block.RopeCoil)
})
