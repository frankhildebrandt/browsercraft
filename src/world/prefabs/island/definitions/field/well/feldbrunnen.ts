import { Block, Item } from '../../../../../block-ids'
import { pairedSteps } from '../../../parts/entrance-steps'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { slateGable } from '../../../parts/slate-gable'
import { wellShaft } from '../../../parts/well-shaft'

const covers = ['Offener Brunnen', 'Schindeln', 'Ziegel'] as const
const keeps = ['Links', 'Rechts'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Block.RopeCoil, count: 1 },
    { id: Item.Rod, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
  ])
  p.cell(x + Math.sign(x), 1, z, Block.FreightCrate)
  p.cell(x + Math.sign(x), 2, z, Block.PaperLantern)
}

export default definePrefab({
  lore: { stories: [
    'Der Feldbrunnen war für die Ochsen gedacht. In der Dürre teilten Knechte und Tiere denselben Eimer. Zum Dank trieben die Bauern ihre müden Gespanne fortan langsamer heim.',
  ] },
  id: 'well-1', name: 'Feldbrunnen', family: 'well', residents: ['villager'], site: 'field',
  profile: { width: 7, length: 6, height: 8, groundProbeReach: 11, maxGroundRelief: 6, minimumDryRise: 8, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const cover = p.appearance('Überdachung', covers)
  const width = p.appearance('Schachtweite', [1, 3])
  const depth = p.appearance('Schachttiefe', [3, 4, 5])
  const rounded = p.appearance('Brunnenfassung', ['Eckig', 'Abgerundet']) === 'Abgerundet'
  const keep = p.appearance('Schöpfseite', keeps)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const side = keep === 'Links' ? -1 : 1
  const { palette: { stone, trim, beam } } = p
  const outer = (width + 1) / 2
  const wellX = side * (outer + 2)
  const outerZ = p.length
  const doorX = side * (outer + 1)
  const doorZ = 3
  const chestX = doorX
  const chestZ = 4

  p.foundation(p.width, outerZ, stone)
  p.box(1 - p.width, 0, 1 - outerZ, p.width - 1, 0, outerZ - 1, Block.GardenPaving)
  p.box(1 - p.width, 1, 1 - outerZ, p.width - 1, 3, outerZ - 1, Block.Air)
  p.place(wellShaft, [wellX, 0, 0], { width, depth, stone, rim: trim, rounded })
  if (cover !== 'Offener Brunnen') {
    for (const x of [wellX - outer, wellX + outer]) p.box(x, 2, 0, x, 4, 0, beam)
    p.place(slateGable, [wellX, 0, 0], {
      width: outer, length: 1, eaves: 5, wall: beam,
      tile: cover === 'Ziegel' ? Block.ClayRoof : Block.SlateRoof,
    })
  } else {
    for (const x of [wellX - outer - 1, wellX + outer + 1]) p.post(x, 4, 0, beam)
    p.box(wellX - outer - 1, 4, 0, wellX + outer + 1, 4, 0, beam)
    p.cell(wellX, 4, 0, Block.BrassPanel)
  }
  p.cell(wellX, 5, 0, Block.PaperLantern)
  p.cell(-side * 2, 1, 2, Block.WoodenSeat)
  p.cell(-side * 2, 1, 3, Block.CeramicJug)
  for (let z = 0; z <= outerZ; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (let x = side; x !== doorX; x += side) p.box(x, 1, doorZ, x, 2, doorZ, Block.Air)
  if (sealed) p.cell(doorX, 1, doorZ, Block.OakGate + (p.rotation + 1) % 2)
  else p.box(doorX, 1, doorZ, doorX, 2, doorZ, Block.Air)
  p.cell(1, 1, 2, Block.GlowMoss)
  furnishCache(p, chestX, chestZ)
  p.workspot('water', wellX, outer + 1, [wellX, 0], 1)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', outerZ)
  p.describe('BrunnenX', wellX)
  p.describe('Räume', cover === 'Offener Brunnen' ? 1 : 2)
  p.describePoint('Tür', doorX, 1, doorZ)
  p.describePoint('Stand', doorX, 1, doorZ)
  p.describePoint('Kisten', chestX, 1, chestZ)
  p.place(pairedSteps, [0, 0, outerZ], { footing: stone, tread: Block.StoneStairs, reach: 10 })
})
