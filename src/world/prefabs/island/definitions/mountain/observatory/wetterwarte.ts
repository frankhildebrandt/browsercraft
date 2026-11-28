import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const rises = ['Niedrig', 'Mittel', 'Hoch'] as const
const devices = ['Fahne', 'Linse', 'Laterne'] as const
const stones = ['Granit', 'Schiefer', 'Ziegel'] as const

/** Mast height before the instrument. */
export function mastRise(name: typeof rises[number]) {
  if (name === 'Hoch') return 8
  if (name === 'Mittel') return 6
  return 4
}

export function mastStone(name: typeof stones[number]) {
  if (name === 'Schiefer') return Block.SlateAshlar
  if (name === 'Ziegel') return Block.FlemishBrick
  return Block.GraniteAshlar
}

export function mastDevice(name: typeof devices[number]) {
  if (name === 'Linse') return Block.Sunlens
  if (name === 'Laterne') return Block.QuartzLantern
  return Block.CobaltVane
}

export default definePrefab({
  lore: { stories: [
    'Die Wetterfrau notierte einmal blauen Himmel, während es am Hafen schneite. Man hielt sie für eine Lügnerin. Beim Aufstieg durch die Wolke verstand der Bote beide Berichte.',
  ] },
  id: 'observatory-8', name: 'Wetterwarte', family: 'observatory', residents: ['stargazer'], site: 'mountain',
  profile: { width: 5, length: 8, height: 10, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const riseName = p.appearance('Mast', rises)
  const deviceName = p.appearance('Gerät', devices)
  const rock = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const rise = mastRise(riseName)
  const stone = mastStone(rock)
  const device = mastDevice(deviceName)
  const w = 2
  const door = 3
  p.foundation(w, door + 1, p.palette.stone, -1)
  p.box(-w, 1, -1, w, 4, door + 1, Block.Air)
  p.box(-w, 0, -1, w, 0, door, Block.SlateAshlar)
  p.box(-w, 1, -1, w, 3, -1, stone)
  p.box(-w, 1, 0, -w, 3, door, stone)
  p.box(w, 1, 0, w, 3, door, stone)
  p.box(-w, 1, door, -2, 3, door, stone)
  p.box(2, 1, door, w, 3, door, stone)
  p.box(-1, 1, door, 1, 3, door + 1, Block.Air)
  p.box(-w, 4, -1, w, 4, door, Block.SlateRoof)
  p.box(w, 1, -1, w, rise, -1, stone)
  p.cell(w, rise + 1, -1, device)
  p.cell(1 - w, 1, 0, stone)
  p.cell(1 - w, 2, 0, Block.GlowMoss)
  if (sealed) p.cell(0, 1, door, Block.OakGate + p.rotation % 2)
  approach(p, door + 1)
  p.treasure(1, 1, 1, [
    { id: Item.StormRivet, count: riseName === 'Hoch' ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 1, Block.FreightCrate)

  p.describe('Hofbreite', w * 2 + 1)
  p.describe('Hoflänge', door + 2)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', door)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 1)
  p.describe('MoosX', 1 - w)
  p.describe('MoosY', 2)
  p.describe('MoosZ', 0)
})
