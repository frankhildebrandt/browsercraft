import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { slateGable } from '../../../parts/slate-gable'

const sizes = ['Klein', 'Groß'] as const
const covers = ['Kupferdach', 'Offenes Gestell'] as const
const keeps = ['Links', 'Rechts'] as const

/** Stack the cistern cache so later copper goods can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Item.CopperIngot, count: 1 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Block.CeramicJug, count: 1 },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
  p.cell(x, 3, z, Block.CopperLantern)
}

export default definePrefab({
  lore: { stories: [
    'Ein Klempner flickte das Leck mit dem Kupferstück aus seinem Sonntagsgürtel. Jahre später erkannte ihn sein Enkel am grünen Abdruck, als die Zisterne gereinigt wurde.',
  ] },
  id: 'well-6', name: 'Kupferzisterne', family: 'well', residents: ['villager'], site: 'field',
  profile: { width: 6, length: 6, height: 8, groundProbeReach: 10, maxGroundRelief: 6, minimumDryRise: 4, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const size = p.appearance('Becken', sizes)
  const cover = p.appearance('Abdeckung', covers)
  const keep = p.appearance('Schöpfseite', keeps)
  const condition = p.appearance('Erhaltung', ['Blank', 'Grünspan', 'Lücke'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const side = keep === 'Links' ? -1 : 1
  const { palette: { stone } } = p
  const copper = condition === 'Grünspan' ? Block.OxidizedCopper : Block.StormCopper
  const span = size === 'Groß' ? 2 : 1
  const tank = side * (span + 2)
  const outerZ = p.length
  const doorX = side * (span + 1)
  const doorZ = 3
  const chestX = doorX
  const chestZ = 4

  p.foundation(p.width, outerZ, stone)
  p.box(1 - p.width, 0, 1 - outerZ, p.width - 1, 0, outerZ - 1, Block.GardenPaving)
  p.box(1 - p.width, 1, 1 - outerZ, p.width - 1, 3, outerZ - 1, Block.Air)
  for (let x = tank - span; x <= tank + span; x++) for (let z = -span; z <= span; z++) {
    const edge = Math.abs(x - tank) === span || Math.abs(z) === span
    p.cell(x, 0, z, edge ? copper : Block.Water)
    if (edge) p.cell(x, 1, z, copper)
  }
  if (cover === 'Kupferdach') {
    p.place(slateGable, [tank, 0, 0], {
      width: span + 1, length: span, eaves: 5, wall: copper,
      tile: Block.CopperRoof, breach: condition === 'Lücke',
    })
  } else {
    for (const x of [tank - span - 1, tank + span + 1]) p.box(x, 2, 0, x, 4, 0, copper)
    p.box(tank - span - 1, 4, 0, tank + span + 1, 4, 0, copper)
  }
  p.cell(tank, 5, 0, Block.CopperLantern)
  p.cell(-side * 2, 1, 2, Block.CeramicJug)
  for (let z = 0; z <= outerZ; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (let x = side; x !== doorX; x += side) p.box(x, 1, doorZ, x, 2, doorZ, Block.Air)
  if (sealed) p.cell(doorX, 1, doorZ, Block.OakGate + (p.rotation + 1) % 2)
  else p.box(doorX, 1, doorZ, doorX, 2, doorZ, Block.Air)
  p.cell(1, 1, 2, Block.GlowMoss)
  furnishCache(p, chestX, chestZ)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', outerZ)
  p.describe('BeckenX', tank)
  p.describe('Räume', cover === 'Kupferdach' ? 2 : 1)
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
