import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { sunkenQuay } from '../../../parts/sunken-quay'

export default definePrefab({
  lore: { stories: [
    'Die Holzreste lagen seit Jahren im Salz und hielten noch zusammen. Ein Schreiner nahm nur einen Splitter mit. An ihm erkannte er das Verfahren, das seine Meisterin ihm nie aufgeschrieben hatte.',
  ] },
  id: 'drowned-berth-4', name: 'Holzreste am Salzgrund', family: 'drowned-berth', site: 'reef',
  profile: { width: 5, length: 5, height: 6, groundProbeReach: 5, maxGroundRelief: 8 }, trimOffset: 3,
}, p => {
  const { side, beam } = sunkenQuay(p, Block.Driftwood)
  const count = p.appearance('Schwemmbalken', [3, 4, 5])
  for (let i = 0; i < count; i++) {
    const x = (2 + i % 3) * (i % 2 ? side : -side)
    const z = i * 2 - 4
    p.post(x, 0, z, Block.CoralSand)
    p.box(x, 1, z, x, 1, Math.min(5, z + 3), beam)
    p.cell(x, 2, z, i % 2 ? Block.FanCoral : Block.PearlShell)
    p.post(-x, 0, z, Block.CoralSand)
    p.cell(-x, 1, z, Block.Lanternweed)
  }
})
