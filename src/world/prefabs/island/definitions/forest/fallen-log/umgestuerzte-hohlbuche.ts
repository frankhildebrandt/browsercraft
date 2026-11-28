import { Block, Item } from '../../../../../block-ids'
import { hollowTimber } from '../../../parts/fallen-timber'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Als die Buche fiel, kullerte ein alter Lederbeutel aus der Höhlung. Der frühere Waldläufer hatte dort Samen für ein neues Gehölz gesammelt. Seine Enkel säten sie noch am selben Tag.',
  ] },
  id: 'fallen-log-5', name: 'Umgestürzte Hohlbuche', family: 'fallen-log', site: 'forest',
  profile: { width: 3, length: 7, height: 5, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true }, trimOffset: 4,
}, p => {
  const l = (p.appearance('Stammlänge', [11, 13, 15]) - 1) / 2
  const w = (p.appearance('Stammdicke', [5, 7]) - 1) / 2
  const interior = p.appearance('Innenraum', ['Pilzmulde', 'Wandererversteck', 'Offener Stamm'])
  const wear = p.appearance('Stammzustand', ['Geschlossene Rinde', 'Seitlicher Riss'])
  const side = p.appearance('Bruchseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const floor = hollowTimber(p, l, w, interior === 'Offener Stamm')
  p.describe('Sohlenhöhe', floor)
  if (wear === 'Seitlicher Riss') p.box(side * 2, floor + 2, 1, side * w, floor + 3, 2, Block.Air)
  p.cell(-side * 2, floor + 3, l - 2, Block.ShelfFungus)
  if (interior === 'Wandererversteck') {
    p.treasure(side, floor + 1, -2, [{ id: Item.Firestarter, count: 1 }, { id: Block.RopeCoil, count: 2 }])
    p.cell(-side, floor + 1, -2, Block.CopperLantern)
  } else if (interior === 'Pilzmulde') {
    p.box(-1, floor, -3, -1, floor, 2, Block.RootLoam)
    p.box(1, floor, -3, 1, floor, 2, Block.RootLoam)
    p.cell(-1, floor + 1, -2, Block.VeilMushroom)
    p.cell(1, floor + 1, -3, Block.VeilMushroom)
    p.cell(1, floor + 1, 1, Block.GlowMoss)
  } else {
    p.cell(side, floor + 1, -l + 1, Block.ShelfFungus)
  }
})
