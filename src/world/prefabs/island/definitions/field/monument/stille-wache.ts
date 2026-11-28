import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { arch } from '../../../parts/arch'
import { masonryWall } from '../../../parts/masonry-wall'
import { approach } from '../../../parts/regional/fittings'

const forms = ['Glocke', 'Bankwacht', 'Gitterhof'] as const
const keeps = ['Links', 'Rechts', 'Nord'] as const

/** Stack the vigil cache so later offerings can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 1 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Block.MourningBell, count: 1 },
    { id: Item.Crystal, count: 1 },
  ]
  p.treasure(x, 1, z, loot)
  p.cell(x, 2, z, Block.FreightCrate)
  p.cell(x, 3, z, Block.PaperLantern)
}

export default definePrefab({
  lore: { stories: [
    'Unser stiller Wächter trug einst eine Glocke. Nachts nahm ihn ein Junge beim Wort und schlief zu seinen Füßen. Am Morgen gab ihm der wirkliche Wächter eine Decke.',
  ] },
  id: 'monument-6', name: 'Stille Wache', family: 'monument', site: 'field',
  profile: { width: 5, length: 7, height: 6, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const tight = p.appearance('Zuschnitt', ['Weit', 'Eng']) === 'Eng'
  const outerX = p.width - Number(tight)
  const outerZ = p.length - Number(tight)
  const form = p.appearance('Hof', forms)
  const keep = p.appearance('Fund', keeps)
  const age = p.appearance('Baualter', ['Junger Putz', 'Alter Ziegel'])
  const condition = p.appearance('Erhaltung', ['Gepflegt', 'Verwildert', 'Lücke'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = age === 'Junger Putz' ? Block.Limestone : Block.FlemishBrick
  const cornice = age === 'Junger Putz' ? Block.StuccoCornice : p.palette.trim
  const worn = condition !== 'Gepflegt'
  const north = keep === 'Nord'
  const findSide = keep === 'Links' ? -1 : 1
  const doorX = north ? 0 : findSide * 2
  const doorZ = north ? -1 : 0
  const standZ = north ? -2 : 0
  const chestX = north ? 1 : doorX
  const chestZ = north ? -2 : 1
  const wall = {
    halfSpan: outerX, height: 3, stone, plinth: Block.CutStone, cornice,
    weathering: worn ? {
      stone: Block.MossCobble, chance: condition === 'Verwildert' ? .5 : .28,
      sample: (x: number, y: number) => p.roll(18, x, y),
    } : undefined,
  }

  p.foundation(outerX, outerZ, stone)
  p.box(1 - outerX, 0, 1 - outerZ, outerX - 1, 0, outerZ - 1, Block.GardenPaving)
  p.cell(0, 0, 0, Block.CompassMosaic)
  p.box(1 - outerX, 1, 1 - outerZ, outerX - 1, 3, outerZ - 1, Block.Air)
  for (const z of [-outerZ, outerZ]) p.place(masonryWall, [0, 1, z], wall)
  for (const x of [-outerX, outerX]) p.place(masonryWall, [x, 1, 0], { ...wall, halfSpan: outerZ }, 1)
  p.place(arch, [0, 0, outerZ], { halfWidth: 1, height: 3, material: stone })
  p.box(0, 1, outerZ, 0, 2, outerZ, Block.Air)
  for (const x of [-1, 1]) p.cell(x, 3, outerZ, Block.PaperLantern)

  p.cell(-2, 1, 2, Block.CeramicJug)
  if (form === 'Glocke') {
    p.cell(2, 1, 2, Block.CutStone)
    p.cell(2, 2, 2, Block.MourningBell)
  } else if (form === 'Bankwacht') {
    p.cell(2, 1, 2, Block.WoodenSeat)
    p.cell(2, 1, 3, Block.CeramicJug)
  } else {
    for (const z of [2, 3]) p.cell(2, 1, z, Block.IronFence)
    p.cell(2, 2, 2, Block.MourningBell)
  }
  for (let z = Math.min(standZ, 0); z <= outerZ; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (let x = 1 - outerX; x < outerX; x++) p.box(x, 1, doorZ, x, 2, doorZ, Block.Air)
  p.cell(1, 1, 3, Block.GlowMoss)
  if (worn) p.cell(outerX, 1, 2, Block.MossCobble)
  if (condition === 'Lücke') p.cell(outerX, 2, 1, Block.Air)
  if (sealed) {
    const gate = north ? Block.OakGate + p.rotation % 2 : Block.OakGate + (p.rotation + 1) % 2
    p.cell(doorX, 1, doorZ, gate)
  }
  furnishCache(p, chestX, chestZ)

  p.describe('Hofbreite', outerX)
  p.describe('Hoflänge', outerZ)
  p.describe('Räume', form === 'Gitterhof' ? 3 : 2)
  p.describe('TürX', doorX)
  p.describe('TürY', 1)
  p.describe('TürZ', doorZ)
  p.describe('StandX', doorX)
  p.describe('StandY', 1)
  p.describe('StandZ', standZ)
  p.describe('KistenX', chestX)
  p.describe('KistenY', 1)
  p.describe('KistenZ', chestZ)
  approach(p, outerZ + 1)
})
