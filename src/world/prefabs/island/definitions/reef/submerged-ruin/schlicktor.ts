import { Block, Item } from '../../../../../block-ids'
import { diveAccess, drownedGate } from '../../../parts/drowned-portico'
import { definePrefab } from '../../../prefab-design'

const widths = ['Eng', 'Weit'] as const
const stones = ['Kalk', 'Travertin', 'Basalt'] as const
const silts = ['Dünn', 'Dick', 'Bewachsen'] as const

export function siltStone(name: typeof stones[number]) {
  if (name === 'Travertin') return Block.Travertine
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.TideLimestone
}

export default definePrefab({
  lore: { stories: [
    'Am Schlicktor musste man früher den Schlamm vom Schlagbaum kratzen. Als das Tor versank, half gerade diese saubere Stelle einem Taucher, die Inschrift zu entziffern.',
  ] },
  id: 'submerged-ruin-4', name: 'Schlicktor', family: 'submerged-ruin', site: 'reef',
  profile: { width: 4, length: 5, height: 6, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const width = p.appearance('Breite', widths)
  const rock = p.appearance('Stein', stones)
  const silt = p.appearance('Schlamm', silts)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = siltStone(rock)
  p.foundation(3, 3, p.palette.stone, -1)
  p.box(-3, 0, -1, 3, 0, 1, stone)
  p.box(-1, 0, -1, 1, 0, 3, Block.Sand)
  p.box(-3, 1, -1, 3, 4, 1, stone)
  p.box(0, 1, -1, 0, 3, 3, Block.Water)
  if (width === 'Weit') p.box(-1, 1, -1, 1, 3, 1, Block.Water)
  p.box(-1, 4, -1, 1, 4, 1, stone)
  p.cell(0, 5, 0, Block.ShellRelief)
  if (silt === 'Dick') {
    p.cell(-2, 1, 2, Block.RedClay)
    p.cell(2, 1, 2, Block.RedClay)
  }
  if (silt === 'Bewachsen') p.cell(-2, 3, 0, Block.RibbonKelp)
  p.cell(2, 1, -2, Block.Water)
  p.glowMoss(-3, 5, 0)
  if (sealed) drownedGate(p, -1)
  diveAccess(p, 3)
  p.treasure(1, 1, 2, [
    { id: Item.BrinePearl, count: width === 'Weit' ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])

  p.describe('Hofbreite', 7)
  p.describe('Hoflänge', 6)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, -1)
  p.describePoint('Stand', 0, 1, 2)
  p.describePoint('Kisten', 1, 1, 2)
})
