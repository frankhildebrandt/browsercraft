import { Block, Item } from '../../../../../block-ids'
import type { PrefabBuilder } from '../../../prefab-builder'
import { definePrefab } from '../../../prefab-design'
import { boardApproach } from '../../../parts/board-approach'

export default definePrefab({
  lore: { stories: [
    'Die Frachtkisten waren nass und unbeschriftet. Die Bäckerin erkannte ihre am Geruch des Anis. Das ganze Dorf aß in diesem Winter gewürztes Brot.',
  ] },
  id: 'drift-3', name: 'Verlassene Fracht', family: 'drift', site: 'shore',
  profile: { width: 3, length: 3, height: 4, groundProbeReach: 5, maxGroundRelief: 5,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 2,
}, p => {
  const { width: w, length: l, palette: { beam, wood } } = p
  const layout = p.appearance('Fundbild', ['Bergungsstapel', 'Aufgerissene Ladung', 'Unter Segeltuch'])
  const side = p.appearance('Fundseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const frayed = p.appearance('Frachtzustand', ['Trocken', 'Salzgebleicht']) === 'Salzgebleicht'
  const boards = frayed ? Block.Driftwood : wood
  const deck = layout === 'Aufgerissene Ladung' ? w - 1 : w
  for (let z = -l; z <= 1; z++) {
    const edge = z === -l || z === 1 ? deck - 1 : deck
    for (let x = -edge; x <= edge; x++) p.post(x, 0, z, boards)
  }
  p.box(0, 1, -l, 0, 3, 1, Block.Air)
  p.place(boardApproach, [0, 0, 0], { start: l + 1 }, 2)

  const stock = side * (deck - 1)
  p.treasure(stock, 1, 0, [{ id: Block.RopeCoil, count: 1 }, { id: Item.CopperIngot, count: 1 + Math.floor(p.roll(61) * 3) }])
  p.cell(stock, 1, -1, Block.FreightCrate)
  p.cell(-side, 1, 0, Block.RopeCoil)
  if (layout === 'Unter Segeltuch') {
    p.place(salvageCover, [stock, 0, -1], { ochre: frayed })
  } else if (layout === 'Bergungsstapel') {
    p.box(-side * 2, 1, -2, -side * 2, 2, -2, Block.FreightCrate)
    p.cell(-side, 1, -2, Block.FreightCrate)
    p.cell(-side, 2, -2, Block.CopperLantern)
  } else {
    p.cell(side * w, p.ground(side * w, 1) + 1, 1, Block.FreightCrate)
    p.cell(-side * 2, p.ground(-side * 2, 2) + 1, 2, Block.Driftwood)
    p.cell(-side, 1, -1, beam)
  }
})

/** Protect the salvaged crates with a small pitched sailcloth roof. */
function salvageCover(p: PrefabBuilder, { ochre }: { ochre: boolean }) {
  const cloth = ochre ? Block.CanvasOchre : Block.CanvasLinen
  const panel = ochre ? Block.OchreCanvasRoof : Block.CanvasRoof
  for (const x of [-1, 1]) {
    for (const z of [-1, 2]) {
      p.post(x, 0, z, p.palette.beam)
      p.box(x, 1, z, x, 3, z, p.palette.beam)
    }
    p.box(x, 3, -1, x, 3, 2, panel + (p.rotation + (x < 0 ? 3 : 1)) % 4)
  }
  p.box(0, 3, -1, 0, 3, 2, cloth)
  p.cell(0, 2, -1, Block.CopperLantern)
}
