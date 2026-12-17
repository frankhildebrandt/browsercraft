import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { entranceSteps } from '../../parts/entrance-steps'
import { hillsideFooting } from '../../parts/hillside-footing'
import { terraceSteps } from '../../parts/terrace-steps'
import { terraceBath } from '../../parts/terrace-villa/court'
import { terraceRoom, type InnRoom } from '../../parts/terrace-villa/room'

export default definePrefab({
  lore: { stories: [
    'Die Wirtin bot in der Herberge ein Bett für jedes Stück Mauer, das ein Wanderer wieder aufsetzte. Nach einem Regenwinter war die Terrasse fertig und die Wirtin kannte zwanzig neue Lieder.',
  ] },
  id: 'expedition-terrace-villa', residents: ['innkeeper'], name: 'Terrassenherberge', site: 'field', family: 'expedition-villa',
  profile: { width: 9, length: 11, height: 16, groundProbeReach: 14, maxGroundRelief: 10 }, trimOffset: 0, landmark: true }, p => {
  const { width: w, length: l } = p
  const levels = p.appearance('Terrassen', [2, 3, 4]), last = levels - 1
  const rise = p.appearance('Stufen je Terrasse', [2, 3])
  const layout = p.appearance('Herbergsplan', ['Mittelachse', 'Westkehren', 'Ostkehren'])
  const rooms = p.appearance('Herbergsräume', [levels + 1, levels + 2, Math.min(levels * 2, levels + 3)])
  const age = p.appearance('Baualter', ['Alter Kalkhof', 'Jüngere Holzloggia'])
  const condition = p.appearance('Erhaltungszustand', ['Gepflegt', 'Moosfugen', 'Offene Lauben'])
  const glass = p.appearance('Teegartenglas', ['Seegrün', 'Bernstein']) === 'Seegrün' ? Block.TealAbbeyWindow : Block.AmberAbbeyWindow
  const herb = p.appearance('Hofkräuter', ['Mondkelche', 'Glühmoos']) === 'Mondkelche' ? Block.Moonbell : Block.GlowMoss
  const teaSide = p.appearance('Teesaal', [-1, 1])
  const halfPool = p.appearance('Beckenweite', [1, 2])
  const stone = age === 'Alter Kalkhof' ? Block.TideLimestone : Block.LimestoneAshlar
  const roofTile = age === 'Alter Kalkhof' ? Block.SlateAshlar : Block.CedarBoards
  const front = (row: number) => l - 5 * row
  hillsideFooting(p, w, l, stone)
  for (let row = 0; row < levels; row++) {
    const y = row * rise, z = front(row), back = z - (row === last ? 7 : 4)
    p.box(-w, 0, back, w, y, z, stone)
    p.box(-w + 1, y, back, w - 1, y, z, Block.Moss)
    p.box(-3, y, back, 3, y, z, Block.GardenPaving)
    p.box(-w + 1, y + 1, back, w - 1, y + 3, z, Block.Air)
    if (row > 0) p.box(-w, y - 1, z, w, y - 1, z, Block.GreenCeramic)
    for (const side of [-1, 1]) {
      const edge = side * w
      p.box(side * w, y + 1, back, side * w, y + 1, z, Block.StoneFence)
      if (row > 0) {
        p.box(edge, y - 1, back, edge, y - 1, z, Block.GreenCeramic)
        p.post(edge + side, y - 1, z - 1, Block.TideLimestone)
        p.cell(edge + side, y, z - 1, Block.StonePlanter)
        p.cell(edge + side, y + 1, z - 1, herb)
      }
      p.cell(side * 4, y + 1, z - 1, Block.ClayPlanter)
      p.cell(side * 4, y + 2, z - 1, herb)
    }
    if (condition === 'Moosfugen') for (const x of [-w, w]) p.cell(x, y, z, Block.MossedAshlar)
  }

  for (let row = 1; row <= last; row++) {
    const lane = layout === 'Mittelachse' ? 0 : (row % 2 ? -2 : 2) * (layout === 'Westkehren' ? 1 : -1)
    const z = front(row)
    p.place(terraceSteps, [lane, (row - 1) * rise, z + rise], { rise, width: 2, base: stone, stair: Block.LimestoneStairs })
  }

  const lots = [[0, teaSide], [last, -teaSide]]
  for (let row = 0; row <= last; row++) for (const side of [teaSide, -teaSide]) {
    if ((row === 0 && side === teaSide) || (row === last && side === -teaSide)) continue
    lots.push([row, side])
  }
  const uses: readonly InnRoom[] = ['tea', 'greenhouse', 'guest', 'lounge', 'supplies', 'guest', 'lounge']
  for (const [i, [row, side]] of lots.slice(0, rooms).entries()) {
    const y = row * rise, z = front(row) - 2, x = side * (w - 3)
    p.box(side * 3, y, z, x, y, z, Block.GardenPaving)
    p.place(terraceRoom, [x, y, z], { use: uses[i], glass, stone, roofTile, mossed: condition !== 'Gepflegt', herb }, side < 0 ? 3 : 1)
    if (condition !== 'Offene Lauben') p.box(side * 3, y + 4, z, x - side * 2, y + 4, z, Block.WindCloth)
  }
  p.place(terraceBath, [0, last * rise, front(last) - 6], { halfPool, mossed: condition !== 'Gepflegt' })
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
})
