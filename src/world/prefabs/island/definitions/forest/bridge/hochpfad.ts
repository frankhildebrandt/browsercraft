import { Block } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const heights = ['Niedrig', 'Hoch', 'Krone'] as const
const widths = ['Schmal', 'Breit'] as const
const floors = ['Farne', 'Wurzeln', 'Offen'] as const
const rails = ['Beidseitig', 'Einseitig', 'Offen'] as const

function furnishCache(p: IslandPrefab, x: number, y: number, z: number) {
  p.treasure(x, y, z, [
    { id: Block.ShelfFungus, count: 1 },
    { id: p.palette.food.item, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
  ])
}

export default definePrefab({
  lore: { stories: [
    'Der Hochpfad wurde einst für schwere Mehlsäcke gesperrt. Eine Müllerin verteilte ihren Sack auf zwanzig kleine Taschen. Am anderen Ufer hatte jedes Kind einen Laib verdient.',
  ] },
  id: 'bridge-4', name: 'Hochpfad', family: 'bridge', site: 'forest',
  profile: { width: 5, length: 5, height: 7, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 3,
}, p => {
  const span = p.appearance('Steglänge', spans)
  const height = p.appearance('Höhe', heights)
  const width = p.appearance('Stegbreite', widths)
  const floor = p.appearance('Unterholz', floors)
  const rail = p.appearance('Geländer', rails)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const deck = height === 'Niedrig' ? 1 : height === 'Hoch' ? 2 : 3
  const l = (span - 1) / 2
  const w = width === 'Breit' ? 2 : 1
  const walk = deck + 1
  const growth = floor === 'Farne' ? Block.BogFern : Block.RootWicker

  p.place(woodlandPlanks, [0, deck, 0], {
    halfWidth: w, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 3 === 0,
    rails: rail === 'Beidseitig' ? [-1, 1] : rail === 'Einseitig' ? [-1] : [],
    weathered: false,
  })
  if (floor !== 'Offen') for (let z = 1 - l; z < l; z++) p.cell(0, 0, z, growth)
  for (const x of [-w - 1, w + 1]) {
    p.post(x, walk, 0, p.palette.beam)
    p.lantern(x, walk + 1, 0)
  }
  if (sealed) p.cell(0, walk, 0, Block.OakGate + p.rotation % 2)
  p.post(3, 0, 2, p.palette.beam)
  p.cell(3, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, walk, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('LaufY', walk)
  p.describe('Räume', height === 'Niedrig' ? 1 : 2)
  p.describePoint('Tür', 0, walk, 0)
  p.describePoint('Stand', 0, walk, -l)
  p.describePoint('Kisten', 1, walk, -l)
})
