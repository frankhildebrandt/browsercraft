import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { arch } from '../../../parts/arch'
import { cultivatedBed } from '../../../parts/cultivated-bed'
import { masonryWall } from '../../../parts/masonry-wall'
import { approach } from '../../../parts/regional/fittings'
import { slateGable } from '../../../parts/slate-gable'

const forms = ['Parterre', 'Laubengang', 'Pavillon'] as const
const keeps = ['Links', 'Rechts', 'Nord'] as const

/** Stack the garden cache so later goods can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Item.Shovel, count: 1 },
    { id: Block.CeramicJug, count: 1 },
  ]
  p.treasure(x, 1, z, loot)
  p.cell(x, 2, z, Block.FreightCrate)
  p.cell(x, 3, z, Block.PaperLantern)
  p.cell(x, 1, z + Math.sign(z || 1), Block.CeramicJug)
}

export default definePrefab({
  lore: { stories: [
    'Unsere Großmutter mischte versehentlich Bohnen und Blumensamen. Der Hof roch wunderbar, und zum ersten Mal kamen genug Bienen für eine zweite Ernte.',
    'Früher brachten Brautpaare hier je eine Handvoll Samen aus ihren Elternhäusern zusammen. Kein Beet sah aus wie das nächste.',
  ] },
  id: 'garden-7', name: 'Hofgarten', family: 'garden', residents: ['gardener'], site: 'field',
  profile: { width: 7, length: 9, height: 7, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 6,
}, p => {
  const tight = p.appearance('Zuschnitt', ['Weit', 'Eng']) === 'Eng'
  const outerX = p.width - Number(tight)
  const outerZ = p.length - Number(tight)
  const form = p.appearance('Beet', forms)
  const keep = p.appearance('Fund', keeps)
  const age = p.appearance('Baualter', ['Junger Putz', 'Alter Ziegel'])
  const condition = p.appearance('Erhaltung', ['Gepflegt', 'Verwildert', 'Lücke'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = age === 'Junger Putz' ? Block.Limestone : Block.FlemishBrick
  const cornice = age === 'Junger Putz' ? Block.StuccoCornice : p.palette.trim
  const worn = condition !== 'Gepflegt'
  const wild = condition === 'Verwildert'
  const northZ = -outerZ + 2
  const northDoor = -outerZ + 4
  const findSide = keep === 'Links' ? -1 : 1
  const northFind = keep === 'Nord'
  const weathering = worn ? {
    stone: Block.MossCobble, chance: wild ? .5 : .28,
    sample: (x: number, y: number) => p.roll(18, x, y),
  } : undefined
  const wall = { halfSpan: outerX, height: 3, stone, plinth: Block.CutStone, cornice, weathering }
  const sideWall = { ...wall, halfSpan: outerZ }
  const bedWidth = outerX - 2
  const bedDepth = outerZ - 2

  p.foundation(outerX, outerZ, stone)
  p.box(1 - outerX, 0, 1 - outerZ, outerX - 1, 0, outerZ - 1, Block.GardenPaving)
  p.cell(0, 0, 0, Block.CompassMosaic)
  p.box(-outerX + 1, 1, -outerZ + 1, outerX - 1, 5, outerZ - 1, Block.Air)
  for (const z of [-outerZ, outerZ]) p.place(masonryWall, [0, 1, z], wall)
  for (const x of [-outerX, outerX]) p.place(masonryWall, [x, 1, 0], sideWall, 1)
  p.place(arch, [0, 0, outerZ], { halfWidth: 1, height: 3, material: stone })
  p.box(0, 1, outerZ, 0, 2, outerZ, Block.Air)
  for (const x of [-1, 1]) p.cell(x, 2, outerZ, Block.PaperLantern)

  for (const side of [-1, 1] as const) for (const end of [-1, 1] as const) {
    p.place(cultivatedBed, [side < 0 ? 1 - outerX : 2, 0, end < 0 ? 2 - outerZ : 1], {
      width: bedWidth, depth: bedDepth, worn: wild,
    })
  }
  if (form === 'Parterre') {
    for (let z = -outerZ + 2; z <= outerZ - 2; z++) {
      if (z === 0 || (condition === 'Lücke' && Math.abs(z) < 2)) continue
      for (const side of [-1, 1] as const) {
        if (side === 1 && z === 2) p.cell(side, 1, z, Block.GlowMoss)
        else p.cell(side, 1, z, Block.OliveLeaves)
      }
    }
  } else {
    p.cell(1, 1, 2, Block.GlowMoss)
    for (const side of [-1, 1] as const) {
      for (let z = -outerZ + 3; z <= outerZ - 3; z += 3) {
        if (z === 0 || (side === 1 && z === 2)) continue
        p.box(side, 1, z, side, 3, z, Block.GraniteColumn)
      }
    }
    if (form === 'Laubengang') {
      for (let z = -outerZ + 3; z <= outerZ - 3; z++) {
        if (condition === 'Lücke' && Math.abs(z) < 2) continue
        p.cell(0, 4, z, Block.CanvasOchre)
      }
    }
  }
  if (form === 'Pavillon') {
    p.place(slateGable, [0, 0, -outerZ + 3], {
      width: 3, length: 2, eaves: 4, wall: stone, underlay: Block.SlateAshlar,
      tile: Block.SlateRoof, flatCourse: Block.SlateAshlar, breach: condition === 'Lücke',
    })
  }

  for (let z = -outerZ + 1; z <= outerZ; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (let x = 1 - outerX; x <= outerX - 1; x++) p.box(x, 1, 0, x, 2, 0, Block.Air)
  p.box(0, 1, northDoor, 0, 2, northDoor, Block.Air)

  const doorX = northFind ? 0 : findSide * 3
  const doorZ = northFind ? northDoor : 0
  const standX = northFind ? 0 : findSide * (outerX - 2)
  const standZ = northFind ? northZ : 0
  const chestX = northFind ? 1 : findSide * (outerX - 2)
  const chestZ = northFind ? northZ : 1
  if (sealed) {
    const gate = northFind ? Block.OakGate + p.rotation % 2 : Block.OakGate + (p.rotation + 1) % 2
    p.cell(doorX, 1, doorZ, gate)
  }
  furnishCache(p, chestX, chestZ)
  p.cell(2, 1, 2, Block.StonePlanter)
  if (worn) p.cell(outerX - 1, 1, outerZ - 2, Block.MossCobble)

  p.describe('Hofbreite', outerX)
  p.describe('Hoflänge', outerZ)
  p.describe('Räume', 3)
  p.describe('TürX', doorX)
  p.describe('TürZ', doorZ)
  p.describe('StandX', standX)
  p.describe('StandZ', standZ)
  p.describe('KistenX', chestX)
  p.describe('KistenZ', chestZ)
  p.describe('NordZ', northZ)
  approach(p, outerZ + 1)
})
