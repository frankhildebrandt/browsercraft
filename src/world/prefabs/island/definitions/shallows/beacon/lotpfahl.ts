import { Block, Item } from '../../../../../block-ids'
import { beaconLanding } from '../../../parts/beacon-landing'
import { definePrefab } from '../../../prefab-design'

const heights = ['Niedrig', 'Hoch'] as const
const marks = ['Geringelt', 'Schlicht'] as const
const decks = ['Schmal', 'Breit'] as const

export function poleHeight(name: typeof heights[number]) {
  return name === 'Hoch' ? 7 : 5
}

export default definePrefab({
  lore: { stories: [
    'Am Lotpfahl schnitten die Fischer Wasserstände ins Holz. Eine kurze Kerbe war von einem Kind. Erst im nächsten Trockenjahr merkten sie, dass es den niedrigsten Stand richtig gemessen hatte.',
  ] },
  id: 'beacon-4', name: 'Lotpfahl', family: 'beacon', residents: ['warden'], site: 'shallows',
  profile: { width: 4, length: 6, height: 9, groundProbeReach: 8, maxGroundRelief: 4,
    waterBody: 'ocean', faceWater: true },
  trimOffset: 0,
}, p => {
  const tall = poleHeight(p.appearance('Höhe', heights))
  const banded = p.appearance('Markierung', marks) === 'Geringelt'
  const wide = p.appearance('Steg', decks) === 'Breit'
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const edge = wide ? 2 : 1

  beaconLanding(p, edge, -1, 4, Block.Dock)
  p.box(0, 1, 0, 0, 3, 4, Block.Air)
  p.box(1, 1, 2, 1, 3, 2, Block.Air)
  p.post(-2, tall, -1, Block.Log)
  for (let y = 2; y < tall; y += 2) {
    p.cell(-2, y, -1, banded ? (y % 4 === 2 ? Block.FlemishBrick : Block.LimestoneAshlar) : Block.Log)
  }
  p.cell(-2, tall + 1, -1, Block.SeaBeacon)
  p.glowMoss(-1, 1, 0)
  if (wide) p.box(2, 1, 1, 2, 2, 3, Block.OakFence)
  for (const x of [-1, 1]) p.cell(x, 1, -1, Block.OakFence)
  if (sealed) p.cell(0, 1, -1, Block.OakGate + p.rotation % 2)
  else p.cell(0, 1, -1, Block.Air)
  p.treasure(1, 1, 2, [
    { id: Item.BrinePearl, count: tall > 5 ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])

  p.describe('Hofbreite', 1)
  p.describe('Hoflänge', 5)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, -1)
  p.describePoint('Stand', 0, 1, 2)
  p.describePoint('Kisten', 1, 1, 2)
})
