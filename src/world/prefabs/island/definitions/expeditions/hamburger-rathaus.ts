import { Block } from '../../../../block-ids'
import { civicHall } from '../../parts/civic-hall'
import { approach } from '../../parts/regional/fittings'
import { slateGable } from '../../parts/slate-gable'
import type { PrefabBuilder } from '../../prefab-builder'
import { definePrefab } from '../../prefab-design'

/** Frame a light dial in the tower masonry and set its two contrasting clock hands. */
function clockFace(p: PrefabBuilder) {
  p.box(-1, 0, 3, 1, 4, 3, Block.IvoryTile)
  p.box(-2, 1, 3, 2, 3, 3, Block.IvoryTile)
  p.box(0, 2, 3, 0, 4, 3, Block.PolishedObsidian)
  p.cell(1, 2, 3, Block.PolishedObsidian)
}

function clockTower(p: PrefabBuilder) {
  p.box(-3, 0, -3, 3, 10, 3, Block.SandstoneAshlar)
  for (const turn of [0, 1, 2, 3] as const) p.place(clockFace, [0, 5, 0], undefined, turn)
  p.box(-3, 11, -3, 3, 11, 3, Block.OxidizedCopper)
  for (const x of [-2, 2]) for (const z of [-2, 2]) p.box(x, 12, z, x, 15, z, Block.OxidizedCopper)
  p.box(-3, 16, -3, 3, 16, 3, Block.OxidizedCopper)
  for (let r = 2; r >= 0; r--) {
    const y = 17 + 2 * (2 - r)
    p.box(-r, y, -r, r, y + 1, r, Block.OxidizedCopper)
  }
  p.cell(0, 23, 0, Block.GoldFiligree)
}

export default definePrefab({
  lore: { stories: [
    'Für das Abbild des Hamburger Rathauses fehlte uns ein Maß für den Turm. Die Zeichnerin verglich die Schatten auf zwei alten Ansichten. Der Turm wuchs, und sie bekam endlich einen eigenen Zeichentisch.',
    'Hier warteten die Familien auf die Boote. Meine Mutter konnte ihren Vater schon am ungleichen Schlag seiner Ruder erkennen.',
  ] },
  id: 'hamburger-rathaus', name: 'Hamburger Rathaus', family: 'town-hall', site: 'shore', landmark: true,
  profile: { width: 15, length: 7, height: 30, groundProbeReach: 16, faceWater: true, requiresAccess: true }, trimOffset: 0,
}, p => {
  const { width: w, length: l } = p
  civicHall(p, 7, Block.SandstoneAshlar, Block.MarbleFrieze, Block.OakParquet)
  p.place(slateGable, [0, 0, 0], { width: l, length: w, eaves: 8, wall: Block.SandstoneAshlar,
    tile: Block.CopperRoof, flatCourse: Block.OxidizedCopper, underlay: Block.OxidizedCopper }, 1)
  for (const side of [-1, 1]) {
    for (let bay = 4; bay < w - 1; bay += 3) {
      const x = side * bay
      for (const z of [-l, l]) {
        p.box(x, 2, z, x + side, 4, z, Block.CopperWindow + p.rotation % 2)
        p.cell(x, 6, z, Block.StuccoRosette)
      }
      p.cell(x, 8, l, Block.CarvedKeystone)
    }
    const gable = side * (w - 3)
    for (let dx = -2; dx <= 2; dx++) {
      p.box(gable + dx, 7, l - 2, gable + dx, 10 - Math.abs(dx), l, Block.SandstoneAshlar)
      p.cell(gable + dx, 11 - Math.abs(dx), l, Block.StuccoCornice)
    }
    p.box(gable, 8, l, gable, 9, l, Block.CopperWindow + p.rotation % 2)
    for (const z of [-3, 0, 3]) p.box(side * w, 2, z, side * w, 5, z, Block.CopperWindow + (p.rotation + 1) % 2)
    p.box(side * 5, 1, -l + 1, side * 5, 7, l - 1, Block.WoodPaneling)
    p.box(side * 5, 1, -1, side * 5, 4, 1, Block.Air)
    p.box(side * 2, 1, l - 2, side * 2, 6, l - 2, Block.GraniteColumn)
    p.cell(side * 2, 5, l - 3, Block.CopperLantern)
  }
  for (const z of [-3, 0, 3]) {
    p.box(-w + 1, 1, z, -w + 2, 3, z, Block.Bookcase)
    p.cell(-9, 1, z, Block.DiningTable)
    p.cell(12, 1, z, Block.UpholsteredBench)
    p.cell(8, 1, z, Block.UpholsteredBench)
  }
  p.box(10, 1, -4, 10, 1, 4, Block.DiningTable)
  p.place(clockTower, [0, 7, l - 2], undefined)
  p.describe('Innenräume', 'Eingangshalle, Ratsarchiv und Ratssaal')
  approach(p, l + 1)
})
