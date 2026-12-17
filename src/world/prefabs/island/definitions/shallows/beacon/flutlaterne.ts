import { Block, Item } from '../../../../../block-ids'
import { beaconLanding } from '../../../parts/beacon-landing'
import { definePrefab } from '../../../prefab-design'

const heights = ['Niedrig', 'Hoch'] as const
const stones = ['Kalk', 'Basalt', 'Granit'] as const
const rings = ['Schmal', 'Weit'] as const

export function tideStone(name: typeof stones[number]) {
  if (name === 'Basalt') return Block.BasaltBricks
  if (name === 'Granit') return Block.GraniteAshlar
  return Block.LimestoneAshlar
}

export function tideHeight(name: typeof heights[number]) {
  return name === 'Hoch' ? 6 : 4
}

export default definePrefab({
  lore: { stories: [
    'Beim Höchstwasser ging der Laternenhüter bis zur Brust ins Meer. Die Lampe hob er auf eine Stange. Das letzte Boot erkannte das Zeichen an seinen zitternden Händen.',
  ] },
  id: 'beacon-3', name: 'Flutlaterne', family: 'beacon', residents: ['warden'], site: 'shallows',
  profile: { width: 5, length: 6, height: 8, groundProbeReach: 8, maxGroundRelief: 4,
    waterBody: 'ocean', faceWater: true },
  trimOffset: 0,
}, p => {
  const tall = tideHeight(p.appearance('Höhe', heights))
  const stone = tideStone(p.appearance('Stein', stones))
  const wide = p.appearance('Sockel', rings) === 'Weit'
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const edge = wide ? 3 : 2

  beaconLanding(p, edge, -2, 3, stone)
  p.box(-1, 0, 3, 1, 0, 3, Block.Boards)
  p.box(0, 1, -1, 0, 3, 3, Block.Air)
  p.box(1, 1, 2, 1, 3, 2, Block.Air)
  p.box(2, 1, 0, 2, tall, 0, stone)
  if (wide) p.box(-3, 1, 0, -3, tall - 2, 0, stone)
  p.cell(2, tall + 1, 0, Block.SeaBeacon)
  p.glowMoss(2, 1, -1)
  p.cell(-1, 1, 1, Block.CopperLantern)
  for (const x of [-1, 1]) p.cell(x, 1, -2, Block.OakFence)
  if (sealed) p.cell(0, 1, -2, Block.OakGate + p.rotation % 2)
  else p.cell(0, 1, -2, Block.Air)
  p.treasure(2, 1, 2, [
    { id: Item.StormRivet, count: wide ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])

  p.describe('Hofbreite', 1)
  p.describe('Hoflänge', 6)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, -2)
  p.describePoint('Stand', 1, 1, 2)
  p.describePoint('Kisten', 2, 1, 2)
})
