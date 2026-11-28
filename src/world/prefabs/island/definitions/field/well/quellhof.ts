import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const courses = ['Kurz', 'Lang'] as const
const keeps = ['Links', 'Rechts'] as const

/** Stack the spring cache so later vessels can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Block.CeramicJug, count: 1 },
    { id: p.palette.food.item, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Item.Rod, count: 1 },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
  p.cell(x, 3, z, Block.PaperLantern)
}

export default definePrefab({
  lore: { stories: [
    'Zwei Höfe teilten sich die Quelle und versperrten einander gern den Hahn. Die Kinder gruben eine offene Rinne dazwischen. Das Wasser kam bei beiden an, selbst wenn die Eltern stritten.',
  ] },
  id: 'well-7', name: 'Quellhof', family: 'well', residents: ['villager'], site: 'field',
  profile: { width: 6, length: 6, height: 6, groundProbeReach: 10, maxGroundRelief: 6, minimumDryRise: 3, requiresAccess: true },
  trimOffset: 6,
}, p => {
  const course = p.appearance('Rinne', courses)
  const keep = p.appearance('Quellseite', keeps)
  const crossing = p.appearance('Übergang', ['Trittsteine', 'Umweg'])
  const condition = p.appearance('Erhaltung', ['Klar', 'Bemoost', 'Versiegt'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const side = keep === 'Links' ? -1 : 1
  const { palette: { stone } } = p
  const run = course === 'Lang' ? 2 : 1
  const spring = side * 3
  const outerZ = p.length
  const doorX = side * 2
  const doorZ = 4
  const chestX = doorX
  const chestZ = 5

  p.foundation(p.width, outerZ, stone)
  p.box(1 - p.width, 0, 1 - outerZ, p.width - 1, 0, outerZ - 1, Block.GardenPaving)
  p.box(1 - p.width, 1, 1 - outerZ, p.width - 1, 3, outerZ - 1, Block.Air)
  for (let z = -1; z <= run; z++) {
    p.cell(spring, 0, z, condition === 'Versiegt' ? Block.MossCobble : Block.Water)
    p.cell(spring - side, 1, z, stone)
    p.cell(spring + side, 1, z, stone)
  }
  if (crossing === 'Trittsteine') p.cell(spring, 1, 0, stone)
  p.cell(spring, 1, -2, stone)
  p.cell(spring, 2, -2, condition === 'Bemoost' ? Block.MossCobble : Block.GlowMoss)
  p.cell(-side * 2, 1, 2, Block.CeramicJug)
  for (let z = 0; z <= outerZ; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (let x = side; x !== doorX; x += side) p.box(x, 1, doorZ, x, 2, doorZ, Block.Air)
  if (sealed) p.cell(doorX, 1, doorZ, Block.OakGate + (p.rotation + 1) % 2)
  else p.box(doorX, 1, doorZ, doorX, 2, doorZ, Block.Air)
  p.cell(1, 1, 2, Block.GlowMoss)
  furnishCache(p, chestX, chestZ)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', outerZ)
  p.describe('QuellX', spring)
  p.describe('Räume', 2)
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
