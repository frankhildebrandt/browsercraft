import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { arch } from '../../../parts/arch'
import { masonryWall } from '../../../parts/masonry-wall'
import { approach } from '../../../parts/regional/fittings'
import { roadsideRoofs } from '../../../parts/roadside-wing'
import { slateGable } from '../../../parts/slate-gable'

const forms = ['Brunnenhof', 'Kiosk', 'Winterhalle'] as const
const keeps = ['Links', 'Rechts', 'Hinten'] as const

/** Place side chambers clear of the portal and of the optional back room. */
function chamberLine(count: number, outerZ: number, backStore: boolean) {
  const far = -outerZ + (backStore ? 6 : 4)
  const near = outerZ - 5
  const line = Array.from({ length: count }, (_, index) =>
    far + Math.round(index * (near - far) / Math.max(1, count - 1)))
  return [...new Set(line)]
}

/** Keep the kiosk off the chamber doors and off the moss marker beside the portal. */
function kioskRows(rooms: readonly number[], outerZ: number): readonly [number, number] {
  const blocked = new Set(rooms)
  for (let z = 1; z <= outerZ - 5; z++) {
    if (!blocked.has(z) && !blocked.has(-z)) return [-z, z]
  }
  const north = rooms[0] - 1
  return [north - 1, north]
}

/** Drop a divider only where two chambers leave a full block between them. */
function dividers(rooms: readonly number[]) {
  const walls: number[] = []
  for (let index = 1; index < rooms.length; index++) {
    const gap = rooms[index] - rooms[index - 1]
    if (gap >= 3) walls.push(rooms[index - 1] + Math.floor(gap / 2))
  }
  return walls
}

export default definePrefab({
  lore: { stories: [
    'Ein Treiber verlor hier den letzten Wasserschlauch. Drei Gäste teilten ihre Reste mit ihm. Zur nächsten Rast kam er mit einem Schlauch zurück, der vier Becher fasste.',
  ] },
  id: 'court-7', name: 'Karawanenrast', family: 'court', residents: ['villager'], site: 'field',
  profile: { width: 8, length: 8, height: 9, groundProbeReach: 14, maxGroundRelief: 6, requiresAccess: true },
  trimOffset: 7,
}, p => {
  const tight = p.appearance('Zuschnitt', ['Weit', 'Eng']) === 'Eng'
  const outerX = p.width - Number(tight)
  const outerZ = p.length - Number(tight)
  const count = p.appearance('Kammern', [2, 3])
  const form = p.appearance('Hofmitte', forms)
  const keep = p.appearance('Vorrat', keeps)
  const age = p.appearance('Baualter', ['Junger Ziegel', 'Alter Bruchstein'])
  const condition = p.appearance('Erhaltung', ['Intakt', 'Verwittert', 'Eingestürztes Dach'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Steintor']) === 'Steintor'
  const roofName = p.appearance('Dachdeckung', roadsideRoofs)
  const stone = age === 'Junger Ziegel' ? Block.FlemishBrick : p.palette.stone
  const tile = roofName === 'Tonziegel' ? Block.ClayRoof : Block.SlateRoof
  const deck = roofName === 'Tonziegel' ? Block.Brick : Block.SlateAshlar
  const backStore = keep === 'Hinten'
  const storeSide = keep === 'Links' ? -1 : 1
  const rooms = chamberLine(count, outerZ, backStore)
  const storeZ = rooms[0]
  const worn = condition !== 'Intakt'
  const weathering = worn ? {
    stone: Block.MossCobble, chance: condition === 'Verwittert' ? .5 : .28,
    sample: (x: number, y: number) => p.roll(18, x, y),
  } : undefined
  const wall = { halfSpan: outerX, height: 5, stone, plinth: Block.CutStone, cornice: p.palette.trim, weathering }
  const sideWall = { ...wall, halfSpan: outerZ }
  const inner = { ...sideWall, halfSpan: outerZ - 2, height: 4, weathering: undefined }

  p.foundation(outerX, outerZ, stone)
  p.box(-outerX, 0, -outerZ, outerX, 0, outerZ, stone)
  for (let x = -outerX; x <= outerX; x++) for (let z = -outerZ; z <= outerZ; z++) {
    if (Math.abs(x) <= 2 && (x + z) % 2 === 0) p.cell(x, 0, z, Block.GardenPaving)
  }
  p.cell(0, 0, 0, Block.CompassMosaic)
  p.box(-outerX + 1, 1, -outerZ + 1, outerX - 1, 6, outerZ - 1, Block.Air)
  for (const z of [-outerZ, outerZ]) p.place(masonryWall, [0, 1, z], wall)
  for (const x of [-outerX, outerX]) p.place(masonryWall, [x, 1, 0], sideWall, 1)
  for (const side of [-1, 1] as const) {
    p.place(masonryWall, [side * 3, 1, 0], inner, 1)
    const roofHalf = Math.ceil((outerX - 3) / 2)
    p.place(slateGable, [side * (3 + roofHalf), 0, 0], {
      width: roofHalf, length: outerZ - 2, eaves: 5, wall: stone, underlay: deck, tile, flatCourse: deck,
      breach: condition === 'Eingestürztes Dach' && side !== storeSide,
    })
  }
  for (const z of dividers(rooms)) {
    for (const side of [-1, 1] as const) p.box(side * 4, 1, z, side * (outerX - 1), 4, z, stone)
  }
  if (form === 'Winterhalle') {
    const hall = Math.max(2, Math.floor(outerZ / 3))
    p.place(slateGable, [0, 0, -outerZ + hall + 1], {
      width: 3, length: hall, eaves: 5, wall: stone, underlay: deck, tile, flatCourse: deck,
    })
  }
  p.place(arch, [0, 0, outerZ], { halfWidth: 2, height: 4, material: stone })
  p.box(-1, 1, outerZ, 1, 3, outerZ, Block.Air)
  for (const x of [-2, 2]) p.cell(x, 3, outerZ, Block.CopperLantern)
  if (condition === 'Intakt') p.box(-2, 4, 3, 2, 4, outerZ - 3, Block.CanvasOchre)

  let doorX = storeSide * 3
  let doorZ = storeZ
  let standX = storeSide * (outerX - 2)
  let standZ = storeZ
  let chestX = storeSide * (outerX - 1)
  let chestZ = storeZ
  if (backStore) {
    doorX = 0
    doorZ = -outerZ + 4
    chestZ = doorZ - 2
    standX = 0
    standZ = chestZ
    chestX = 1
    p.box(-outerX, 1, doorZ, outerX, 4, doorZ, stone)
    p.box(0, 1, doorZ, 0, 3, doorZ, Block.Air)
  }
  for (const side of [-1, 1] as const) {
    for (const z of rooms) {
      const store = !backStore && side === storeSide && z === storeZ
      p.box(side * 3, 1, z, side * 3, 3, z, Block.Air)
      if (store && sealed) p.cell(side * 3, 1, z, Block.StoneGate + (p.rotation + 1) % 2)
      if (store) furnishStore(p, side * (outerX - 1), z)
      else furnishBay(p, side, outerX, z)
    }
  }
  if (backStore) {
    if (sealed) p.cell(0, 1, doorZ, Block.StoneGate + p.rotation % 2)
    furnishStore(p, chestX, chestZ)
    p.cell(-1, 1, chestZ, Block.CeramicJug)
    p.cell(-1, 1, chestZ - 1, Block.HayBale)
  }
  const marker = outerZ - 4
  if (form === 'Kiosk') {
    const [north, south] = kioskRows(rooms, outerZ)
    for (const x of [-2, 2]) for (const z of [north, south]) p.box(x, 1, z, x, 3, z, Block.GraniteColumn)
    p.box(-2, 4, north, 2, 4, south, deck)
  }
  if (form === 'Brunnenhof') {
    p.cell(-2, 1, marker, Block.Water)
    p.cell(-2, 2, marker, Block.CeramicJug)
  } else p.cell(-2, 1, marker, Block.CeramicJug)
  p.cell(2, 1, marker, Block.GlowMoss)
  if (condition === 'Eingestürztes Dach') p.cell(-storeSide * (outerX - 1), 1, outerZ - 2, Block.MossCobble)
  p.describe('Hofbreite', outerX)
  p.describe('Hoflänge', outerZ)
  p.describe('Räume', rooms.length * 2 + Number(backStore))
  p.describe('TürX', doorX)
  p.describe('TürZ', doorZ)
  p.describe('StandX', standX)
  p.describe('StandZ', standZ)
  p.describe('KistenX', chestX)
  p.describe('KistenZ', chestZ)
  approach(p, outerZ + 1)
})

/** Stack the caravan cache so later goods can be added to one list. */
function furnishStore(p: { treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void; cell: (x: number, y: number, z: number, block: number) => void; roll: (tag: number, x?: number, z?: number) => number }, x: number, z: number) {
  const loot = [
    { id: Item.CopperIngot, count: 1 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Block.Torch, count: 2 + Math.floor(p.roll(62, x, z) * 3) },
    { id: Block.CeramicJug, count: 1 },
  ]
  p.treasure(x, 1, z, loot)
  p.cell(x, 2, z, Block.FreightCrate)
  p.cell(x, 3, z, Block.CopperLantern)
}

/** Leave hay, a seat and a jug in a bay that is not the locked cache. */
function furnishBay(p: { cell: (x: number, y: number, z: number, block: number) => void }, side: number, outerX: number, z: number) {
  p.cell(side * (outerX - 1), 1, z, Block.HayBale)
  p.cell(side * (outerX - 1), 2, z, Block.CeramicJug)
  p.cell(side * (outerX - 2), 1, z, Block.WoodenSeat)
}
