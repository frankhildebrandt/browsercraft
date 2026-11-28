import { Block, Item } from '../../../../../block-ids'
import type { PrefabBuilder } from '../../../prefab-builder'
import { definePrefab } from '../../../prefab-design'
import { boardApproach } from '../../../parts/board-approach'

export default definePrefab({
  lore: { stories: [
    'Vom Floß blieben drei quer verbundene Stämme. Sein Erbauer machte daraus eine Bank und setzte sich jeden Abend darauf, bis der vermisste zweite Fahrer neben ihm Platz nahm.',
  ] },
  id: 'drift-7', name: 'Zerbrochenes Floß', family: 'drift', site: 'shore',
  profile: { width: 3, length: 4, height: 4, groundProbeReach: 6, maxGroundRelief: 5,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 6,
}, p => {
  const { width: w, length: l, palette: { beam, wood } } = p
  const layout = p.appearance('Fundbild', ['Fehlender Bug', 'Aufgerissene Seite', 'Zwei Fragmente'])
  const side = p.appearance('Fundseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const salt = p.appearance('Deckzustand', ['Dunkle Bohlen', 'Salzgebleicht']) === 'Salzgebleicht'
  const boards = salt ? Block.Driftwood : wood
  const end = layout === 'Fehlender Bug' ? l - 2 : layout === 'Zwei Fragmente' ? 0 : l
  const torn = layout === 'Aufgerissene Seite' ? side : 0
  p.place(raftDeck, [0, 0, 0], { start: -l, end, width: w, boards, torn })
  if (layout === 'Zwei Fragmente') {
    p.place(raftDeck, [-side, 0, 0], { start: 2, end: l, width: w - 1, boards, torn: 0 })
    p.cell(-side, 1, l, Block.Driftwood)
  }
  p.place(boardApproach, [0, 0, 0], { start: l + 1 }, 2)

  const stock = side * (w - 2)
  p.treasure(stock, 1, -1, [{ id: Block.RopeCoil, count: 1 }, { id: Item.Rod, count: 2 + Math.floor(p.roll(64) * 3) }])
  p.cell(-side * (w - 1), 1, -2, Block.RopeCoil)
  p.box(-side * (w - 1), 1, -1, -side * (w - 1), 2, -1, beam)
  p.cell(-side * (w - 2), 2, -1, salt ? Block.CanvasLinen : Block.CanvasOchre)
  if (layout === 'Fehlender Bug') {
    const drift = p.ground(side, l) + 1
    p.box(side, drift, l, side + 1, drift, l, Block.Deadwood + (p.rotation + 1) % 2)
  }
})

/** Tie a deck fragment to visible log runners, leaving torn rows free of overhanging planks. */
function raftDeck(p: PrefabBuilder, { start, end, width, boards, torn }: {
  start: number; end: number; width: number; boards: number; torn: number
}) {
  const runners = Block.Deadwood + p.rotation % 2
  for (let z = start; z <= end; z++) {
    const edge = z === start || z === end ? width - 1 : width
    const gap = z >= 0 && z % 2 === 0 ? 1 : 0
    const left = -edge + Number(torn < 0) * gap, right = edge - Number(torn > 0) * gap
    for (const x of [left, 0, right]) p.post(x, -1, z, runners)
    p.box(left, 0, z, right, 0, z, z === start || z === end ? Block.Driftwood : boards)
    p.box(left, 1, z, right, 3, z, Block.Air)
  }
}
