import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const widths = [5, 7] as const
const roofs = ['Offen', 'Schlitz', 'Kuppel'] as const
const glasses = ['Kristall', 'Linse', 'Fahne'] as const

/** Half-width of an odd watch span. */
export function watchHalf(span: number) { return (span - 1) / 2 }

export function watchGlass(name: typeof glasses[number]) {
  if (name === 'Linse') return Block.Sunlens
  if (name === 'Fahne') return Block.CobaltVane
  return Block.Amethyst
}

export default definePrefab({
  lore: { stories: [
    'In einer wolkigen Nacht verzeichnete die Sternwacht keinen einzigen Stern. Der Wächter malte stattdessen die Lichter der Häuser auf. Das Blatt gilt als unsere älteste Dorfkarte.',
  ] },
  id: 'observatory-3', name: 'Sternwacht', family: 'observatory', residents: ['stargazer'], site: 'mountain',
  profile: { width: 5, length: 8, height: 7, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Breite', widths)
  const roofName = p.appearance('Dach', roofs)
  const glassName = p.appearance('Gerät', glasses)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const w = watchHalf(span)
  const glass = watchGlass(glassName)
  const stone = p.palette.stone
  const door = 3
  p.foundation(w, door + 1, stone, -1)
  p.box(-w, 1, -2, w, 6, door + 1, Block.Air)
  p.box(-w, 0, -2, w, 0, door, Block.SlateAshlar)
  p.box(-w, 1, -2, w, 4, -2, stone)
  p.box(-w, 1, -1, -w, 4, door, stone)
  p.box(w, 1, -1, w, 4, door, stone)
  p.box(-w, 1, door, -2, 4, door, stone)
  p.box(2, 1, door, w, 4, door, stone)
  p.box(-1, 1, door, 1, 3, door + 1, Block.Air)
  if (roofName === 'Offen') {
    for (const [x, z] of [[-w, -2], [w, -2], [-w, door], [w, door]] as const) p.cell(x, 5, z, Block.DockBrass)
  } else {
    p.box(-w, 5, -2, w, 5, door, Block.SlateRoof)
    const slit = roofName === 'Kuppel' ? 1 : 0
    p.box(-slit, 5, -1, slit, 5, 1, Block.Air)
    if (roofName === 'Kuppel') {
      p.box(-1, 6, -1, 1, 6, -1, Block.SlateAshlar)
      p.box(-1, 6, 1, 1, 6, 1, Block.SlateAshlar)
      p.box(-1, 6, 0, -1, 6, 0, Block.SlateAshlar)
      p.box(1, 6, 0, 1, 6, 0, Block.SlateAshlar)
    }
  }
  p.box(0, 1, -1, 0, 2, -1, stone)
  p.cell(0, 3, -1, glass)
  p.cell(1 - w, 2, 0, Block.GlowMoss)
  if (sealed) p.cell(0, 1, door, Block.OakGate + p.rotation % 2)
  p.box(-1, 0, door + 1, 1, 0, door + 1, stone)
  approach(p, door + 2)
  p.treasure(w - 1, 1, 0, [
    { id: Item.Crystal, count: span === 7 ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(w - 1, 2, 0, Block.FreightCrate)

  p.describe('Hofbreite', span)
  p.describe('Hoflänge', door + 3)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', door)
  p.describe('StandX', w - 1)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', w - 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 0)
  p.describe('MoosX', 1 - w)
  p.describe('MoosY', 2)
  p.describe('MoosZ', 0)
})
