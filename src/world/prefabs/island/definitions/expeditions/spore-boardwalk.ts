import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({ id: 'expedition-spore-boardwalk', name: 'Sporenpfahlwerk', site: 'field', family: 'expedition-boardwalk',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 7 }, trimOffset: 2, landmark: true }, p => {
  const canopy = p.appearance('Sporendach', ['Karmin', 'Schleier']) === 'Karmin' ? Block.GroundSpore : Block.VeilMushroom
  p.box(-1, 0, -6, 1, 0, 6, p.palette.wood)
  p.box(-5, 0, -1, 5, 0, 1, p.palette.wood)
  for (const [x, z] of [[-4, 0], [4, 0], [0, -5], [0, 5]]) {
    p.post(x, 0, z, p.palette.beam)
    p.box(x, 1, z, x, 3, z, Block.RootWicker)
    p.box(x - 1, 4, z, x + 1, 4, z, p.palette.wood)
    p.cell(x, 5, z, canopy)
    p.cell(x + (x < 0 ? 1 : -1), 1, z, Block.DewcapPatch)
  }
})
