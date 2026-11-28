import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const widths = ['Schmal', 'Breit'] as const
const depths = ['Kurz', 'Mittel', 'Lang'] as const
const frames = ['Holz', 'Bruchstein', 'Granit'] as const
const veins = ['Eisen', 'Kupfer', 'Zinn'] as const
const spoils = ['Keine', 'Klein', 'Erz'] as const

/** Half-width of the timbered mouth. */
export function aditHalf(name: typeof widths[number]) { return name === 'Breit' ? 3 : 2 }

/** How far the gallery runs into the slope. */
export function aditLength(name: typeof depths[number]) {
  if (name === 'Lang') return 5
  if (name === 'Mittel') return 4
  return 3
}

export function frameBlock(name: typeof frames[number], stone: number, beam: number) {
  if (name === 'Granit') return Block.GraniteAshlar
  if (name === 'Bruchstein') return stone
  return beam
}

export function veinBlock(name: typeof veins[number]) {
  if (name === 'Kupfer') return Block.CopperOre
  if (name === 'Zinn') return Block.TinOre
  return Block.IronOre
}

export function veinItem(name: typeof veins[number]) {
  if (name === 'Kupfer') return Item.CopperIngot
  if (name === 'Zinn') return Item.TinIngot
  return Item.IronIngot
}

export default definePrefab({
  lore: { stories: [
    'Vor diesem Eingang stand lange ein Paar ordentlich gebürsteter Stiefel. Der alte Bergmann kam jeden Sonntag zum Putzen, obwohl er längst über Tage arbeitete.',
  ] },
  id: 'mine-1', name: 'Verlassener Stolleneingang', family: 'mine', residents: ['miner'], site: 'mountain',
  profile: { width: 5, length: 8, height: 6, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Breite', widths)
  const depth = p.appearance('Tiefe', depths)
  const frame = p.appearance('Joch', frames)
  const vein = p.appearance('Ader', veins)
  const spoil = p.appearance('Halde', spoils)
  const sealed = p.appearance('Verschluss', ['Offen', 'Brettertor']) === 'Brettertor'
  const w = aditHalf(span)
  const l = aditLength(depth)
  const { stone, beam } = p.palette
  const joch = frameBlock(frame, stone, beam)
  const ore = veinBlock(vein)
  p.foundation(w, l + 1, stone, -1)
  p.box(-w, 0, -l, w, 0, l, stone)
  for (const x of [-w, w]) p.box(x, 1, -l, x, 4, l, stone)
  p.box(-w, 1, -l, w, 4, -l, stone)
  p.box(-w, 4, -l, w, 4, l, stone)
  p.box(-w, 1, l, -2, 3, l, stone)
  p.box(2, 1, l, w, 3, l, stone)
  p.box(-(w - 1), 1, 1 - l, w - 1, 3, l - 1, Block.Air)
  p.box(-1, 1, l, 1, 3, l, Block.Air)
  for (const z of [-l, 0, l]) {
    for (const x of [-w, w]) p.box(x, 1, z, x, 3, z, joch)
    p.box(-(w - 1), 3, z, w - 1, 3, z, joch)
  }
  for (const x of [-2, 2]) p.box(x, 1, l + 1, x, 6, l + 1, joch)
  p.box(-2, 6, l + 1, 2, 6, l + 1, joch)
  p.box(-1, 0, l + 1, 1, 0, l + 1, stone)
  p.box(-1, 1, l + 1, 1, 3, l + 1, Block.Air)
  p.cell(0, 2, -l, ore)
  p.cell(-1, 1, -l, ore)
  p.cell(1 - w, 1, l - 1, Block.RopeCoil)
  p.cell(w - 1, 2, 1, Block.GlowMoss)
  if (spoil !== 'Keine') {
    p.cell(w + 1, 1, l, Block.MossCobble)
    p.cell(w + 1, 1, l - 1, Block.StoneHalf)
  }
  if (spoil === 'Erz') p.cell(w + 1, 2, l, ore)
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  for (let z = l + 2; z <= l + 8; z++) {
    const tread = l + 2 - z
    for (const x of [0, 1]) p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
  }
  approach(p, l + 2)
  p.treasure(1, 1, -1, [
    { id: veinItem(vein), count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, -1, Block.FreightCrate)

  p.describe('Hofbreite', span === 'Breit' ? 7 : 5)
  p.describe('Hoflänge', l * 2 + 1)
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
  p.describe('KistenZ', -1)
})
