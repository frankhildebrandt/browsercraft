import { Block, Item } from '../../../../../block-ids'
import { refugeShell } from '../../../parts/mountain-refuge'
import { definePrefab } from '../../../prefab-design'

const widths = [5, 7] as const
const lengths = [5, 7] as const
const stones = ['Granit', 'Basalt', 'Schiefer'] as const
const merlons = ['Keine', 'Niedrig', 'Hoch'] as const

/** Half-width of an odd bastion span. */
export function bastionHalf(span: number) { return (span - 1) / 2 }

export function bastionStone(name: typeof stones[number]) {
  if (name === 'Basalt') return Block.BasaltBricks
  if (name === 'Schiefer') return Block.SlateAshlar
  return Block.GraniteAshlar
}

export default definePrefab({
  lore: { stories: [
    'In der Bastion hielt eine Wache mit einem Kochlöffel den Takt gegen die Kälte. Die Vermissten folgten dem Klopfen zurück auf den Grat. Der Löffel blieb im Wachbuch verzeichnet.',
  ] },
  id: 'refuge-5', name: 'Gratbastion', family: 'refuge', residents: ['warden'], site: 'mountain',
  profile: { width: 3, length: 3, height: 5, groundProbeReach: 6, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Breite', widths)
  const depth = p.appearance('Länge', lengths)
  const stoneName = p.appearance('Mauer', stones)
  const merlon = p.appearance('Zinnen', merlons)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const w = bastionHalf(span)
  const l = bastionHalf(depth)
  const stone = bastionStone(stoneName)
  const tile = stoneName === 'Basalt' ? Block.BasaltRoof : stoneName === 'Schiefer' ? Block.SlateRoof : Block.GraniteAshlar
  refugeShell(p, { halfWidth: w, halfLength: l, tile, flatCourse: stone, timber: false, repaired: stoneName === 'Granit' })
  for (let z = l + 2; z <= l + 8; z++) {
    const tread = l + 2 - z
    for (const x of [0, 1]) p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
  }
  if (merlon !== 'Keine') for (const x of [-w, w]) {
    const top = merlon === 'Hoch' ? 7 : 6
    for (let y = 6; y <= top; y++) p.cell(x, y, l + 1, stone)
  }
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.cell(w - 1, 2, 1, Block.GlowMoss)
  p.cell(1 - w, 1, 0, Block.StoneFence)
  p.treasure(1, 1, 0, [
    { id: Item.IronIngot, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 0, Block.FreightCrate)

  p.describe('Hofbreite', span)
  p.describe('Hoflänge', depth)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', l)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 0)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 0)
})
