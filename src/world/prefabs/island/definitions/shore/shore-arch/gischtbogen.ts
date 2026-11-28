import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { arch } from '../../../parts/arch'
import { definePrefab } from '../../../prefab-design'

const depths = [1, 2, 3] as const
const stones = ['Granit', 'Basalt', 'Holz'] as const

/** Arch rows along the passage. One, two, or three. */
export function archRows(count: typeof depths[number]) {
  if (count === 1) return [0]
  if (count === 2) return [-1, 1]
  return [-2, 0, 2]
}

export function archMaterial(name: typeof stones[number]) {
  if (name === 'Basalt') return Block.BasaltBricks
  if (name === 'Holz') return Block.Log
  return Block.GraniteAshlar
}

export default definePrefab({
  lore: { stories: [
    'Die Gischt prallte im Bogen so fein auf, dass die Fischer hier ihr zähes Segeltuch weichten. Einmal hing versehentlich das Festkleid der Wirtin mit dabei. Es wurde erstaunlich weich.',
  ] },
  id: 'shore-arch-3', name: 'Gischtbogen', family: 'shore-arch', site: 'shore',
  profile: { width: 5, length: 7, height: 6, groundProbeReach: 8, maxGroundRelief: 6,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Bögen', depths)
  const rock = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const material = archMaterial(rock)
  const rows = archRows(count)
  p.foundation(2, 3, p.palette.stone, -1)
  p.box(-2, 0, -2, 2, 0, 3, Block.SlateAshlar)
  p.box(-2, 1, -2, 2, 5, 3, Block.Air)
  for (const z of rows) p.place(arch, [0, 0, z], { halfWidth: 2, height: 4, material })
  p.box(0, 1, -2, 0, 3, 3, Block.Air)
  p.cell(-2, 3, 0, Block.GlowMoss)
  p.cell(2, 4, 0, Block.QuartzLantern)
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  approach(p, 3)
  p.treasure(1, 1, 1, [
    { id: Item.BrinePearl, count: count },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 1, Block.FreightCrate)

  p.describe('Hofbreite', 5)
  p.describe('Hoflänge', 5)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', 0)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 1)
  p.describe('MoosX', -2)
  p.describe('MoosY', 3)
  p.describe('MoosZ', 0)
})
