import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const counts = [2, 3, 4] as const
const stones = ['Basalt', 'Travertin', 'Schiefer'] as const
const lights = ['Dunkel', 'Laterne', 'Leuchten'] as const

/** Pillar ranks. The walk stays on x = 0. */
export function pillarZs(count: typeof counts[number]) {
  if (count === 2) return [-2, 2]
  if (count === 3) return [-2, 0, 2]
  return [-3, -1, 1, 3]
}

/** Shafts grow along the row so the last pillar is the tallest. */
export function pillarHeight(index: number) {
  return 4 + index
}

export function pillarStone(name: typeof stones[number]) {
  if (name === 'Travertin') return Block.Travertine
  if (name === 'Schiefer') return Block.SlateAshlar
  return Block.BasaltBricks
}

export default definePrefab({
  lore: { stories: [
    'Zwischen den tiefen Pfeilern verhakte sich das Lotseil. Die Mannschaft wollte es kappen. Die Taucherin wickelte es von Hand ab und brachte einen Bericht über den längst vergessenen Bau mit.',
  ] },
  id: 'reef-arcade-7', name: 'Pfeiler der Tiefsee', family: 'reef-arcade', site: 'reef',
  profile: { width: 4, length: 6, height: 9, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Pfeiler', counts)
  const rock = p.appearance('Stein', stones)
  const light = p.appearance('Licht', lights)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = pillarStone(rock)
  const zs = pillarZs(count)
  p.foundation(3, 4, p.palette.stone, -1)
  p.box(-2, 0, -4, 2, 0, 4, Block.Sand)
  zs.forEach((z, index) => {
    const height = pillarHeight(index)
    for (const x of [-2, 2]) {
      p.box(x, 1, z, x, height - 1, z, stone)
      p.cell(x, height, z, Block.SlateRoof)
    }
  })
  const last = zs.length - 1
  if (light === 'Laterne') p.cell(2, pillarHeight(last), zs[last], Block.QuartzLantern)
  if (light === 'Leuchten') for (const [index, z] of zs.entries()) p.cell(2, pillarHeight(index), z, Block.GlowMoss)
  p.box(0, 1, -4, 0, 3, 4, Block.Air)
  p.cell(-2, pillarHeight(0) + 1, zs[0], Block.GlowMoss)
  p.cell(3, 1, 0, Block.Water)
  if (sealed) p.cell(0, 1, -4, Block.OakGate + p.rotation % 2)
  approach(p, 5)
  p.treasure(1, 1, 1, [
    { id: Item.TitaniumIngot, count: count - 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 1, Block.FreightCrate)

  p.describe('Hofbreite', 5)
  p.describe('Hoflänge', 9)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', -4)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 1)
  p.describe('MoosX', -2)
  p.describe('MoosY', pillarHeight(0) + 1)
  p.describe('MoosZ', zs[0])
})
