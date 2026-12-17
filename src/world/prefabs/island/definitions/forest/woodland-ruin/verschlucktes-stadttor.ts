import { Block, Item } from '../../../../../block-ids'
import type { PrefabBuilder } from '../../../prefab-builder'
import { definePrefab } from '../../../prefab-design'
import { arch } from '../../../parts/arch'
import { approach } from '../../../parts/regional/fittings'
import { roadsideWing } from '../../../parts/roadside-wing'

export default definePrefab({
  lore: { stories: [
    'Erst als eine Wurzel den Torbogen anhob, passte ein Karren wieder hindurch. Der Fuhrmann zahlte seinen ersten Zoll mit einer Handvoll Erde für den Baum.',
  ] },
  id: 'woodland-ruin-8', name: 'Verschlucktes Stadttor', family: 'woodland-ruin', site: 'forest',
  profile: { width: 6, length: 5, height: 8, groundProbeReach: 7, maxGroundRelief: 6, requiresAccess: true },
  trimOffset: 7,
}, p => {
  const { width: w, length: l } = p
  const form = p.appearance('Torform', ['Doppelbogen', 'Wurzelbogen', 'Eingestürzter Torbau'])
  const rooms = p.appearance('Wachräume', [1, 2])
  const old = p.appearance('Bauart', ['Bemooster Bruchstein', 'Kalkquader']) === 'Bemooster Bruchstein'
  const side = p.appearance('Wachseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const stone = old ? Block.MossCobble : Block.CrownAshlar
  p.foundation(w, l, stone)
  p.box(-w, 1, -l, w, 7, l, Block.Air)
  p.box(-1, 0, -l, 1, 0, l, Block.CrownPaving)
  p.place(rootedPortal, [0, 0, l], { span: w - 1, stone, root: form === 'Wurzelbogen', broken: form === 'Eingestürzter Torbau' })
  if (form === 'Doppelbogen') p.place(rootedPortal, [0, 0, -l], { span: w - 2, stone, root: false, broken: false }, 2)
  for (const sign of [-1, 1]) {
    p.box(sign * w, 1, 2, sign * w, 2, l, stone)
    p.cell(sign * w, 3, l - 1, Block.GlowMoss)
    if (rooms === 1 && sign !== side) {
      p.box(sign * w, 1, -l, sign * w, 1, 1, Block.MossedAshlar)
      p.cell(sign * (w - 1), 1, -2, Block.BogFern)
      continue
    }
    const position: [number, number, number] = [sign * (w - 2), 0, 0]
    const rotation = sign > 0 ? 1 : 3
    p.place(roadsideWing, position, { w: 2, l: 2, roof: 'Schiefer', wear: form === 'Eingestürzter Torbau' || sign !== side
      ? 'Eingebrochen' : 'Geflickt', opening: 0 }, rotation)
    p.place(guardRoom, position, { stored: side === sign, crystal: 1 + Math.floor(p.roll(30) * 3) }, rotation)
  }
  approach(p, l + 1)
})

/** Keep the doorway clear while roots and fallen stones spread along its jambs. */
function rootedPortal(p: PrefabBuilder, { span, stone, root, broken }: { span: number; stone: number; root: boolean; broken: boolean }) {
  p.place(arch, [0, 0, 0], { halfWidth: span, height: 4, material: stone })
  p.box(-1, 1, 0, 1, 3, 0, Block.Air)
  for (const side of [-1, 1]) {
    const x = side * (span - 1)
    p.box(x, 1, 0, x, 4, 0, stone)
    p.box(x, 1, 1, x, 3, 1, Block.WallIvy + (p.rotation + 2) % 4)
    p.cell(side * span, 5, 0, Block.MossCarpet)
  }
  if (broken) {
    p.box(2, 5, 0, span, 7, 0, Block.Air)
    p.box(2, 0, 1, 3, 0, 1, stone)
    p.cell(2, 1, 1, Block.MossedAshlar)
    p.cell(3, 1, 1, Block.StoneHalf)
  } else {
    p.cell(0, 7, 0, Block.BrambleRelief)
  }
  if (root) {
    p.box(-span, 5, 0, -1, 5, 0, Block.Deadwood + (p.rotation + 1) % 2)
    p.post(-span, 5, 1, p.palette.beam)
    p.post(1 - span, 2, 1, p.palette.beam)
    p.cell(2 - span, 1, 1, Block.Deadwood + (p.rotation + 1) % 2)
    p.cell(-span + 1, 6, 0, Block.GlowMoss)
  }
}

/** Leave a worn bench and the surviving stores in the gatehouse. */
function guardRoom(p: PrefabBuilder, { stored, crystal }: { stored: boolean; crystal: number }) {
  p.cell(-1, 1, -1, Block.WoodenSeat)
  p.cell(1, 1, -1, Block.FreightCrate)
  p.cell(1, 2, -1, Block.WardLantern)
  if (stored) p.treasure(0, 1, -1, [{ id: Block.WallIvy, count: 3 }, { id: Item.Crystal, count: crystal }])
  else p.cell(0, 1, -1, Block.BogFern)
}
