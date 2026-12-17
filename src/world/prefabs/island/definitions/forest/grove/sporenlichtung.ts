import { Block, Item } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const spores = ['Taukappen', 'Leuchtend', 'Schleier'] as const
const spreads = ['Rand', 'Inseln', 'Eine Seite'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Item.Dewcaps, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
}

export default definePrefab({
  lore: { stories: [
    'Die Lichtung färbte einer Reisenden die Stiefel golden. Ihre Familie folgte den bunten Abdrücken und brachte ihr den vergessenen Proviant nach.',
  ] },
  id: 'grove-8', name: 'Sporenlichtung', family: 'grove', site: 'forest',
  profile: { width: 5, length: 5, height: 6, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const span = p.appearance('Hofmaß', spans)
  const spore = p.appearance('Sporen', spores)
  const spread = p.appearance('Streuung', spreads)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const patch = spore === 'Leuchtend' ? Block.GlowMoss : spore === 'Schleier' ? Block.VeilMushroom : Block.DewcapPatch

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 3 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, Block.SporeLoam)
  for (let z = -l + 1; z <= l - 1; z++) {
    const planted = spread === 'Rand' ? Math.abs(z) === l - 1 : z % 2 === 0
    if (!planted) continue
    for (const side of spread === 'Eine Seite' ? [2] : [-2, 2]) {
      p.post(side, 0, z, Block.SporeLoam)
      p.cell(side, 1, z, patch)
    }
  }
  for (let z = -l; z <= l; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (const x of [-3, 3]) {
    const z = x < 0 ? -1 : 1
    const height = x < 0 ? 4 : 3
    p.post(x, height - 1, z, Block.RootWicker)
    for (let dz = -2; dz <= 2; dz++) {
      const radius = Math.abs(dz) === 2 ? 1 : 2
      p.box(x - radius, height, z + dz, x + radius, height, z + dz, Block.SporeLoam)
    }
    p.box(x - 1, height + 1, z - 1, x + 1, height + 1, z + 1, Block.VioletTuff)
    p.cell(x, height + 2, z, patch)
    for (const dx of [-1, 1]) p.cell(x + dx, height + 1, z + 2, patch)
    p.cell(x, 2, z + 1, Block.ShelfFungus)
  }
  if (sealed) {
    for (const x of [-1, 1]) p.cell(x, 1, 0, Block.RootWicker)
    p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  }
  p.post(5, 0, 2, Block.SporeLoam)
  p.cell(5, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', spread === 'Eine Seite' ? 1 : 2)
  p.describePoint('Tür', 0, 1, 0)
  p.describePoint('Stand', 0, 1, -l)
  p.describePoint('Kisten', 1, 1, -l)
})
