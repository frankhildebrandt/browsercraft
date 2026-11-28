import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const rings = ['Klein', 'Mittel', 'Gross'] as const
const sights = ['Niedrig', 'Hoch', 'Doppelt'] as const
const stones = ['Kalk', 'Marmor', 'Sonnenstein'] as const

/** Radius of the sighting ring. */
export function ringRadius(name: typeof rings[number]) {
  if (name === 'Gross') return 4
  if (name === 'Mittel') return 3
  return 2
}

/** How tall the back sight stands before the lens. */
export function sightRise(name: typeof sights[number]) { return name === 'Hoch' ? 4 : 2 }

export function sightBlock(name: typeof stones[number]) {
  if (name === 'Marmor') return Block.Marble
  if (name === 'Sonnenstein') return Block.SandstoneAshlar
  return Block.LimestoneAshlar
}

/** True when a cell sits on the ring and outside the downhill opening. */
export function onRing(x: number, z: number, radius: number) {
  const distance = Math.hypot(x, z)
  if (distance < radius - .6 || distance > radius + .35) return false
  return !(z >= radius - 1 && Math.abs(x) <= 1)
}

export default definePrefab({
  lore: { stories: [
    'Der alte Schleifer verlor langsam das Augenlicht. Durch das schmale Visier sah er noch den hellen Saum der Sonne. Seine letzten Messungen diktiert hat er seiner Enkelin.',
  ] },
  id: 'observatory-1', name: 'Sonnenvisier', family: 'observatory', residents: ['stargazer'], site: 'mountain',
  profile: { width: 6, length: 9, height: 6, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const ring = p.appearance('Ring', rings)
  const sight = p.appearance('Visier', sights)
  const rock = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const radius = ringRadius(ring)
  const rise = sightRise(sight)
  const stone = sightBlock(rock)
  const { stone: footing } = p.palette
  p.foundation(radius, radius + 1, footing, -1)
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    if (Math.hypot(x, z) <= radius) p.cell(x, 0, z, footing)
    if (onRing(x, z, radius)) p.cell(x, 1, z, stone)
  }
  p.box(-1, 1, 1 - radius, 1, 3, radius, Block.Air)
  p.box(0, 1, -radius, 0, rise, -radius, stone)
  p.cell(0, rise + 1, -radius, Block.Sunlens)
  if (sight === 'Doppelt') {
    p.box(2, 1, 0, 2, 2, 0, stone)
    p.cell(2, 3, 0, Block.Sunlens)
  }
  p.cell(1, 2, 1, Block.GlowMoss)
  if (sealed) p.cell(0, 1, radius, Block.OakGate + p.rotation % 2)
  p.box(-1, 0, radius + 1, 1, 0, radius + 1, footing)
  p.box(-1, 1, radius + 1, 1, 3, radius + 1, Block.Air)
  for (let z = radius + 2; z <= radius + 8; z++) {
    const tread = radius + 2 - z
    for (const x of [0, 1]) p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
  }
  approach(p, radius + 2)
  p.treasure(1, 1, 0, [
    { id: Item.Sunprism, count: sight === 'Doppelt' ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, -1, Block.FreightCrate)

  p.describe('Hofbreite', radius * 2 + 1)
  p.describe('Hoflänge', radius * 2 + 1)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', radius)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 0)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 0)
})
