import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const radii = ['Klein', 'Mittel', 'Gross'] as const
const marks = ['Sonne', 'Mond', 'Stern'] as const
const stones = ['Kalk', 'Basalt', 'Schiefer'] as const

/** Radius of the sky circle, clear of the downhill opening. */
export function circleRadius(name: typeof radii[number]) {
  if (name === 'Gross') return 6
  if (name === 'Mittel') return 5
  return 4
}

export function circleStone(name: typeof stones[number]) {
  if (name === 'Basalt') return Block.BasaltBricks
  if (name === 'Schiefer') return Block.SlateAshlar
  return Block.LimestoneAshlar
}

export function skyMark(name: typeof marks[number]) {
  if (name === 'Mond') return Block.Marble
  if (name === 'Stern') return Block.Amethyst
  return Block.Sunlens
}

/** True on the ring wall and outside the south gate. */
export function onSkyRing(x: number, z: number, radius: number) {
  const distance = Math.hypot(x, z)
  if (distance < radius - .65 || distance > radius + .4) return false
  return !(z >= radius - 1 && Math.abs(x) <= 1)
}

export default definePrefab({
  lore: { stories: [
    'Im Himmelskreis fehlte bei der Einweihung der Nordstein. Ein Hirte rückte seinen Sitzblock an die richtige Stelle. Er hatte die Sterne von dort länger beobachtet als jeder Baumeister.',
  ] },
  id: 'observatory-2', name: 'Himmelskreis', family: 'observatory', residents: ['stargazer'], site: 'mountain',
  profile: { width: 8, length: 10, height: 6, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const ring = p.appearance('Kreis', radii)
  const markName = p.appearance('Himmelszeichen', marks)
  const rock = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const radius = circleRadius(ring)
  const stone = circleStone(rock)
  const mark = skyMark(markName)
  p.foundation(radius, radius + 1, p.palette.stone, -1)
  p.box(-radius, 1, -radius, radius, 4, radius + 1, Block.Air)
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    if (Math.hypot(x, z) <= radius) p.cell(x, 0, z, Block.GardenPaving)
    if (!onSkyRing(x, z, radius)) continue
    p.box(x, 1, z, x, 2, z, stone)
  }
  p.box(0, 1, 1 - radius, 0, 3, radius, Block.Air)
  p.box(-1, 1, radius, 1, 3, radius, Block.Air)
  p.box(0, 1, -radius, 0, 4, -radius, stone)
  p.cell(0, 5, -radius, mark)
  p.cell(radius, 2, 0, Block.DockBrass)
  p.cell(-radius, 2, 0, Block.DockBrass)
  p.cell(0, 0, 0, Block.CompassMosaic)
  p.cell(-2, 1, -1, stone)
  p.cell(-2, 2, -1, Block.GlowMoss)
  if (sealed) p.cell(0, 1, radius, Block.OakGate + p.rotation % 2)
  p.box(-1, 0, radius + 1, 1, 0, radius + 1, stone)
  approach(p, radius + 2)
  p.treasure(2, 1, 1, [
    { id: Item.Crystal, count: ring === 'Gross' ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(2, 2, 1, Block.FreightCrate)

  p.describe('Hofbreite', radius * 2 + 1)
  p.describe('Hoflänge', radius * 2 + 1)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', radius)
  p.describe('StandX', 1)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 2)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 1)
})
