import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { slateGable } from '../../../parts/slate-gable'

const shelters = ['Offene Tränke', 'Kleine Laube', 'Windschutz'] as const
const keeps = ['Links', 'Rechts'] as const

/** Stack the trough cache so later traveler goods can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Block.CeramicJug, count: 1 },
    { id: Item.Rod, count: 2 + Math.floor(p.roll(61, x, z) * 2) },
    { id: Block.PaperLantern, count: 1 },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'Ein durstiger Reisender setzte sich zum Pferd an den Trog. Im Wasser sah er einen Funken vom eigenen Packen spiegeln. Er löschte den Brand mit dem Wasser, das er dem Tier hatte lassen wollen.',
  ] },
  id: 'well-2', name: 'Wanderertrog', family: 'well', residents: ['villager'], site: 'field',
  profile: { width: 6, length: 6, height: 6, groundProbeReach: 10, maxGroundRelief: 6, minimumDryRise: 3, requiresAccess: true },
  trimOffset: 1,
}, p => {
  const shelter = p.appearance('Rastplatz', shelters)
  const length = p.appearance('Troglänge', [3, 5, 7])
  const keep = p.appearance('Trogseite', keeps)
  const worn = p.appearance('Erhaltung', ['Gepflegt', 'Ausgetreten']) === 'Ausgetreten'
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const side = keep === 'Links' ? -1 : 1
  const { palette: { stone, beam, wood } } = p
  const basin = worn ? Block.MossCobble : Block.LimestoneAshlar
  const trough = side * 3
  const run = (length - 1) / 2
  const outerZ = p.length
  const doorX = side * 2
  const doorZ = 4
  const chestX = doorX
  const chestZ = 5

  p.foundation(p.width, outerZ, stone)
  p.box(1 - p.width, 0, 1 - outerZ, p.width - 1, 0, outerZ - 1, Block.GardenPaving)
  p.box(1 - p.width, 1, 1 - outerZ, p.width - 1, 3, outerZ - 1, Block.Air)
  p.box(trough, -1, -run - 1, trough, 0, run + 1, basin)
  p.box(trough, 0, -run, trough, 0, run, Block.Water)
  for (const x of [trough - 1, trough + 1]) p.box(x, 1, -run, x, 1, run, basin)
  p.cell(-side * 2, 1, 1, Block.UpholsteredBench)
  p.cell(0, 2, -2, Block.PaperLantern)
  if (shelter !== 'Offene Tränke') {
    for (const x of [-2, 2]) p.box(x, 1, -2, x, 3, -2, beam)
    if (shelter === 'Windschutz') p.box(-2, 1, -2, 2, 2, -2, wood)
    p.place(slateGable, [0, 0, -2], { width: 2, length: 1, eaves: 4, wall: wood, tile: Block.SlateRoof })
  }
  for (let z = 0; z <= outerZ; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (let x = side; x !== doorX; x += side) p.box(x, 1, doorZ, x, 2, doorZ, Block.Air)
  if (sealed) p.cell(doorX, 1, doorZ, Block.OakGate + (p.rotation + 1) % 2)
  else p.box(doorX, 1, doorZ, doorX, 2, doorZ, Block.Air)
  p.cell(1, 1, 3, Block.GlowMoss)
  if (worn) p.cell(-side, 1, 2, Block.MossCobble)
  furnishCache(p, chestX, chestZ)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', outerZ)
  p.describe('TrogX', trough)
  p.describe('Räume', shelter === 'Offene Tränke' ? 1 : 2)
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
