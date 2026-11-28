import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { arch } from '../../../parts/arch'
import { cultivatedBed } from '../../../parts/cultivated-bed'
import { masonryWall } from '../../../parts/masonry-wall'
import { approach } from '../../../parts/regional/fittings'

const forms = ['Graben', 'Damm', 'Becken'] as const
const keeps = ['Links', 'Rechts', 'Nord'] as const

/** Stack the terrace cache so later tools can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Item.Hoe, count: 1 },
    { id: Block.CeramicJug, count: 1 },
  ]
  p.treasure(x, 1, z, loot)
  p.cell(x, 2, z, Block.FreightCrate)
  p.cell(x, 3, z, Block.PaperLantern)
}

/** Raise a clay bund and leave the center walk open. */
function bund(p: { cell: (x: number, y: number, z: number, block: number) => void },
  half: number, z: number, clay: number, tall: boolean) {
  for (let x = 1 - half; x < half; x++) {
    if (x === 0) continue
    p.cell(x, 1, z, clay)
    if (tall) p.cell(x, 2, z, clay)
  }
}

export default definePrefab({
  lore: { stories: [
    'Als der Lehm riss, stopften die Kinder die Spalten mit trockenem Gras. Nach dem Regen hielten ausgerechnet ihre Beete am längsten das Wasser.',
  ] },
  id: 'garden-6', name: 'Lehmterrassen', family: 'garden', residents: ['gardener'], site: 'field',
  profile: { width: 5, length: 7, height: 5, groundProbeReach: 12, maxGroundRelief: 6, requiresAccess: true },
  trimOffset: 4,
}, p => {
  const tight = p.appearance('Zuschnitt', ['Weit', 'Eng']) === 'Eng'
  const outerX = p.width - Number(tight)
  const outerZ = p.length - Number(tight)
  const form = p.appearance('Hof', forms)
  const keep = p.appearance('Fund', keeps)
  const plots = p.appearance('Ebenen', [2, 3])
  const age = p.appearance('Baualter', ['Junger Lehm', 'Alter Ziegel'])
  const condition = p.appearance('Erhaltung', ['Gepflegt', 'Verwildert', 'Lücke'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const clay = age === 'Junger Lehm' ? Block.AmberClay : Block.Brick
  const cornice = age === 'Junger Lehm' ? Block.AmberClay : p.palette.trim
  const worn = condition !== 'Gepflegt'
  const north = keep === 'Nord'
  const findSide = keep === 'Links' ? -1 : 1
  const doorX = north ? 0 : findSide * 2
  const doorZ = north ? (plots === 3 ? -2 : -1) : 3
  const standX = doorX
  const standZ = north ? doorZ - 1 : doorZ
  const chestX = north ? 1 : doorX
  const chestZ = north ? standZ : 4
  const wall = {
    halfSpan: outerX, height: 3, stone: clay, plinth: Block.CutStone, cornice,
    weathering: worn ? {
      stone: Block.MossCobble, chance: condition === 'Verwildert' ? .5 : .28,
      sample: (x: number, y: number) => p.roll(18, x, y),
    } : undefined,
  }

  p.foundation(outerX, outerZ, clay)
  p.box(1 - outerX, 0, 1 - outerZ, outerX - 1, 0, outerZ - 1, Block.SpringLoam)
  p.box(1 - outerX, 1, 1 - outerZ, outerX - 1, 3, outerZ - 1, Block.Air)
  for (const z of [-outerZ, outerZ]) p.place(masonryWall, [0, 1, z], wall)
  for (const x of [-outerX, outerX]) p.place(masonryWall, [x, 1, 0], { ...wall, halfSpan: outerZ }, 1)
  p.place(arch, [0, 0, outerZ], { halfWidth: 1, height: 3, material: clay })
  p.box(0, 1, outerZ, 0, 2, outerZ, Block.Air)
  for (const x of [-1, 1]) p.cell(x, 3, outerZ, Block.PaperLantern)

  p.place(cultivatedBed, [1 - outerX, 0, 1], { width: outerX - 1, depth: 3, worn: condition === 'Verwildert' })
  p.place(cultivatedBed, [1, 0, -1], { width: outerX - 1, depth: 2, worn: condition === 'Verwildert' })
  bund(p, outerX, 2, clay, form === 'Damm')
  if (plots === 3) bund(p, outerX, -2, clay, form === 'Damm')
  if (form === 'Graben') {
    for (const z of [-1, 0, 1]) {
      p.cell(2, 0, z, Block.Water)
      p.cell(2, 1, z, Block.Air)
    }
  }
  if (form === 'Becken') {
    for (const [x, z] of [[-2, 0], [-2, -1], [-1, 0]] as const) {
      p.cell(x, 0, z, Block.Water)
      p.cell(x, 1, z, Block.Air)
    }
  }
  for (let z = Math.min(standZ, 0); z <= outerZ; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (let x = 1 - outerX; x < outerX; x++) p.box(x, 1, doorZ, x, 2, doorZ, Block.Air)
  p.cell(1, 1, 4, Block.GlowMoss)
  if (worn) p.cell(3, 1, 2, Block.MossCobble)
  if (condition === 'Lücke') p.cell(-3, 1, 2, Block.Air)
  if (sealed) {
    const gate = north ? Block.OakGate + p.rotation % 2 : Block.OakGate + (p.rotation + 1) % 2
    p.cell(doorX, 1, doorZ, gate)
  }
  furnishCache(p, chestX, chestZ)

  p.describe('Hofbreite', outerX)
  p.describe('Hoflänge', outerZ)
  p.describe('Räume', plots)
  p.describe('TürX', doorX)
  p.describe('TürY', 1)
  p.describe('TürZ', doorZ)
  p.describe('StandX', standX)
  p.describe('StandY', 1)
  p.describe('StandZ', standZ)
  p.describe('KistenX', chestX)
  p.describe('KistenY', 1)
  p.describe('KistenZ', chestZ)
  approach(p, outerZ + 1)
})
