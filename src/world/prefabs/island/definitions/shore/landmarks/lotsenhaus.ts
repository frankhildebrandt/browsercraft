import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { lanternTower } from '../../../parts/signal-station/lantern-tower'
import { keepersQuarters, landwardSteps } from '../../../parts/signal-station/quarters'

export default definePrefab({ id: 'landmark-lotsenhaus', lore: { stories: [
  'Beim Küstenfeuer hielt einst eine Lotsin mit ihrem Spiegel das Licht in Gang, während unten die Lampe repariert wurde. Drei Boote fanden heim.',
] }, residents: ['warden'], name: 'Lotsenhaus und Küstenfeuer', site: 'shore', family: 'shore-landmark',
  landmark: true, trimOffset: 0, profile: { width: 9, length: 7, height: 16, groundProbeReach: 11,
    faceWater: 'coast', waterBody: 'ocean' } }, p => {
  const tower = p.appearance('Turmachse', [-5, 5])
  const floors = p.appearance('Turmgeschosse', [2, 3, 4])
  const rooms = p.appearance('Wachträume', [2, 3])
  const age = p.appearance('Baualter', ['Jüngere Lotsenwache', 'Alter Wachtturm'])
  const weathered = p.appearance('Erhaltungszustand', ['Gepflegt', 'Salzverkrustet']) === 'Salzverkrustet'
  const active = p.appearance('Signal bei Entdeckung', ['An', 'Aus']) === 'An'
  const { length: l, palette: { stone, trim } } = p
  const crown = age === 'Jüngere Lotsenwache' ? Block.QuartzPillar : Block.OxidizedCopper
  const tile = weathered ? Block.SlateRoof : Block.CopperRoof

  for (const x of [-5, 5]) p.place((p, { stone }: { stone: number }) => {
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) p.post(x, -1, z, stone)
  }, [x, 0, -1], { stone })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.post(x, 0, z, Block.SlateAshlar)
  for (let x = -8; x <= 8; x++) for (let z = 4; z <= l - 1; z++) p.post(x, 0, z, trim)
  p.box(-8, 1, l - 1, 8, 1, l - 1, Block.StoneFence)
  for (const x of [-7, -3, 3, 7]) {
    p.cell(x, 1, l - 1, Block.GraniteColumn)
    p.cell(x, 2, l - 1, Block.CopperLantern)
  }

  p.place(lanternTower, [tower, 0, -1], { floors, crown, active, weathered })
  p.place(keepersQuarters, [-tower, 0, -1], { rooms, weathered, tile, loot: [
    { id: Item.CopperIngot, count: 2 + Math.floor(p.roll(257) * 4) }, { id: Block.CoastLens, count: 1 },
  ] })
  p.place(landwardSteps, [0, 0, 0], { run: l + 1 }, 2)
  p.workspot('watch', 0, l - 2, [0, l + 2], 1)
  p.describe('Signalhöhe', floors * 4 + 2)
})
