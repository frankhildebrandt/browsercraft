import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { arch } from '../../../parts/arch'
import { masonryWall } from '../../../parts/masonry-wall'
import { approach } from '../../../parts/regional/fittings'
import { slateGable } from '../../../parts/slate-gable'

const shades = ['Myrten', 'Laubengang', 'Kreuzgang'] as const
const keeps = ['Nord', 'Links', 'Rechts'] as const

/** Sit the niches beside the pool, clear of the portal and the north salon. */
function nicheLine(count: number) {
  return count === 1 ? [0] : [-2, 2]
}

/** Stack the garden cache so later goods can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
}, x: number, z: number) {
  const loot = [
    { id: Item.SilverIngot, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: Block.CeramicJug, count: 1 },
    { id: Item.AmberApricots, count: 2 + Math.floor(p.roll(62, x, z) * 3) },
  ]
  p.treasure(x, 1, z, loot)
  p.cell(x, 2, z, Block.FreightCrate)
  p.cell(x, 3, z, Block.PaperLantern)
  p.cell(x, 1, z + 1, Block.CeramicJug)
}

/** Leave a seat and a jug in a niche that is not the locked cache. */
function furnishNiche(p: { cell: (x: number, y: number, z: number, block: number) => void }, x: number, z: number) {
  p.cell(x, 1, z, Block.WoodenSeat)
  p.cell(x, 2, z, Block.CeramicJug)
}

export default definePrefab({
  lore: { stories: [
    'Eine Näherin spannte im Hof ein Tuch über den Kinderwagen. Nachbarn brachten Stoffreste, bis der ganze Hof im Schatten lag. Mittags aßen alle darunter.',
  ] },
  id: 'court-1', name: 'Schattiger Innenhof', family: 'court', residents: ['villager'], site: 'field',
  profile: { width: 7, length: 10, height: 8, groundProbeReach: 14, maxGroundRelief: 6, requiresAccess: true },
  trimOffset: 4,
}, p => {
  const tight = p.appearance('Zuschnitt', ['Weit', 'Eng']) === 'Eng'
  const outerX = p.width - Number(tight)
  const outerZ = p.length - Number(tight)
  const niches = nicheLine(p.appearance('Nischen', [1, 2]))
  const shade = p.appearance('Schatten', shades)
  const keep = p.appearance('Fund', keeps)
  const age = p.appearance('Baualter', ['Junger Putz', 'Alter Ziegel'])
  const condition = p.appearance('Erhaltung', ['Intakt', 'Verwittert', 'Lichte Bresche'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = age === 'Junger Putz' ? Block.Limestone : Block.FlemishBrick
  const cornice = age === 'Junger Putz' ? Block.StuccoCornice : p.palette.trim
  const worn = condition !== 'Intakt'
  const pool = outerZ - 6
  const doorZ = -outerZ + 4
  const standZ = -outerZ + 2
  const findZ = niches[niches.length - 1]
  const findSide = keep === 'Links' ? -1 : 1
  const northFind = keep === 'Nord'
  const weathering = worn ? {
    stone: Block.MossCobble, chance: condition === 'Verwittert' ? .5 : .28,
    sample: (x: number, y: number) => p.roll(18, x, y),
  } : undefined
  const wall = { halfSpan: outerX, height: 5, stone, plinth: Block.CutStone, cornice, weathering }
  const sideWall = { ...wall, halfSpan: outerZ }

  p.foundation(outerX, outerZ, stone)
  p.box(-outerX, 0, -outerZ, outerX, 0, outerZ, stone)
  for (let x = -outerX; x <= outerX; x++) for (let z = -outerZ; z <= outerZ; z++) {
    if (Math.abs(x) >= 2 && (x + z) % 2 === 0) p.cell(x, 0, z, Block.GardenPaving)
  }
  p.cell(0, 0, outerZ - 2, Block.CompassMosaic)
  p.box(-outerX + 1, 1, -outerZ + 1, outerX - 1, 6, outerZ - 1, Block.Air)
  for (const z of [-outerZ, outerZ]) p.place(masonryWall, [0, 1, z], wall)
  for (const x of [-outerX, outerX]) p.place(masonryWall, [x, 1, 0], sideWall, 1)
  p.place(arch, [0, 0, outerZ], { halfWidth: 2, height: 4, material: stone })
  p.box(-1, 1, outerZ, 1, 3, outerZ, Block.Air)
  for (const x of [-2, 2]) p.cell(x, 3, outerZ, Block.PaperLantern)

  for (const side of [-1, 1] as const) {
    for (let z = -outerZ + 5; z <= outerZ - 3; z++) {
      if (niches.includes(z)) continue
      p.box(side * 3, 1, z, side * 3, 4, z, stone)
    }
  }
  p.box(-outerX, 1, doorZ, outerX, 4, doorZ, stone)
  p.box(0, 1, doorZ, 0, 3, doorZ, Block.Air)

  for (let z = -pool; z <= pool; z++) p.cell(0, 1, z, Block.Water)
  p.cell(1, 1, 0, Block.GlowMoss)
  if (shade === 'Myrten') {
    for (let z = -pool; z <= pool; z++) for (const side of [-1, 1] as const) {
      if (condition === 'Lichte Bresche' && Math.abs(z) < 2) continue
      if (side === 1 && z === 0) p.cell(side, 2, z, Block.OliveLeaves)
      else {
        p.cell(side, 1, z, Block.OliveLeaves)
        p.cell(side, 2, z, Block.OliveLeaves)
      }
    }
  } else {
    for (const side of [-1, 1] as const) {
      for (let z = -pool; z <= pool; z += 3) {
        if (side === 1 && z === 0) continue
        p.box(side, 1, z, side, 3, z, Block.GraniteColumn)
      }
      for (let z = -pool; z <= pool; z++) {
        if (condition === 'Lichte Bresche' && Math.abs(z) < 2) continue
        p.cell(side * 2, 4, z, Block.CanvasOchre)
      }
    }
  }
  if (shade === 'Kreuzgang') {
    p.place(slateGable, [0, 0, -outerZ + 2], {
      width: outerX - 2, length: 2, eaves: 5, wall: stone, underlay: Block.SlateAshlar,
      tile: Block.SlateRoof, flatCourse: Block.SlateAshlar,
      breach: condition === 'Lichte Bresche',
    })
  }

  for (const x of [-2, 2]) for (let z = -outerZ + 2; z <= outerZ - 2; z++) p.box(x, 1, z, x, 2, z, Block.Air)
  for (let x = 0; x <= 2; x++) {
    p.box(x, 1, outerZ - 2, x, 2, outerZ - 2, Block.Air)
    p.box(x, 1, doorZ + 1, x, 2, doorZ + 1, Block.Air)
  }
  p.box(0, 1, doorZ, 0, 3, doorZ, Block.Air)
  for (let z = standZ; z < doorZ; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (const side of [-1, 1] as const) for (const z of niches) {
    p.box(side * 3, 1, z, side * 3, 3, z, Block.Air)
    p.box(side * 4, 1, z, side * (outerX - 1), 2, z, Block.Air)
  }

  let doorX = 0
  let chestX = 1
  let chestZ = standZ
  let standX = 0
  if (!northFind) {
    doorX = findSide * 3
    chestX = findSide * (outerX - 1)
    chestZ = findZ
    standX = findSide * (outerX - 2)
  }
  for (const side of [-1, 1] as const) for (const z of niches) {
    const cache = !northFind && side === findSide && z === findZ
    if (cache && sealed) p.cell(side * 3, 1, z, Block.OakGate + (p.rotation + 1) % 2)
    if (cache) furnishCache(p, side * (outerX - 1), z)
    else furnishNiche(p, side * (outerX - 1), z)
  }
  if (northFind) {
    if (sealed) p.cell(0, 1, doorZ, Block.OakGate + p.rotation % 2)
    furnishCache(p, chestX, chestZ)
  }
  p.cell(-1, 1, standZ, Block.CeramicJug)
  p.cell(-1, 1, -outerZ + 1, Block.Bookcase)
  if (worn) p.cell(outerX - 1, 1, outerZ - 2, Block.MossCobble)

  p.describe('Hofbreite', outerX)
  p.describe('Hoflänge', outerZ)
  p.describe('Räume', niches.length * 2 + 1)
  p.describe('TürX', doorX)
  p.describe('TürZ', northFind ? doorZ : findZ)
  p.describe('SalonZ', doorZ)
  p.describe('StandX', standX)
  p.describe('StandZ', northFind ? standZ : findZ)
  p.describe('KistenX', chestX)
  p.describe('KistenZ', chestZ)
  p.describe('Becken', pool)
  approach(p, outerZ + 1)
})
