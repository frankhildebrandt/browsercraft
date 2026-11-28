import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const roofs = ['Laubdach', 'Lichte Krone', 'Offenes Becken'] as const
const sizes = ['Klein', 'Groß'] as const
const keeps = ['Links', 'Rechts'] as const
const leaves = ['Frisch', 'Herbst', 'Lücke'] as const

/** Stack the cistern cache so later leaf-court goods can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Block.CeramicJug, count: 1 },
    { id: p.palette.food.item, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'Das alte Laubdach tropfte nach jedem Schauer lange nach. Wer spät vom Feld kam, hörte daran schon von draußen, dass die Zisterne wieder voll war.',
  ] },
  id: 'well-3', name: 'Zisterne mit Laubdach', family: 'well', residents: ['villager'], site: 'field',
  profile: { width: 7, length: 6, height: 7, groundProbeReach: 10, maxGroundRelief: 6, minimumDryRise: 3, requiresAccess: true },
  trimOffset: 2,
}, p => {
  const roof = p.appearance('Dach', roofs)
  const size = p.appearance('Becken', sizes)
  const keep = p.appearance('Schöpfseite', keeps)
  const leaf = p.appearance('Laub', leaves)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const side = keep === 'Links' ? -1 : 1
  const { palette: { stone, beam, growth } } = p
  const span = size === 'Groß' ? 2 : 1
  const tank = side * 4
  const foliage = leaf === 'Herbst' ? Block.AutumnLeaves : growth
  const outerZ = p.length
  const doorX = side * 2
  const doorZ = 4
  const chestX = doorX
  const chestZ = 5

  p.foundation(p.width, outerZ, stone)
  p.box(1 - p.width, 0, 1 - outerZ, p.width - 1, 0, outerZ - 1, Block.GardenPaving)
  p.box(1 - p.width, 1, 1 - outerZ, p.width - 1, 3, outerZ - 1, Block.Air)
  for (let x = tank - span; x <= tank + span; x++) for (let z = -span; z <= span; z++) {
    const edge = Math.abs(x - tank) === span || Math.abs(z) === span
    p.cell(x, 0, z, edge ? stone : Block.Water)
    if (edge) p.cell(x, 1, z, leaf === 'Lücke' && z === span && x === tank ? Block.MossCobble : stone)
  }
  for (const dx of [-span, span]) for (const dz of [-span, span]) {
    p.box(tank + dx, 2, dz, tank + dx, 4, dz, beam)
  }
  if (roof === 'Offenes Becken') p.box(tank - span, 4, 0, tank + span, 4, 0, beam)
  else {
    for (let x = tank - span; x <= tank + span; x++) for (let z = -span; z <= span; z++) {
      const crown = roof === 'Lichte Krone'
      const gap = leaf === 'Lücke' && x === tank && z === 0
      const ring = Math.abs(x - tank) === span || Math.abs(z) === span
      if (gap || (crown && !ring)) continue
      p.cell(x, 5, z, foliage)
    }
  }
  p.cell(tank, 5, span, p.palette.light)
  for (let z = 0; z <= outerZ; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (let x = side; x !== doorX; x += side) p.box(x, 1, doorZ, x, 2, doorZ, Block.Air)
  if (sealed) p.cell(doorX, 1, doorZ, Block.OakGate + (p.rotation + 1) % 2)
  else p.box(doorX, 1, doorZ, doorX, 2, doorZ, Block.Air)
  p.cell(1, 1, 3, Block.GlowMoss)
  furnishCache(p, chestX, chestZ)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', outerZ)
  p.describe('BeckenX', tank)
  p.describe('Räume', roof === 'Offenes Becken' ? 1 : 2)
  p.describe('TürX', doorX)
  p.describe('TürY', 1)
  p.describe('TürZ', doorZ)
  p.describe('StandX', doorX)
  p.describe('StandY', 1)
  p.describe('StandZ', doorZ)
  p.describe('KistenX', chestX)
  p.describe('KistenY', 1)
  p.describe('KistenZ', chestZ)
  const stairs = Block.StoneStairs + (p.rotation + 2) % 4
  let step = 0
  for (let z = outerZ + 1; z <= outerZ + 10; z++) {
    const low = Math.min(p.ground(0, z), p.ground(1, z))
    if (low >= step) {
      for (const x of [0, 1]) p.box(x, low + 1, z, x, low + 4, z, Block.Air)
      p.access(0, z)
      break
    }
    for (const x of [0, 1]) {
      if (p.ground(x, z) < step) p.post(x, step - 1, z, stone)
      p.cell(x, step, z, stairs)
      p.box(x, step + 1, z, x, step + 4, z, Block.Air)
    }
    step -= 1
  }
})
