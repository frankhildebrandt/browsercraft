import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Im Seesternhof hielt ein Kind die Tiere anfangs für lose Mosaiksteine. Als eines seine Hand umfasste, schwamm es ganz langsam heim und erzählte von einem Fußboden, der grüßen konnte.',
  ] },
  id: 'sunken-sanctuary-7', name: 'Seesternhof', family: 'sunken-sanctuary', site: 'reef',
  profile: { width: 6, length: 6, height: 6, groundProbeReach: 6, maxGroundRelief: 7 }, trimOffset: 6,
}, p => {
  const r = p.appearance('Hofradius', [4, 5, 6])
  const fill = p.appearance('Einlage', ['Koralle', 'Keramik']) === 'Koralle' ? Block.Coral : Block.CoralCeramic
  for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
    const d = Math.hypot(x, z)
    if (d > r) continue
    const star = r * (.58 + .36 * Math.sin(5 * Math.atan2(z, x)))
    p.post(x, 0, z, d < star ? fill : Block.CoralSand)
    if (d <= r - 1 || Math.abs(x) < 2) continue
    p.cell(x, 1, z, Block.TideMosaic)
    if (p.roll(42, x, z) < .35) p.cell(x, 2, z, Block.Starwort)
  }
  p.box(-1, 1, -r, 1, 3, r, Block.Water)
  p.cell(0, 0, 0, Block.CompassMosaic)
  p.treasure(2, 1, 0, [{ id: fill, count: 3 }, { id: Item.BrinePearl, count: 1 }])
})
