import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { arch } from '../../../parts/arch'
import { masonryWall } from '../../../parts/masonry-wall'
import { approach } from '../../../parts/regional/fittings'

const forms = ['Hecke', 'Dorn', 'Bruch'] as const
const ways = ['Links', 'Rechts', 'Wechsel', 'Mitte'] as const

/** The passage sits inside the hedge, never on the wall. */
function gapX(pattern: (typeof ways)[number], level: number, half: number) {
  if (pattern === 'Links') return 1 - half
  if (pattern === 'Rechts') return half - 1
  if (pattern === 'Mitte') return 0
  return level % 2 === 0 ? half - 1 : 1 - half
}

/** Stack the maze cache so later tools can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Item.Axe, count: 1 },
    { id: Block.CeramicJug, count: 1 },
  ]
  p.treasure(x, 1, z, loot)
  p.cell(x, 2, z, Block.FreightCrate)
  p.cell(x, 3, z, Block.PaperLantern)
}

export default definePrefab({
  lore: { stories: [
    'Mein Onkel verirrte sich im eigenen Beet und rief nach Hilfe. Eine Nachbarin fand ihn am Duft des Rosmarins. Als sie heirateten, ließ er die Wege genauso krumm.',
  ] },
  id: 'garden-5', name: 'Verwildertes Beetlabyrinth', family: 'garden', residents: ['gardener'], site: 'field',
  profile: { width: 5, length: 8, height: 5, groundProbeReach: 12, maxGroundRelief: 6, requiresAccess: true },
  trimOffset: 4,
}, p => {
  const tight = p.appearance('Zuschnitt', ['Weit', 'Eng']) === 'Eng'
  const w = 4 - Number(tight)
  const count = p.appearance('Hecken', [3, 4])
  const way = p.appearance('Gang', ways)
  const form = p.appearance('Hof', forms)
  const age = p.appearance('Baualter', ['Junger Putz', 'Alter Ziegel'])
  const condition = p.appearance('Erhaltung', ['Gepflegt', 'Verwildert', 'Lücke'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = age === 'Junger Putz' ? Block.Limestone : Block.FlemishBrick
  const cornice = age === 'Junger Putz' ? Block.StuccoCornice : p.palette.trim
  const hedge = form === 'Dorn' ? Block.CinderThorn : Block.OliveLeaves
  const worn = condition !== 'Gepflegt'
  const last = count - 1
  const doorX = gapX(way, last, w)
  const doorZ = 4 - 2 * last
  const standZ = doorZ - 1
  const chestX = doorX === 0 ? 1 : doorX - Math.sign(doorX)
  const wall = {
    halfSpan: w, height: 3, stone, plinth: Block.CutStone, cornice,
    weathering: worn ? {
      stone: Block.MossCobble, chance: condition === 'Verwildert' ? .5 : .28,
      sample: (x: number, y: number) => p.roll(18, x, y),
    } : undefined,
  }

  p.foundation(w, 6, stone)
  p.box(1 - w, 0, -4, w - 1, 0, 6, Block.GardenPaving)
  p.box(1 - w, 1, -4, w - 1, 2, 5, Block.Air)
  p.place(masonryWall, [0, 1, 6], wall)
  p.place(masonryWall, [0, 1, -4], wall)
  for (const x of [-w, w]) p.place(masonryWall, [x, 1, 1], { ...wall, halfSpan: 5 }, 1)
  p.place(arch, [0, 0, 6], { halfWidth: 1, height: 3, material: stone })
  p.box(0, 1, 6, 0, 2, 6, Block.Air)
  for (const x of [-1, 1]) p.cell(x, 3, 6, Block.PaperLantern)

  for (let level = 0; level < count; level++) {
    const z = 4 - 2 * level
    const gap = gapX(way, level, w)
    for (let x = 1 - w; x <= w - 1; x++) {
      if (x === gap) continue
      p.cell(x, 1, z, hedge)
      p.cell(x, 2, z, hedge)
    }
  }
  if (form === 'Bruch') p.box(-1, 1, 2, -1, 2, 2, Block.Air)
  p.cell(1, 1, 4, Block.GlowMoss)
  if (worn) p.cell(w, 1, 2, Block.MossCobble)
  if (condition === 'Lücke') p.cell(w, 2, 1, Block.Air)
  if (sealed) p.cell(doorX, 1, doorZ, Block.OakGate + p.rotation % 2)
  furnishCache(p, chestX, standZ)

  p.describe('Halb', w)
  p.describe('Hecken', count)
  p.describe('Räume', count)
  p.describe('TürX', doorX)
  p.describe('TürY', 1)
  p.describe('TürZ', doorZ)
  p.describe('StandX', doorX)
  p.describe('StandY', 1)
  p.describe('StandZ', standZ)
  p.describe('KistenX', chestX)
  p.describe('KistenY', 1)
  p.describe('KistenZ', standZ)
  approach(p, 7)
})
