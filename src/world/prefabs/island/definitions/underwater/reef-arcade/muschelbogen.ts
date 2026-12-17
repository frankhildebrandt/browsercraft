import { Block, Item } from '../../../../../block-ids'
import { diveAccess, drownedGate } from '../../../parts/drowned-portico'
import { definePrefab } from '../../../prefab-design'

const widths = ['Eng', 'Weit'] as const
const stones = ['Kalk', 'Travertin', 'Basalt'] as const
const shells = ['Schluss', 'Balken', 'Rahmen'] as const

/** Outer half of the shell arch. The wide opening is three blocks. */
export function shellHalf(width: typeof widths[number]) {
  return width === 'Weit' ? 3 : 2
}

export function shellStone(name: typeof stones[number]) {
  if (name === 'Travertin') return Block.Travertine
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.TideLimestone
}

export default definePrefab({
  lore: { stories: [
    'Aus dem Muschelbogen löste sich ein Stein und fiel auf eine Austernbank. Die Sammler hoben ihn gemeinsam weg. Unter ihm lagen die jüngsten Tiere unversehrt in ihren Schalen.',
  ] },
  id: 'reef-arcade-2', name: 'Muschelbogen', family: 'reef-arcade', site: 'reef',
  profile: { width: 4, length: 5, height: 6, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const width = p.appearance('Breite', widths)
  const rock = p.appearance('Stein', stones)
  const shell = p.appearance('Schale', shells)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = shellHalf(width)
  const stone = shellStone(rock)
  p.foundation(half, 3, p.palette.stone, -1)
  p.box(-half, 0, -1, half, 0, 1, stone)
  p.box(-1, 0, -2, 1, 0, 3, Block.Sand)
  for (const side of [-1, 1]) {
    const x = side * half
    const inner = side * (half - 1)
    p.box(x, 1, 0, inner, 4, 0, stone)
    for (const z of [-1, 1]) {
      p.box(x, 1, z, inner, 1, z, stone)
      p.box(x, 2, z, x, 3, z, stone)
      p.cell(inner, 2, z, Block.FanCoral)
      p.cell(x, 4, z, stone)
      p.cell(inner, 3, z, Block.ShellRelief)
      if (z < 0) p.cell(inner, 4, z, Block.PearlShell)
    }
    p.post(x, 2, -2, stone)
    p.cell(x, 3, -2, Block.FanCoral)
    p.cell(x, 5, 0, Block.PearlShell)
  }
  p.box(0, 1, -2, 0, 3, 3, Block.Water)
  if (width === 'Weit') p.box(-1, 1, -1, 1, 3, 1, Block.Water)
  p.box(-1, 4, 0, 1, 4, 0, shell === 'Schluss' ? stone : Block.ShellRelief)
  p.cell(0, 5, 0, Block.PearlShell)
  if (shell === 'Rahmen') {
    for (const x of [-half, half]) p.box(x, 1, 0, x, 3, 0, Block.ShellRelief)
  }
  p.glowMoss(-half, 5, 1)
  p.cell(half + 1, 1, 0, Block.Water)
  if (sealed) drownedGate(p, -2)
  diveAccess(p, 4)
  p.treasure(1, 1, 2, [
    { id: Item.BrinePearl, count: width === 'Weit' ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])

  p.describe('Hofbreite', half * 2 + 1)
  p.describe('Hoflänge', 6)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, -2)
  p.describePoint('Stand', 0, 1, 2)
  p.describePoint('Kisten', 1, 1, 2)
})
