import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Die blauen Zeichen galten als Gebet. Eine Töpferin sah darin die Kerben ihrer Messschale. Seitdem wissen wir, wie viel Wasser die Halle bei jeder Flut aufnahm.',
  ] },
  id: 'sunken-sanctuary-3', name: 'Blaue Glyphenhalle', family: 'sunken-sanctuary', site: 'reef',
  profile: { width: 4, length: 6, height: 6, groundProbeReach: 6, maxGroundRelief: 7 }, trimOffset: 2,
}, p => {
  const rows = p.appearance('Zeilen', [3, 4, 5])
  const length = rows + 1
  const glint = p.appearance('Glasur', ['Türkis', 'Kobalt']) === 'Türkis' ? Block.TideMosaic : Block.BlueCeramic
  p.foundation(4, length, Block.Travertine)
  p.box(-2, 1, -length, 2, 3, length, Block.Water)
  for (let i = 0; i < rows; i++) {
    const z = 2 * i - rows + 1
    for (const x of [-3, 3]) {
      p.box(x, 1, z, x, 4, z, Block.TideLimestone)
      p.cell(x, i % 3 + 1, z, glint)
      p.cell(x, 4, z, Block.ShellRelief)
    }
    p.box(-3, 5, z, 3, 5, z, glint)
    p.cell(0, 0, z, glint)
  }
  p.cell(-2, 1, 0, Block.CeramicJug)
  p.treasure(2, 1, 0, [{ id: glint, count: rows }, { id: Item.BrinePearl, count: 1 }])
})
