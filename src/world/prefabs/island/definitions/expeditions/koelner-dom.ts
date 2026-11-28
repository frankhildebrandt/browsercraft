import { Block } from '../../../../block-ids'
import { abbeyLancets } from '../../parts/abbey/glazing'
import { arch } from '../../parts/arch'
import { civicHall } from '../../parts/civic-hall'
import { approach } from '../../parts/regional/fittings'
import { slateGable } from '../../parts/slate-gable'
import type { PrefabBuilder } from '../../prefab-builder'
import { definePrefab } from '../../prefab-design'

const stone = Block.SlateAshlar
const panes = [Block.VioletAbbeyWindow, Block.TealAbbeyWindow, Block.AmberAbbeyWindow] as const

/** Frame a pointed doorway with projecting archivolts. */
function westPortal(p: PrefabBuilder, halfWidth: number) {
  for (let x = -halfWidth; x <= halfWidth; x++) {
    const opening = Math.abs(x) === halfWidth ? 0 : 3 + halfWidth - Math.abs(x)
    if (opening) p.box(x, 1, 0, x, opening, 1, Block.Air)
    p.box(x, opening + 1, 1, x, opening + 2, 1, Block.GraniteAshlar)
    p.cell(x, opening + 3, 0, Block.CarvedKeystone)
  }
}

/** Carry the belfry on a traceried tower and taper its open spire to a finial. */
function cathedralSpire(p: PrefabBuilder) {
  p.box(-3, 0, -3, 3, 6, 3, stone)
  for (const turn of [0, 1, 2, 3] as const) p.place(face => {
    const glass = Block.PilgrimWindow + face.rotation % 2
    for (const x of [-1, 1]) face.box(x, 1, 3, x, 4, 3, glass)
    face.cell(0, 5, 3, glass)
  }, [0, 0, 0], undefined, turn)
  for (let r = 3; r >= 1; r--) {
    const y = 7 + (3 - r) * 5
    p.box(-r, y, -r, r, y, r, stone)
    for (const dx of [-r, r]) for (const dz of [-r, r]) {
      p.box(dx, y + 1, dz, dx, y + 3, dz, Block.BasaltColumn)
      p.box(dx - Math.sign(dx), y + 4, dz - Math.sign(dz), dx, y + 4, dz, stone)
    }
  }
  p.box(0, 22, 0, 0, 24, 0, stone)
  p.cell(0, 25, 0, Block.MemorialFinial)
}

export default definePrefab({
  lore: { stories: [
    'An unserem Nachbau des Kölner Doms arbeiteten zwei Brüder an je einem Turm. Ihre einzige gemeinsame Pause war der Abend, an dem ihre Gerüste zum ersten Mal auf gleicher Höhe standen.',
  ] },
  id: 'koelner-dom', name: 'Kölner Dom', family: 'cathedral', site: 'field', landmark: true,
  profile: { width: 9, length: 15, height: 34, groundProbeReach: 16, requiresAccess: true }, trimOffset: 0,
}, p => {
  const { width: w, length: l } = p
  civicHall(p, 8, stone, Block.BasaltBricks, Block.MarbleTiles)
  p.place(slateGable, [0, 0, 0], { width: w, length: l, eaves: 9, wall: stone })
  p.box(-4, 8, -l + 1, 4, 14, l - 1, Block.Air)
  for (const z of [-l, l]) p.box(-5, 9, z, 5, 14, z, stone)
  for (const side of [-1, 1]) {
    p.box(side * 5, 9, -l, side * 5, 14, l, stone)
    for (let z = -l + 4; z < l - 3; z += 5) {
      p.place(abbeyLancets, [side * w, 2, z], { panes, height: 6 }, 1)
      p.place(abbeyLancets, [side * 5, 10, z], { panes, height: 4 }, 1)
      p.box(side * (w + 1), 0, z + 2, side * (w + 1), 5, z + 2, stone)
      p.box(side * w, 6, z + 2, side * w, 9, z + 2, stone)
    }
    p.place(cathedralSpire, [side * (w - 3), 9, l - 3], undefined)
    for (let z = -l + 7; z <= l - 4; z += 3) {
      p.box(side * 2, 1, z, side * 4, 1, z, Block.WoodenSeat)
    }
  }
  p.place(slateGable, [0, 0, 0], { width: 5, length: l, eaves: 15, wall: stone })
  for (let z = -l + 3; z < l; z += 5) {
    p.place(arch, [0, 0, z], { halfWidth: 5, height: 8, material: stone })
    p.cell(-5, 4, z + 1, Block.CopperLantern)
    p.cell(5, 4, z + 1, Block.CopperLantern)
  }
  for (const z of [-l, l]) p.place(abbeyLancets, [0, 6, z], { panes, height: 8 })
  p.place(westPortal, [0, 0, l], 3)
  for (const side of [-1, 1]) {
    const x = side * (w - 3)
    p.place(westPortal, [x, 0, l], 2)
    for (const dx of [-3, 3]) {
      p.box(x + dx, 1, l + 1, x + dx, 9, l + 1, stone)
      p.cell(x + dx, 10, l + 1, Block.MemorialFinial)
    }
  }
  p.box(-2, 1, -l + 3, 2, 1, -l + 3, Block.MarbleFrieze)
  for (const x of [-2, 2]) p.cell(x, 2, -l + 3, Block.QuartzLantern)
  p.describe('Innenräume', 'Mittelschiff, Seitenschiffe und Chor mit Altar')
  for (let x = -w; x <= w; x++) {
    for (const z of [l + 1, l + 2]) p.post(x, 0, z, Block.SlateAshlar)
  }
  approach(p, l + 3)
})
