import { Block, Item } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const forms = ['Knie', 'Bogen', 'Korb'] as const
const soils = ['Wurzeltorf', 'Lehm', 'Moos'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Item.ThornPear, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
}

export default definePrefab({
  lore: { stories: [
    'Ein Hirt legte sein Ohr an die hohlen Wurzeln und hörte den Bach. Er grub daneben und fand Wasser, lange bevor seine durstige Herde den Waldweg erreichte.',
  ] },
  id: 'grove-2', name: 'Wurzelhain', family: 'grove', site: 'forest',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const span = p.appearance('Hainlänge', spans)
  const form = p.appearance('Wuchs', forms)
  const soil = p.appearance('Boden', soils)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const floor = soil === 'Lehm' ? Block.SpringLoam : soil === 'Moos' ? Block.MossCobble : Block.RootLoam

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 3 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, floor)
  for (let z = -l; z <= l; z++) {
    if (z % 2 !== 0) continue
    if (form === 'Korb') {
      for (const side of [-1, 1]) {
        p.cell(side * 2, 0, z, Block.RootWicker)
        p.cell(side * 2, 1, z, Block.RootWicker)
        p.cell(side * 3, 1, z, Block.RootWicker)
        if (z % 4 === 0) p.cell(side * 2, 2, z, Block.RootWicker)
      }
      continue
    }
    for (const side of [-2, 2]) for (let y = 0; y <= 2; y++) p.cell(side, y, z, Block.RootWicker)
    if (form === 'Bogen') for (let x = -2; x <= 2; x++) p.cell(x, 3, z, Block.RootWicker)
  }
  for (let z = -l; z <= l; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.post(5, 0, 2, floor)
  p.cell(5, 1, 2, Block.GlowMoss)
  p.post(4, 0, 0, floor)
  p.cell(4, 1, 0, Block.RootTotem)
  furnishCache(p, 1, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', form === 'Bogen' ? 1 : 2)
  p.describePoint('Tür', 0, 1, 0)
  p.describePoint('Stand', 0, 1, -l)
  p.describePoint('Kisten', 1, 1, -l)
})
