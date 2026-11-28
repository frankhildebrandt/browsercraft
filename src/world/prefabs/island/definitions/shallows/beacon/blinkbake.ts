import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const spans = ['Nah', 'Weit'] as const
const heights = ['Niedrig', 'Hoch'] as const
const stones = ['Kalk', 'Basalt', 'Granit'] as const
const lights = ['Eins', 'Zwei'] as const

export function beaconStone(name: typeof stones[number]) {
  if (name === 'Basalt') return Block.BasaltBricks
  if (name === 'Granit') return Block.GraniteAshlar
  return Block.LimestoneAshlar
}

export function beaconHeight(name: typeof heights[number]) {
  return name === 'Hoch' ? 5 : 3
}

export default definePrefab({
  lore: { stories: [
    'Die Blinkbake bekam ihren Takt von der Küsterin, die beim Drehen leise sang. Als sie krank lag, sang am Strand das halbe Dorf mit, damit ihr Ersatz das Tempo hielt.',
    'In der längsten Sturmnacht ging hier das Brennholz aus. Am Morgen fehlten im Dorf sechs Stühle, und das Feuer brannte noch.',
  ] },
  id: 'beacon-6', name: 'Blinkbake', family: 'beacon', residents: ['warden'], site: 'shallows',
  profile: { width: 5, length: 6, height: 7, groundProbeReach: 8, maxGroundRelief: 4,
    waterBody: 'ocean', faceWater: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Abstand', spans)
  const tall = beaconHeight(p.appearance('Höhe', heights))
  const stone = beaconStone(p.appearance('Stein', stones))
  const twin = p.appearance('Feuer', lights) === 'Zwei'
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const outer = span === 'Weit' ? 3 : 2

  p.box(-3, 0, -2, 3, 0, 3, stone)
  p.box(0, 1, -1, 0, 3, 3, Block.Air)
  p.box(1, 1, 2, 1, 3, 2, Block.Air)
  for (const x of [-2, 2]) p.box(x, 1, -1, x, tall, -1, stone)
  if (outer === 3) for (const x of [-3, 3]) p.box(x, 1, -1, x, tall - 1, -1, stone)
  p.cell(2, tall + 1, -1, Block.SeaBeacon)
  if (twin) p.cell(-2, tall + 1, -1, Block.SeaBeacon)
  p.cell(2, 2, -1, Block.GlowMoss)
  if (sealed) p.cell(0, 1, -2, Block.OakGate + p.rotation % 2)
  else p.cell(0, 1, -2, Block.Air)
  approach(p, 4)
  p.treasure(2, 1, 2, [
    { id: Item.Glass, count: twin ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])

  p.describe('Hofbreite', 1)
  p.describe('Hoflänge', 6)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', -2)
  p.describe('StandX', 1)
  p.describe('StandY', 1)
  p.describe('StandZ', 2)
  p.describe('KistenX', 2)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 2)
  p.describe('MoosX', 2)
  p.describe('MoosY', 2)
  p.describe('MoosZ', -1)
})
