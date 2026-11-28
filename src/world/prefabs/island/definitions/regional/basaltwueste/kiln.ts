import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { entranceSteps } from '../../../parts/entrance-steps'
import { glassFurnace, inspectionTrough } from '../../../parts/glassworks/hearth'
import { glassWorkshop, type Glasswork } from '../../../parts/glassworks/workshop'
import { masonryWall } from '../../../parts/masonry-wall'
import { slateGable } from '../../../parts/slate-gable'

export default defineRegionalSite({
  id: 'basaltwueste-kiln', biome: 'basaltwueste', name: 'Glaswerk der Basaltwüste', site: 'field',
  lore: { stories: [
    'Die Kanten passen noch aufeinander. Mein Bruder hat einen Kohleabrieb von der anderen Hälfte mitgebracht.',
  ] },
  profile: { width: 9, length: 9, height: 14, groundProbeReach: 12, maxGroundRelief: 9 }, furnishing: Block.FreightCrate,
}, (p, { accent }) => {
  const { width: w, length: l } = p
  const halls = p.appearance('Werkstätten', [3, 4, 5])
  const layout = p.appearance('Werksplan', ['Spiegelhöfe', 'Westflügel', 'Ostflügel'])
  const height = p.appearance('Schlothöhe', [10, 12, 14])
  const glass = p.appearance('Sichtglas', ['Klarglas', 'Kupferglas']) === 'Klarglas' ? Block.ClearBasaltWindow : Block.CopperBasaltWindow
  const old = p.appearance('Baualter', ['Alte Glashütte', 'Jüngeres Schmelzwerk']) === 'Alte Glashütte'
  const worn = p.appearance('Erhaltungszustand', ['Gepflegt', 'Rauchverwittert', 'Aufgebrochen'])
  const width = p.appearance('Feuerkammerbreite', [1, 2])
  const finish = old ? Block.TuffBricks : Block.GraphiteClinker
  const gate = 4 - l
  const wall = { halfSpan: l - 1, height: 6, stone: finish, plinth: Block.BasaltBricks, cornice: Block.SlagBrick }
  p.foundation(w, l, Block.BasaltBricks, -1)
  p.box(-w, 0, -l, w, 0, l, Block.BasaltBricks)
  p.box(-4, 1, -l + 1, 4, 6, l - 1, Block.Air)
  p.box(-2, 0, 6, 2, 0, l, Block.CutStone)
  p.box(-3, 0, l - 1, 3, 0, l - 1, accent)
  for (const x of [-3, 3]) p.box(x, 0, gate, x, 0, 5, Block.CutStone)
  for (const side of [-1, 1]) {
    p.place(masonryWall, [side * 4, 1, 0], wall, 1)
    for (let z = -l + 4; z <= l - 2; z += 3) {
      p.box(side * 4, 3, z, side * 4, 4, z, glass + (p.rotation + 1) % 2)
      p.box(side * 4, 1, z + 1, side * 4, 5, z + 1, Block.BasaltColumn)
      if (worn !== 'Gepflegt') p.cell(side * 4, 1, z, Block.SlagBrick)
    }
  }
  p.place(masonryWall, [0, 1, -l], { ...wall, halfSpan: 4 })
  p.place(masonryWall, [0, 1, l], { ...wall, halfSpan: 4 })
  p.box(-1, 1, l, 1, 3, l, Block.Air)
  p.box(-2, 4, l, 2, 5, l, glass + p.rotation % 2)
  p.place(slateGable, [0, 0, 0], { width: 4, length: l, eaves: 7, wall: finish,
    underlay: Block.BasaltBricks, tile: old ? Block.BasaltRoof : Block.SlateRoof, breach: worn === 'Aufgebrochen' })
  p.place(glassFurnace, [-2, 0, -l + 1], { height, old })
  p.place(glassFurnace, [2, 0, -l + (layout === 'Spiegelhöfe' ? 1 : 2)], { height: height - 2, old })
  p.place(inspectionTrough, [0, 0, 0], { gate, width, glass })
  for (const z of [gate + 2, 2, l - 1]) {
    p.box(-4, 5, z, 4, 5, z, Block.IronCasement)
    for (const x of [-2, 2]) {
      p.cell(x, 4, z, Block.IronFence)
      p.cell(x, 3, z, Block.CopperLantern)
    }
  }

  const bank = layout === 'Ostflügel' ? 1 : -1
  const near = l - 3, far = -1
  const lots = layout === 'Spiegelhöfe' ? [[-1, near], [1, near], [-1, far], [1, far]]
    : [[bank, far], [bank, near], [-bank, far], [-bank, near]]
  const roles: readonly Glasswork[] = ['raw', 'cooling', 'frames', 'archives']
  for (const [i, [side, z]] of lots.slice(0, halls - 1).entries()) {
    const x = side * (w - 2)
    p.box(side * 4, 0, z - 1, x, 0, z + 1, Block.CutStone)
    p.box(side * 4, 1, z - 1, side * 4, 3, z + 1, Block.Air)
    p.place(glassWorkshop, [x, 0, z], { use: roles[i], glass, finish, worn: worn !== 'Gepflegt',
      batch: 4 + Math.floor(p.roll(902, x, z) * 5) }, side < 0 ? 3 : 1)
  }
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
})
