import { Block, Item } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const radii = [2, 3, 4] as const
const forms = ['Einfach', 'Doppelt', 'Lücke'] as const
const fungi = ['Regale', 'Schleier', 'Gemischt'] as const
const soils = ['Moos', 'Lehm', 'Leuchtend'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Item.Dewcaps, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
}

export default definePrefab({
  lore: { stories: [
    'Mitten im Ring ging ein Kind schlafen, weil die Pilze so ordentlich Wache standen. Seine Mutter fand es im Morgentau. Einen Pilz ließ sie beim Abendessen eigens stehen.',
  ] },
  id: 'grove-4', name: 'Pilzring', family: 'grove', site: 'forest',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const radius = p.appearance('Ringmaß', radii)
  const form = p.appearance('Ring', forms)
  const caps = p.appearance('Pilze', fungi)
  const soil = p.appearance('Boden', soils)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const floor = soil === 'Lehm' ? Block.SpringLoam : Block.MossCobble
  const capAt = (x: number) => caps === 'Regale' ? Block.ShelfFungus
    : caps === 'Schleier' ? Block.VeilMushroom
      : x > 0 ? Block.VeilMushroom : Block.ShelfFungus

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: radius, center: () => 0,
    supported: z => Math.abs(z) === radius || z % 2 === 0, rails: [], weathered: false,
  })
  for (let z = -radius; z <= radius; z++) for (let x = -radius; x <= radius; x++) {
    if (Math.abs(x) <= 1) p.cell(x, 0, z, floor)
    const reach = Math.max(Math.abs(x), Math.abs(z))
    const outer = reach === radius && x !== 0
    const inner = form === 'Doppelt' && reach === radius - 1 && x !== 0
    if (!outer && !inner) continue
    if (form === 'Lücke' && x === radius) continue
    if (x === 1 && z === -radius) continue
    const corner = soil === 'Leuchtend' && Math.abs(x) === radius && Math.abs(z) === radius
    p.cell(x, 0, z, floor)
    p.cell(x, 1, z, corner ? Block.GlowMoss : capAt(x))
  }
  for (let z = -radius; z <= radius; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.post(5, 0, 2, floor)
  p.cell(5, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, -radius)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', radius)
  p.describe('Räume', form === 'Doppelt' ? 2 : 1)
  p.describePoint('Tür', 0, 1, 0)
  p.describePoint('Stand', 0, 1, -radius)
  p.describePoint('Kisten', 1, 1, -radius)
})
