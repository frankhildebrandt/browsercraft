import { Block, Item } from '../../../../../block-ids'
import { describeRefuge, watchDeck } from '../../../parts/mountain-refuge'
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
  watchDeck(p, w, l, Block.SlateAshlar)
  for (const x of [-w, w]) {
    p.box(x, 1, -l, x, 4, l, stone)
    p.box(x, 2, -1, x, 2, 0, Block.IronWindow + (p.rotation + 1) % 2)
    for (const z of [-l, l]) {
      p.box(x, 1, z, x + Math.sign(x), 2, z, stone)
      p.box(x, 3, z, x, 5, z, stone)
    }
    p.box(x, 5, -l, x, 5, l, stone)
    p.box(Math.sign(x), 1, l, x, 3, l, stone)
    p.cell(Math.sign(x), 2, l, Block.StoneWindow + p.rotation % 2)
    p.box(x, 1, l + 1, x, 4, l + 1, stone)
  }
  for (const z of [-l, l]) {
    p.box(-w, 5, z, w, 5, z, stone)
    if (merlon !== 'Keine') for (let x = -w; x <= w; x += 2) p.cell(x, 6, z, stone)
  }
  p.box(-w, 4, l + 1, w, 4, l + 1, stone)
  p.cell(0, 3, l, Block.CarvedKeystone)
  p.cell(w - 1, 5, l - 1, Block.WoodenSeat)
  if (merlon !== 'Keine') for (const x of [-w, w]) {
    const top = merlon === 'Hoch' ? 7 : 6
    p.box(x, 4, l + 1, x, top, l + 1, stone)
  }
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.cell(w - 1, 2, 1, Block.GlowMoss)
  p.cell(1 - w, 1, 0, Block.StoneFence)
  p.treasure(1, 1, 0, [
    { id: Item.IronIngot, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 1, -1, Block.FreightCrate)

  describeRefuge(p, w, l)
})
