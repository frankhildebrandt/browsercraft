import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { arch } from '../../../parts/arch'
import { masonryWall } from '../../../parts/masonry-wall'
import { approach } from '../../../parts/regional/fittings'

const forms = ['Kieshof', 'Steinreihe', 'Veranda'] as const
const keeps = ['Links', 'Rechts', 'Nord'] as const

/** Stack the shrine cache so later tools can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, y: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Item.StonePick, count: 1 },
    { id: Block.CeramicJug, count: 1 },
  ]
  p.treasure(x, y, z, loot)
  p.cell(x, y + 1, z, Block.FreightCrate)
  p.cell(x, y + 2, z, Block.PaperLantern)
}

/** Drop a standing stone unless that cell is the walk, the moss, or the cache. */
function placeStone(p: { cell: (x: number, y: number, z: number, block: number) => void },
  x: number, z: number, tall: boolean, blocked: (x: number, z: number) => boolean) {
  if (blocked(x, z)) return
  p.cell(x, 1, z, Block.GraniteColumn)
  if (tall) p.cell(x, 2, z, Block.GraniteColumn)
}

export default definePrefab({
  lore: { stories: [
    'Der Steingarten war einst ein viel zu steiniger Acker. Die Pächterin drehte jeden Brocken auf die warme Seite und zog zwischen ihnen die ersten frühen Kräuter.',
  ] },
  id: 'garden-3', name: 'Steingarten', family: 'garden', residents: ['gardener'], site: 'field',
  profile: { width: 5, length: 7, height: 6, groundProbeReach: 12, maxGroundRelief: 6, requiresAccess: true },
  trimOffset: 4,
}, p => {
  const tight = p.appearance('Zuschnitt', ['Weit', 'Eng']) === 'Eng'
  const outerX = p.width - Number(tight)
  const outerZ = p.length - Number(tight)
  const form = p.appearance('Hof', forms)
  const keep = p.appearance('Fund', keeps)
  const niches = p.appearance('Nischen', [1, 2])
  const age = p.appearance('Baualter', ['Junger Putz', 'Alter Ziegel'])
  const condition = p.appearance('Erhaltung', ['Gepflegt', 'Verwildert', 'Lücke'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = age === 'Junger Putz' ? Block.Limestone : Block.FlemishBrick
  const cornice = age === 'Junger Putz' ? Block.StuccoCornice : p.palette.trim
  const worn = condition !== 'Gepflegt'
  const wild = condition === 'Verwildert'
  const veranda = form === 'Veranda'
  const north = keep === 'Nord'
  const findSide = keep === 'Links' ? -1 : 1
  const feet = veranda && north ? 2 : 1
  const doorX = north ? 0 : findSide * (outerX - 2)
  const doorZ = north ? -outerZ + 3 : 0
  const standX = doorX
  const standZ = north ? -outerZ + 2 : 0
  const chestX = north ? 1 : doorX
  const chestZ = north ? standZ : 1
  const rooms = 2 + Number(veranda) + Number(niches === 2)
  const weathering = worn ? {
    stone: Block.MossCobble, chance: wild ? .5 : .28,
    sample: (x: number, y: number) => p.roll(18, x, y),
  } : undefined
  const wall = { halfSpan: outerX, height: 3, stone, plinth: Block.CutStone, cornice, weathering }
  const sideWall = { ...wall, halfSpan: outerZ }

  p.foundation(outerX, outerZ, stone)
  p.box(1 - outerX, 0, 1 - outerZ, outerX - 1, 0, outerZ - 1, Block.ShellGravel)
  p.box(1 - outerX, 1, 1 - outerZ, outerX - 1, 3, outerZ - 1, Block.Air)
  for (const z of [-outerZ, outerZ]) p.place(masonryWall, [0, 1, z], wall)
  for (const x of [-outerX, outerX]) p.place(masonryWall, [x, 1, 0], sideWall, 1)
  p.place(arch, [0, 0, outerZ], { halfWidth: 1, height: 3, material: stone })
  p.box(0, 1, outerZ, 0, 2, outerZ, Block.Air)
  for (const x of [-1, 1]) p.cell(x, 3, outerZ, Block.PaperLantern)

  const blocked = (x: number, z: number) => x === 0 || (x === 1 && z === 2) ||
    (x === chestX && z === chestZ) || (x === doorX && z === doorZ)
  const posts = form === 'Veranda' ? [[2, 2], [-2, 2]] : [[2, 2], [-2, 2], [2, -2], [-2, -2]]
  for (const [x, z] of posts) placeStone(p, x, z, form === 'Steinreihe', blocked)

  if (veranda) {
    p.box(1 - outerX, 1, -outerZ + 1, outerX - 1, 1, -2, Block.ShellGravel)
    p.box(1 - outerX, 2, -outerZ + 1, outerX - 1, 4, -2, Block.Air)
    p.cell(0, 1, -1, Block.StoneStairs + (p.rotation + 2) % 4)
    for (let z = -outerZ + 2; z <= -2; z++) p.box(0, 2, z, 0, 3, z, Block.Air)
  } else {
    for (let z = -outerZ + 2; z <= -1; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  }
  for (let z = 0; z <= outerZ; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (let x = 1 - outerX; x < outerX; x++) p.box(x, 1, 0, x, 2, 0, Block.Air)

  if (niches === 2) {
    const bay = -findSide * (outerX - 2)
    p.box(bay, 1, 2, bay, 2, 2, Block.Air)
    if (!blocked(bay, 3)) p.cell(bay, 1, 3, Block.GraniteColumn)
  }
  if (sealed) {
    const gate = north ? Block.OakGate + p.rotation % 2 : Block.OakGate + (p.rotation + 1) % 2
    p.cell(doorX, feet, doorZ, gate)
  }
  furnishCache(p, chestX, feet, chestZ)
  p.cell(1, 1, 2, Block.GlowMoss)
  if (worn) p.cell(outerX, 1, 2, Block.MossCobble)
  if (condition === 'Lücke') p.cell(outerX, 2, 1, Block.Air)

  p.describe('Hofbreite', outerX)
  p.describe('Hoflänge', outerZ)
  p.describe('Räume', rooms)
  p.describe('TürX', doorX)
  p.describe('TürY', feet)
  p.describe('TürZ', doorZ)
  p.describe('StandX', standX)
  p.describe('StandY', feet)
  p.describe('StandZ', standZ)
  p.describe('KistenX', chestX)
  p.describe('KistenY', feet)
  p.describe('KistenZ', chestZ)
  approach(p, outerZ + 1)
})
