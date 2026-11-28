import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [2, 3, 4] as const
const wings = ['Rechts', 'Links', 'Beide'] as const
const roofs = ['Bretter', 'Laub', 'Offen'] as const

export default definePrefab({
  lore: { stories: [
    'Die Forststation führte Listen über verlorene Werkzeuge. Als ein Winter hart wurde, standen darunter plötzlich auch vermisste Nachbarn. Alle Namen konnten im Frühjahr wieder gestrichen werden.',
  ] },
  id: 'woodland-hut-5', name: 'Forststation', family: 'woodland-hut', residents: ['forester'], site: 'forest',
  profile: { width: 7, length: 6, height: 5, groundProbeReach: 8, maxGroundRelief: 6, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 4,
}, p => {
  const span = p.appearance('Hallenlänge', spans)
  const wing = p.appearance('Flügel', wings)
  const roof = p.appearance('Dach', roofs)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const office = wing === 'Links' ? -1 : 1
  const cover = roof === 'Laub' ? Block.Leaves : roof === 'Bretter' ? Block.Boards : 0

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: span, center: () => 0,
    supported: z => Math.abs(z) === span || z % 2 === 0, rails: [], weathered: false,
  })
  for (let z = -span; z <= span; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, Block.Boards)
  for (let z = -span; z <= span; z++) {
    if (cover) for (const x of [-1, 0, 1]) p.cell(x, 3, z, cover)
    for (const x of [-2, 2]) p.post(x, 2, z, Block.Log)
  }
  const sides = wing === 'Beide' ? [-1, 1] : [office]
  for (const side of sides) for (let z = -1; z <= 1; z++) {
    p.cell(side * 2, 0, z, Block.Boards)
    p.cell(side * 3, 0, z, Block.Boards)
    p.box(side * 2, 1, z, side * 3, 2, z, Block.Air)
    if (z !== 0) p.cell(side * 2, 1, z, Block.Log)
  }
  p.treasure(office * 3, 1, 1, [
    { id: Item.Windgrain, count: 1 + Math.floor(p.roll(61, office, 1) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(office * 3, 2, 1, Block.FreightCrate)
  for (let z = -span; z <= span; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  if (sealed) p.cell(0, 1, span, Block.OakGate + p.rotation % 2)
  p.post(5, 0, 2, Block.Log)
  p.cell(5, 1, 2, Block.GlowMoss)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', span)
  p.describe('FlügelX', office)
  p.describe('Räume', wing === 'Beide' ? 3 : 2)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', span)
  p.describe('StandX', office * 3)
  p.describe('StandY', 1)
  p.describe('StandZ', 0)
  p.describe('KistenX', office * 3)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 1)
})
