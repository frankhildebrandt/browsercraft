import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const counts = [3, 4, 5] as const
const clays = ['Rot', 'Honig', 'Graphit'] as const
const breaks = ['Ganz', 'Gesprungen', 'Scherben'] as const

/** Jar ranks beside the aisle. The walk stays on x = 0. */
export function jarZs(count: typeof counts[number]) {
  const zs: number[] = []
  for (let z = 1 - count; z <= count - 1; z += 2) zs.push(z)
  return zs
}

export function jarHalf(count: typeof counts[number]) {
  return count + 1
}

export function jarClay(name: typeof clays[number]) {
  if (name === 'Honig') return Block.HoneyClinker
  if (name === 'Graphit') return Block.GraphiteClinker
  return Block.RedClay
}

/** Intact jars stand on every plinth. Cracked rows keep only the even ranks. */
export function jarStands(name: typeof breaks[number], index: number) {
  if (name === 'Scherben') return false
  if (name === 'Gesprungen') return index % 2 === 0
  return true
}

export default definePrefab({
  lore: { stories: [
    'Zwischen den Scherben lag ein Henkel mit dem Abdruck eines Kinderfingers. Der Taucher beließ den Fund am Grund und brachte dem Töpfer nur den Abdruck in Ton zurück.',
  ] },
  id: 'submerged-ruin-6', name: 'Keramik am Grund', family: 'submerged-ruin', site: 'reef',
  profile: { width: 4, length: 7, height: 5, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Reihen', counts)
  const clayName = p.appearance('Ton', clays)
  const broken = p.appearance('Bruch', breaks)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = jarHalf(count)
  const clay = jarClay(clayName)
  const zs = jarZs(count)
  p.foundation(3, half, p.palette.stone, -1)
  p.box(-2, 0, -half, 2, 0, half, Block.Sand)
  for (const [index, z] of zs.entries()) {
    for (const x of [-2, 2]) {
      p.cell(x, 1, z, clay)
      if (jarStands(broken, index)) p.cell(x, 2, z, Block.CeramicJug)
    }
  }
  if (broken === 'Scherben') p.cell(3, 1, 0, Block.RedClay)
  p.box(0, 1, -half, 0, 3, half, Block.Air)
  p.cell(-2, 3, zs[0], Block.GlowMoss)
  p.cell(4, 1, 0, Block.Water)
  if (sealed) p.cell(0, 1, -half, Block.OakGate + p.rotation % 2)
  approach(p, half + 1)
  p.treasure(1, 1, 1, [
    { id: Item.Garnet, count: count - 2 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 1, Block.FreightCrate)

  p.describe('Hofbreite', 5)
  p.describe('Hoflänge', half * 2 + 1)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', -half)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 1)
  p.describe('MoosX', -2)
  p.describe('MoosY', 3)
  p.describe('MoosZ', zs[0])
})
