import { Block, Item } from '../../../../../block-ids'
import { diveAccess, drownedGate } from '../../../parts/drowned-portico'
import { definePrefab } from '../../../prefab-design'

const counts = [3, 4, 5] as const
const stones = ['Kalk', 'Travertin', 'Marmor'] as const
const crowns = ['Schlicht', 'Muschel', 'Tang'] as const

/** Column ranks along the aisle. The walk stays on x = 0. */
export function aisleZs(count: typeof counts[number]) {
  const zs: number[] = []
  for (let z = 1 - count; z <= count - 1; z += 2) zs.push(z)
  return zs
}

export function aisleHalf(count: typeof counts[number]) {
  return count + 1
}

/** Shaft height. Neighbours differ so the rows are not a flat colonnade. */
export function shaftHeight(index: number) {
  return 3 + (index % 3)
}

export function aisleStone(name: typeof stones[number]) {
  if (name === 'Travertin') return Block.Travertine
  if (name === 'Marmor') return Block.MarbleTiles
  return Block.TideLimestone
}

export default definePrefab({
  lore: { stories: [
    'Bei Windstille ragten die Säulen früher noch aus dem Wasser. Eine Fährfrau merkte sich ihre Abstände mit Knoten im Seil. Ihr Enkel fand die versunkene Reihe mit demselben Seil wieder.',
  ] },
  id: 'submerged-ruin-2', name: 'Säulen unter Wasser', family: 'submerged-ruin', site: 'reef',
  profile: { width: 4, length: 7, height: 7, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Reihen', counts)
  const rock = p.appearance('Stein', stones)
  const crown = p.appearance('Krone', crowns)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = aisleHalf(count)
  const stone = aisleStone(rock)
  const zs = aisleZs(count)
  const mid = Math.floor(zs.length / 2)
  p.foundation(3, half, p.palette.stone, -1)
  p.box(-2, 0, -half, 2, 0, half, Block.Sand)
  for (const [index, z] of zs.entries()) {
    const height = shaftHeight(index)
    for (const x of [-2, 2]) {
      p.box(x, 1, z, x, height - 1, z, stone)
      p.cell(x, height, z, Block.SlateRoof)
    }
  }
  if (crown === 'Muschel') p.cell(2, shaftHeight(mid), zs[mid], Block.ShellRelief)
  if (crown === 'Tang') p.cell(-2, shaftHeight(0), zs[0], Block.RibbonKelp)
  p.box(0, 1, -half, 0, 3, half, Block.Water)
  p.glowMoss(-2, shaftHeight(0) + 1, zs[0])
  p.cell(3, 2, 0, Block.Water)
  if (sealed) drownedGate(p, -half)
  diveAccess(p, half + 1)
  p.treasure(1, 1, 1, [
    { id: Item.Sapphire, count: count - 2 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 1, 2, Block.CeramicJug)

  p.describe('Hofbreite', 5)
  p.describe('Hoflänge', half * 2 + 1)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, -half)
  p.describePoint('Stand', 0, 1, 1)
  p.describePoint('Kisten', 1, 1, 1)
})
