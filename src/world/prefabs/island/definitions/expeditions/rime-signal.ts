import { Block } from '../../../../block-ids'
import { arch } from '../../parts/arch'
import { definePrefab } from '../../prefab-design'

export default definePrefab({ id: 'expedition-rime-signal', name: 'Reifgrat-Signalwacht', site: 'mountain', family: 'expedition-signal',
  profile: { width: 4, length: 4, height: 6, groundProbeReach: 6 }, trimOffset: 2, landmark: true }, p => {
  const beacon = p.appearance('Kennung', ['Gold', 'Eisblau']) === 'Gold' ? Block.Sunlens : Block.QuartzLantern
  p.foundation(3, 4, Block.RimeShale)
  for (const side of [-1, 1]) p.box(side * 3, 1, -4, side * 3, 1, 3, Block.RimeveinPillar)
  p.place(arch, [0, 0, -1], { halfWidth: 3, height: p.height - 2, material: Block.RimeveinPillar })
  p.box(-2, 1, -3, 2, 2, -2, Block.RimeShale)
  p.cell(0, 3, -2, beacon)
  p.cell(2, 3, -2, Block.CobaltVane)
})
