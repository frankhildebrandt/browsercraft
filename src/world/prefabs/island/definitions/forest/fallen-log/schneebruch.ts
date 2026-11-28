import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const breaks = ['Hoher Stumpen', 'Schräger Bruch', 'Krone abgerissen'] as const
const covers = ['Dünn', 'Verweht', 'Vereist'] as const
const keeps = ['Links', 'Rechts'] as const

/** Stack the snow-break cache so later winter finds can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Item.SnowLichen, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'Unter dem Schneebruch fand ein Wanderer einen grünen Zweig mitten im Weiß. Er grub weiter und holte seinen untergestellten Schlitten heil hervor.',
  ] },
  id: 'fallen-log-7', name: 'Schneebruch', family: 'fallen-log', site: 'forest',
  profile: { width: 5, length: 5, height: 6, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 6,
}, p => {
  const span = p.appearance('Stammlänge', spans)
  const snap = p.appearance('Bruch', breaks)
  const cover = p.appearance('Schnee', covers)
  const side = p.appearance('Bruchseite', keeps) === 'Links' ? -1 : 1
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const bark = Block.Deadwood + p.rotation % 2
  const cap = cover === 'Vereist' ? Block.Ice : Block.Snow
  const stubX = side * 2
  const stubTop = snap === 'Hoher Stumpen' ? 4 : snap === 'Schräger Bruch' ? 2 : 1

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 3 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, bark)
  for (let y = 0; y <= stubTop; y++) p.cell(stubX, y, 1 - l, bark)
  p.cell(stubX, stubTop + 1, 1 - l, cap)
  if (snap === 'Schräger Bruch') p.cell(side, 1, 2 - l, bark)
  if (snap === 'Krone abgerissen') for (const x of [-2, 2]) {
    p.cell(x, 0, l, bark)
    p.cell(x, 1, l, cap)
  }
  if (cover === 'Verweht') for (let z = 1 - l; z < l; z += 2) p.cell(-side, 1, z, cap)
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.cell(3, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('StumpenX', stubX)
  p.describe('Räume', snap === 'Hoher Stumpen' ? 1 : 2)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', 0)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', -l)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', -l)
})
