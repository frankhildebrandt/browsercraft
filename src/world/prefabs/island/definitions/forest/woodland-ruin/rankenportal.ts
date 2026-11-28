import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [5, 7, 9] as const
const frames = ['Holz', 'Wurzel', 'Stein'] as const
const vines = ['Dicht', 'Lückig', 'Vorhang'] as const

/** Posts of the vine portal, kept off the center path. */
export function portalPosts(): number[] {
  return [2, -2]
}

export default definePrefab({
  lore: { stories: [
    'Der Efeu hing wie ein Vorhang über dem alten Eingang. Als ein Sturm ihn beiseiteschob, sahen die Wanderer die eingeritzten Namen der Leute, die das Portal überhaupt gebaut hatten.',
  ] },
  id: 'woodland-ruin-6', name: 'Rankenportal', family: 'woodland-ruin', site: 'forest',
  profile: { width: 5, length: 5, height: 6, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const span = p.appearance('Wegelänge', spans)
  const frame = p.appearance('Rahmen', frames)
  const vine = p.appearance('Ranken', vines)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const jamb = frame === 'Holz' ? Block.Log : frame === 'Wurzel' ? Block.RootWicker : Block.MossCobble
  const ivy = Block.WallIvy + p.rotation

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 2 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, Block.MossCobble)
  for (const x of portalPosts()) {
    p.post(x, 3, 0, jamb)
    if (vine === 'Dicht' || (vine === 'Lückig' && x > 0)) p.cell(x, 4, 0, ivy)
    if (vine === 'Dicht') p.cell(x + Math.sign(x), 2, 0, ivy)
  }
  for (const x of [-1, 0, 1]) p.cell(x, 3, 0, vine === 'Vorhang' ? ivy : jamb)
  for (let z = -l; z <= l; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.treasure(1, 1, -l, [
    { id: Item.Glowfigs, count: 1 + Math.floor(p.roll(61, 1, -l) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, -l, Block.FreightCrate)
  p.post(4, 0, 1, Block.Log)
  p.cell(4, 1, 1, Block.GlowMoss)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', 1)
  p.describe('LaufY', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', l)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', -l)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', -l)
})
