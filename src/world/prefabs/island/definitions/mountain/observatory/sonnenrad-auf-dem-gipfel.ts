import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const radii = ['Klein', 'Gross'] as const
const spokes = ['Kreuz', 'Acht'] as const
const hubs = ['Linse', 'Bernstein', 'Glut'] as const
const stones = ['Sandstein', 'Marmor', 'Messing'] as const

/** Radius of the sun wheel, open on the downhill spoke. */
export function wheelRadius(name: typeof radii[number]) { return name === 'Gross' ? 4 : 3 }

export function wheelStone(name: typeof stones[number]) {
  if (name === 'Marmor') return Block.Marble
  if (name === 'Messing') return Block.DockBrass
  return Block.SandstoneAshlar
}

export function wheelHub(name: typeof hubs[number]) {
  if (name === 'Bernstein') return Block.AmberAbbeyWindow
  if (name === 'Glut') return Block.Glow
  return Block.Sunlens
}

/** True on a spoke, never on the south path. */
export function onSpoke(x: number, z: number, radius: number, eight: boolean) {
  if (z > 0 && x === 0) return false
  const distance = Math.hypot(x, z)
  if (distance < 1.2 || distance > radius) return false
  if (x === 0 || z === 0) return true
  return eight && Math.abs(x) === Math.abs(z)
}

/** True on the rim and outside the south gate. */
export function onWheelRim(x: number, z: number, radius: number) {
  const distance = Math.hypot(x, z)
  if (distance < radius - .6 || distance > radius + .35) return false
  return !(z >= radius - 1 && Math.abs(x) <= 1)
}

export default definePrefab({
  lore: { stories: [
    'Als der Zeiger des Sonnenrads zerbrach, stellte ein Lehrling sich auf seinen Platz. An seinem Schatten konnten die Sennen den ganzen Nachmittag die Zeit ablesen.',
  ] },
  id: 'observatory-6', name: 'Sonnenrad auf dem Gipfel', family: 'observatory', residents: ['stargazer'], site: 'mountain',
  profile: { width: 6, length: 9, height: 5, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const ring = p.appearance('Rad', radii)
  const spokeName = p.appearance('Speichen', spokes)
  const hubName = p.appearance('Nabe', hubs)
  const rock = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const radius = wheelRadius(ring)
  const stone = wheelStone(rock)
  const eight = spokeName === 'Acht'
  p.foundation(radius, radius + 1, p.palette.stone, -1)
  p.box(-radius, 1, -radius, radius, 4, radius + 1, Block.Air)
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    if (Math.hypot(x, z) > radius + .35) continue
    if (Math.hypot(x, z) <= radius) p.cell(x, 0, z, Block.SandstoneAshlar)
    if (onWheelRim(x, z, radius) || onSpoke(x, z, radius, eight)) p.cell(x, 1, z, stone)
  }
  p.box(0, 1, 0, 0, 2, 0, stone)
  p.cell(0, 3, 0, wheelHub(hubName))
  p.box(0, 1, 1, 0, 3, radius + 1, Block.Air)
  p.cell(-2, 2, 0, Block.GlowMoss)
  if (sealed) p.cell(0, 1, radius, Block.OakGate + p.rotation % 2)
  p.box(-1, 0, radius + 1, 1, 0, radius + 1, stone)
  approach(p, radius + 2)
  p.treasure(1, 1, 2, [
    { id: Item.GoldIngot, count: ring === 'Gross' ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 2, Block.FreightCrate)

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
  p.describe('StandZ', 2)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 2)
  p.describe('MoosX', -2)
  p.describe('MoosY', 2)
  p.describe('MoosZ', 0)
})
