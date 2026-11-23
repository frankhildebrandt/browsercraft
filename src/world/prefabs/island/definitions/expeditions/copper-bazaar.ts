import { Block } from '../../../../block-ids'
import { arch } from '../../parts/arch'
import { entranceSteps } from '../../parts/entrance-steps'
import { definePrefab } from '../../prefab-design'

export default definePrefab({ id: 'expedition-copper-bazaar', name: 'Bogenmarkt der Kupfergärten', site: 'field', family: 'expedition-market',
  profile: { width: 7, length: 6, height: 7, groundProbeReach: 9 }, trimOffset: 5, landmark: true }, p => {
  const floor = p.appearance('Hofbelag', ['Flutmosaik', 'Klinker']) === 'Flutmosaik' ? Block.TideMosaic : Block.FlemishBrick
  const awning = p.appearance('Markisen', ['Leinen', 'Ocker']) === 'Leinen' ? Block.CanvasLinen : Block.CanvasOchre
  p.foundation(p.width - 1, p.length, floor)
  p.box(-1, 0, -p.length, 1, 0, p.length, Block.TideMosaic)
  p.place(entranceSteps, [-1, 0, p.length], { width: 2 })
  p.place(entranceSteps, [1, 0, -p.length], { width: 2 }, 2)
  for (const z of [-4, 0, 4]) p.place(arch, [0, 0, z], { halfWidth: p.width - 1, height: 4, material: Block.SunstoneBrick })
  for (const side of [-1, 1]) {
    const x = side * (p.width - 1)
    p.box(x, 4, -4, x, 4, 4, Block.StormCopper)
    p.cell(x, 1, 0, Block.ChartPlinth)
    p.cell(x, 2, 0, Block.Sunlens)
    const stall = x - side * 2
    for (const z of [-2, 2]) {
      p.box(stall, 1, z - 1, stall, 1, z + 1, Block.StoneHalf)
      p.cell(stall, 2, z, p.roll(82, stall, z) < .55 ? Block.CeramicJug : Block.FreightCrate)
      p.box(x, 1, z, x, 3, z, p.palette.beam)
      p.box(Math.min(x, stall), 4, z - 1, Math.max(x, stall), 4, z + 1, awning)
    }
  }
  p.cell(0, 1, -3, Block.ChartPlinth)
})
