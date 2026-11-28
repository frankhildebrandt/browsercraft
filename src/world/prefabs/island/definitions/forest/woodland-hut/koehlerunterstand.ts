import { Block, Item } from '../../../../../block-ids'
import { ellipse } from '../../../ellipse'
import { charcoalClamp } from '../../../parts/charcoal-clamp'
import { entranceSteps } from '../../../parts/entrance-steps'
import { woodlandWorkShelter } from '../../../parts/woodland-work-shelter'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Der Köhler markierte an der Decke jeden rauchfreien Abend. Als sein Lehrling den Abzug verbesserte, ging ihm in einem einzigen Winter der Platz zum Zählen aus.',
  ] },
  id: 'woodland-hut-4', name: 'Köhlerunterstand', family: 'woodland-hut', residents: ['forester'], site: 'forest',
  profile: { width: 6, length: 5, height: 5, groundProbeReach: 8, maxGroundRelief: 6 }, trimOffset: 3,
}, p => {
  const side = p.appearance('Unterstandseite', ['West', 'Ost']) === 'West' ? -1 : 1
  const count = p.appearance('Meiler', [1, 2])
  const condition = p.appearance('Meilerzustand', ['Abgedeckt', 'Ausgeräumt', 'Aufgegeben'])
  const gabled = p.appearance('Dachform', ['Pultdach', 'Giebeldach']) === 'Giebeldach'
  const { width: w, length: l, palette: { wood, stone, beam } } = p

  ellipse(w, l, (x, z) => p.post(x, 0, z, Math.abs(x) < 2 ? stone : Block.DarkSoil))
  p.place(woodlandWorkShelter, [side * 3, 0, -1], { width: 2, length: 2, roofTile: wood, gabled, side, walls: 'screened' })
  p.place(charcoalClamp, [-side * 3, 0, -2], { radius: 2, condition })
  if (count === 2) p.place(charcoalClamp, [-side * 3, 0, 3], { radius: 1, condition: condition === 'Abgedeckt' ? 'Ausgeräumt' : condition })
  p.treasure(side * 4, 1, -2, [{ id: Block.Coal, count: 3 + count }, { id: Block.Flint, count: 2 }, { id: Item.Rod, count: 3 }])
  p.cell(side * 2, 1, -2, Block.Bench)
  p.lantern(side * 4, 2, -2)
  p.post(side * 3, 0, 4, stone)
  p.cell(side * 3, 1, 4, Block.Campfire)
  p.box(side * 5, 1, 1, side * 5, 1, 3, beam)
  p.box(-1, 0, l, 0, 0, l, stone)
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
})
