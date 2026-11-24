import { Block, Item } from '../../../../../block-ids'
import { ellipse } from '../../../ellipse'
import { entranceSteps } from '../../../parts/entrance-steps'
import { roof } from '../../../parts/roof'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  id: 'well-2', name: 'Wanderertrog', family: 'well', site: 'field',
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 }, trimOffset: 1,
}, p => {
  const shelter = p.appearance('Rastplatz', ['Offene Tränke', 'Kleine Laube', 'Windschutz'])
  const length = p.appearance('Troglänge', [3, 5, 7])
  const worn = p.appearance('Erhaltungszustand', ['Gepflegt', 'Ausgetreten']) === 'Ausgetreten'
  const half = (length - 1) / 2
  const { stone, beam, wood, trim } = p.palette
  const basin = worn ? Block.MossCobble : Block.LimestoneAshlar

  ellipse(half + 3, 4, (x, z) => p.post(x, 0, z, stone))
  p.box(-half - 1, 0, -1, half + 1, 1, 1, basin)
  p.box(-half, 1, 0, half, 1, 0, Block.Water)
  p.box(-half, 1, 2, half, 2, 2, Block.Air)
  p.box(-1, 0, 2, 1, 0, 4, trim)
  p.post(-half - 1, 0, -2, stone)
  p.treasure(-half - 1, 1, -2, [{ id: Block.CeramicJug, count: 1 }, { id: Item.Rod, count: 3 }, { id: Block.PaperLantern, count: 1 }])
  p.cell(half + 1, 2, 0, Block.CeramicJug)
  p.cell(0, 1, shelter === 'Windschutz' ? -2 : -3, Block.UpholsteredBench)
  p.lantern(half, 1, -2)
  if (shelter !== 'Offene Tränke') {
    for (const x of [-2, 2]) p.box(x, 1, -3, x, 3, -3, beam)
    if (shelter === 'Windschutz') p.box(-2, 1, -3, 2, 2, -3, wood)
    p.place(roof, [0, 4, -2], { halfWidth: 2, halfLength: 1, slope: .58, surface: trim, gable: wood })
  }
  p.place(entranceSteps, [0, 0, 4], { width: 1 })
})
