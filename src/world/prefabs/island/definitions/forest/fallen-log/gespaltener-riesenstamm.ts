import { Block, Item } from '../../../../../block-ids'
import { hollowTimber } from '../../../parts/fallen-timber'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'

const spans = [11, 13, 15] as const
const splits = ['Schmaler Riss', 'Offener Spalt', 'Auseinandergebrochen'] as const
const keeps = ['Links', 'Rechts'] as const

function furnishCache(p: IslandPrefab, x: number, y: number, z: number) {
  p.treasure(x, y, z, [
    { id: Item.Glowfigs, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
}

export default definePrefab({
  lore: { stories: [
    'Im Spalt saßen nach dem Sturm zwei trockene Eichhörnchen. Die Holzfäller nahmen nur den anderen Stamm mit und ließen den unfreiwilligen Stall stehen.',
  ] },
  id: 'fallen-log-3', name: 'Gespaltener Riesenstamm', family: 'fallen-log', site: 'forest',
  profile: { width: 3, length: 7, height: 5, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 2,
}, p => {
  const span = p.appearance('Stammlänge', spans)
  const split = p.appearance('Spalt', splits)
  const side = p.appearance('Bruchseite', keeps) === 'Links' ? -1 : 1
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const floor = hollowTimber(p, l, 2, true)
  const walk = floor + 1
  const chestX = -side
  if (split === 'Schmaler Riss') p.box(0, floor + 3, 1 - l, 0, floor + 4, l - 1, Block.Air)
  else p.box(-1, floor + 3, 1 - l, 1, floor + 4, l - 1, Block.Air)
  if (split === 'Auseinandergebrochen') p.box(side * 2, walk, -1, side * 2, floor + 2, 1, Block.Air)
  p.cell(-side * 2, floor + 3, l - 2, Block.ShelfFungus)
  if (sealed) p.cell(0, walk, l, Block.OakGate + p.rotation % 2)
  p.post(3, floor, 0, Block.RootLoam)
  p.cell(3, walk, 0, Block.GlowMoss)
  furnishCache(p, chestX, walk, -2)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Sohlenhöhe', floor)
  p.describe('LaufY', walk)
  p.describe('Räume', split === 'Schmaler Riss' ? 1 : 2)
  p.describePoint('Tür', 0, walk, l)
  p.describePoint('Stand', 0, walk, -2)
  p.describePoint('Kisten', chestX, walk, -2)
})
