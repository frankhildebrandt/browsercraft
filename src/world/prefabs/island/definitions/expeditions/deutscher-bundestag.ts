import { Block } from '../../../../block-ids'
import { civicHall } from '../../parts/civic-hall'
import { domeCourse } from '../../parts/dome-roof'
import { approach } from '../../parts/regional/fittings'
import { terraceSteps } from '../../parts/terrace-steps'
import type { PrefabBuilder } from '../../prefab-builder'
import { definePrefab } from '../../prefab-design'

/** Glaze the dome between steel ribs, turning each pane along its nearest tangent. */
function glassDome(p: PrefabBuilder) {
  const radius = 8
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    const course = domeCourse(radius, 7, x, z)
    if (!course) continue
    const rib = x === 0 || z === 0 || Math.abs(x) === Math.abs(z)
    const glass = Block.IronWindow + (p.rotation + Number(Math.abs(x) > Math.abs(z))) % 2
    const [bottom, top] = course
    p.box(x, bottom, z, x, top, z, rib ? Block.IronCasement : glass)
  }
  p.box(-1, 0, 6, 1, 2, 8, Block.Air)
}

/** Arrange concentric seating arcs around the lectern, with a clear central aisle. */
function plenary(p: PrefabBuilder) {
  for (const radius of [4, 7, 10]) {
    for (let x = 2; x < radius; x++) {
      const z = -4 + Math.round(Math.sqrt(radius ** 2 - x ** 2))
      for (const side of [-1, 1]) p.cell(side * x, 1, z, Block.UpholsteredBench)
    }
  }
  p.cell(0, 1, -4, Block.ChartPlinth)
  p.box(-3, 1, -7, 3, 1, -7, Block.DiningTable)
  for (const x of [-3, 0, 3]) p.cell(x, 1, -8, Block.WoodenSeat)
}

export default definePrefab({
  lore: { stories: [
    'Unsere Modellbauerin legte den Grundriss des Reichstagsgebäudes auf den Dorfplatz. Die Kinder bestanden darauf, zuerst den Eingang zu bauen, damit die Leute zu ihrer eigenen Versammlung hineinkamen.',
  ] },
  id: 'deutscher-bundestag', name: 'Deutscher Bundestag (Reichstagsgebäude)', family: 'parliament', site: 'field', landmark: true,
  profile: { width: 15, length: 11, height: 16, groundProbeReach: 17, requiresAccess: true }, trimOffset: 0,
}, p => {
  const { width: w, length: l } = p
  civicHall(p, 7, Block.LimestoneAshlar, Block.MarbleFrieze, Block.BirchParquet)
  for (const side of [-1, 1]) {
    for (let x = -w + 3; x < w - 1; x += 3) {
      if (side > 0 && Math.abs(x) <= 2) continue
      p.box(x, 2, side * l, x + 1, 5, side * l, Block.IronWindow + p.rotation % 2)
    }
    for (let z = -l + 3; z < l - 1; z += 3) {
      p.box(side * w, 2, z, side * w, 5, z + 1, Block.IronWindow + (p.rotation + 1) % 2)
    }
    p.cell(side * 4, 4, l - 1, Block.QuartzLantern)
    p.cell(side * 4, 4, -l + 1, Block.QuartzLantern)
  }
  for (let x = -7; x <= 7; x++) for (let z = l + 1; z <= l + 3; z++) p.post(x, 0, z, Block.TravertineTile)
  for (const x of [-7, -4, -2, 2, 4, 7]) p.box(x, 1, l + 3, x, 6, l + 3, Block.GraniteColumn)
  for (let x = -7; x <= 7; x++) {
    p.box(x, 7, l + 1, x, 7 + Math.floor((7 - Math.abs(x)) / 2), l + 3, Block.MarbleFrieze)
  }
  plenary(p)
  p.box(-w, 8, -l, w, 8, l, Block.LimestoneAshlar)
  p.box(-2, 8, -2, 2, 8, 2, Block.Air)
  for (const side of [-1, 1]) {
    p.box(side * 3, 9, -3, side * 3, 9, 3, Block.IronFence)
    p.box(-3, 9, side * 3, 3, 9, side * 3, Block.IronFence)
    for (const z of [-l + 2, l - 2]) {
      const x = side * (w - 2)
      p.box(x - 2, 9, z - 2, x + 2, 11, z + 2, Block.SandstoneAshlar)
      p.box(x - 1, 12, z - 1, x + 1, 12, z + 1, Block.OxidizedCopper)
    }
  }
  p.place(glassDome, [0, 9, 0], undefined)
  p.place(terraceSteps, [w - 3, 0, 5], { width: 2, rise: 8, base: Block.LimestoneAshlar, stair: Block.StoneStairs })
  p.describe('Innenräume', 'Plenarsaal mit Rednerpult und Kuppelgalerie')
  approach(p, l + 4)
})
