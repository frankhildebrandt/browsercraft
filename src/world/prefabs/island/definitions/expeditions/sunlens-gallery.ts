import { Block } from '../../../../block-ids'
import { arch } from '../../parts/arch'
import { definePrefab } from '../../prefab-design'

export default definePrefab({ id: 'expedition-sunlens-gallery', name: 'Sonnenlinsengalerie', site: 'mountain', family: 'expedition-gallery',
  profile: { width: 5, length: 7, height: 5, groundProbeReach: 9 }, trimOffset: 0, landmark: true }, p => {
  const arches = p.appearance('Lichtschächte', [2, 3, 4])
  p.foundation(4, 6, Block.VioletTuff)
  p.box(-1, 0, -6, 1, 0, 6, Block.SunstoneBrick)
  for (let i = 0; i < arches; i++) {
    const z = -5 + i * 3
    p.place(arch, [0, 0, z], { halfWidth: 4, height: 3 + i % 2, material: Block.SunstoneBrick })
    for (const side of [-1, 1]) {
      p.box(side * 3, 1, z, side * 3, 2, z, Block.VioletTuff)
      p.cell(side * 3, 3, z, i % 2 ? Block.QuartzLantern : Block.Sunlens)
    }
  }
  p.cell(0, 1, -6, Block.ChartPlinth)
})
