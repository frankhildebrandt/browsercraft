import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const cloths = ['Leinen', 'Ocker'] as const
const covers = ['Planwagen', 'Offen'] as const
const hearths = ['Feuer', 'Glut'] as const

export function campCloth(name: typeof cloths[number]) {
  return name === 'Ocker' ? Block.CanvasOchre : Block.CanvasLinen
}

export default definePrefab({
  lore: { stories: [
    'Auf dieser Wiese verlor ein Wanderer seinen Ring. Die übrigen ließen ihre Zelte stehen und suchten mit ihm bis zum Tau. Da hing der Ring an einem nassen Grashalm.',
  ] },
  id: 'court-10', name: 'Wiesenlager', family: 'court', residents: ['villager'], site: 'field',
  profile: { width: 8, length: 8, height: 6, groundProbeReach: 8, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const cloth = campCloth(p.appearance('Plane', cloths))
  const covered = p.appearance('Wagen', covers) === 'Planwagen'
  const blaze = p.appearance('Feuerstelle', hearths) === 'Feuer'
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'

  for (const x of [-6, -3, -1, 1, 3, 6]) for (const z of [-2, 2]) p.post(x, -1, z, p.palette.stone)
  for (const x of [-1, 1]) p.post(x, 0, -4, Block.Log)
  for (const z of [-2, 3]) for (const x of [-2, 2]) p.post(x, 0, z, p.palette.stone)
  p.box(-1, 0, -3, 1, 0, 4, Block.Stone)
  p.box(-6, 0, -2, -3, 0, 2, Block.HayBale)
  p.box(3, 0, -2, 6, 0, 2, Block.Boards)
  for (let y = 1; y <= 3; y++) {
    const inset = y - 1
    p.box(-6 + inset, y, -2 + inset, -3 - inset, y, 2 - inset, cloth)
  }
  p.box(-5, 1, -1, -4, 2, 1, Block.Air)
  p.cell(-3, 1, 0, Block.Air)
  p.cell(-3, 2, 0, Block.Air)
  for (const z of [-2, 2]) p.box(-5, 1, z, -4, 3, z, cloth)
  p.box(-5, 3, -1, -4, 3, 1, cloth)
  p.box(3, 1, -1, 6, 1, 1, Block.Boards)
  p.box(4, 1, -1, 5, 1, 1, Block.Air)
  p.cell(3, 1, 0, Block.Air)
  if (covered) p.box(3, 2, -1, 6, 2, 1, cloth)
  for (const x of [3, 6]) for (const z of [-2, 2]) p.cell(x, 1, z, Block.Log)
  p.cell(2, 1, -2, blaze ? Block.Campfire : Block.PaperLantern)
  p.cell(-2, 1, 3, Block.FreightCrate)
  p.cell(2, 1, 3, Block.CeramicJug)
  p.box(-1, 1, -4, -1, 3, -4, Block.Log)
  p.box(1, 1, -4, 1, 3, -4, Block.Log)
  p.box(-1, 3, -4, 1, 3, -4, Block.Boards)
  p.box(0, 1, -2, 0, 3, 4, Block.Air)
  p.glowMoss(-6, 2, 0)
  if (sealed) p.cell(0, 1, -3, Block.OakGate + p.rotation % 2)
  else p.cell(0, 1, -3, Block.Air)
  approach(p, 5)
  p.treasure(1, 1, 2, [
    { id: Item.Windgrain, count: covered ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.workspot('sweep', 0, 2, [0, 1], 1)

  p.describe('Hofbreite', 1)
  p.describe('Hoflänge', 8)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, -3)
  p.describePoint('Stand', 0, 1, 2)
  p.describePoint('Kisten', 1, 1, 2)
})
