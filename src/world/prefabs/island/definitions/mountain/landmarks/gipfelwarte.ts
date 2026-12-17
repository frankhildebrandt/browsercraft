import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { entranceSteps } from '../../../parts/entrance-steps'
import { hillsideFooting } from '../../../parts/hillside-footing'
import { observatoryExhibit, type ExhibitUse } from '../../../parts/summit-observatory/exhibit'
import { observationRotunda } from '../../../parts/summit-observatory/rotunda'
import { terraceSteps } from '../../../parts/terrace-steps'

const directions = { Südbogen: 0, Westbogen: 1, Ostbogen: 3 } as const
const panes = { Blaugrün: Block.TealAbbeyWindow, Rauchviolett: Block.VioletAbbeyWindow, Klar: Block.ClearBasaltWindow }
const uses: readonly ExhibitUse[] = ['charts', 'minerals', 'instruments', 'rest']

export default definePrefab({
  lore: { stories: [
    'Die Himmelskuppel klemmte im ersten Frost. Der Wächter kroch hinaus und zeichnete die Sterne auf Schnee. Am Morgen kopierten die Kinder seine Karte, bevor die Sonne sie löschte.',
  ] },
  id: 'landmark-gipfelwarte', name: 'Gipfelwarte mit Himmelskuppel', site: 'mountain',
  family: 'mountain-landmark', landmark: true, trimOffset: 0,
  profile: { width: 11, length: 11, height: 14, groundProbeReach: 15, maxGroundRelief: 18, faceUphill: true } }, p => {
  const radius = p.appearance('Kuppelradius', [5, 6, 7])
  const count = p.appearance('Fachräume', [2, 3, 4])
  const layout = p.appearance('Flügelplan', ['Mittelgang', 'Westflügel', 'Ostflügel'])
  const opening = directions[p.appearance('Kuppelspalt', ['Südbogen', 'Westbogen', 'Ostbogen'])]
  const stair = p.appearance('Treppenachse', [-1, 0])
  const worn = p.appearance('Erhaltungszustand', ['Gepflegt', 'Verwittert']) === 'Verwittert'
  const old = p.appearance('Baualter', ['Alte Kupferwarte', 'Jüngere Schieferwarte']) === 'Alte Kupferwarte'
  const glass = panes[p.appearance('Verglasung', ['Blaugrün', 'Rauchviolett', 'Klar'])]
  const wall = old ? Block.GraniteAshlar : Block.SlateAshlar
  const trim = old ? Block.TravertineTile : Block.SlateMosaic
  const tile = old ? Block.CopperPanel : Block.BlueSlate
  const { width: w, length: l } = p
  const center = 6 - l, entry = center + radius

  hillsideFooting(p, w, l + 1, wall)
  p.box(-w, 0, -l - 1, w, 0, l, wall)
  p.box(-w, 1, -l - 1, w, 4, l, Block.Air)
  p.box(-1, 0, entry + 1, 1, 0, l, trim)
  p.box(-5, 0, 6, 5, 0, 7, Block.TravertineTile)
  p.place(observationRotunda, [0, 3, center], { radius, opening, wall, roof: tile, pane: glass,
    weathered: (x, z) => worn && p.roll(83, x, z) < .24 })
  p.place(terraceSteps, [stair, 0, entry + 4], { rise: 3, width: 2, base: wall, stair: Block.SlateAshlarStairs })
  for (const side of [-1, 1]) {
    p.box(side * 3, 1, entry + 2, side * 3, 2, entry + 2, trim)
    p.cell(side * 3, 3, entry + 2, Block.QuartzLantern)
    p.box(side * 4, 1, l, side * w, 1, l, Block.IronFence)
    p.cell(side * 3, 1, l - 1, Block.GraniteColumn)
    p.lantern(side * 3, 2, l - 1)
  }
  const primary = layout === 'Ostflügel' ? 1 : -1
  const bays = layout === 'Mittelgang' ? [[primary, 9], [-primary, 9], [primary, 3], [-primary, 3]]
    : [[primary, 3], [primary, 9], [-primary, 3], [-primary, 9]]
  for (const [i, [side, z]] of bays.slice(0, count).entries()) {
    p.place(observatoryExhibit, [side * 9, 0, z], { use: uses[i], wall, trim, pane: glass, roof: tile,
      weathered: worn && p.roll(87, side, z) > .28 }, side < 0 ? 3 : 1)
  }
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
  p.describe('Grundriss', `${p.maxX - p.minX + 1} × ${p.maxZ - p.minZ + 1} Blöcke`)
})
