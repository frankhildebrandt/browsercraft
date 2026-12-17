import { Block, Item } from '../../../../../block-ids'
import { cultivatedBed, gardenSurface } from '../../../parts/cultivated-bed'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { masonryWall } from '../../../parts/masonry-wall'
import { approach } from '../../../parts/regional/fittings'

const climbs = ['Links', 'Rechts', 'Wechsel'] as const
const keeps = ['Unten', 'Mitte', 'Oben'] as const

/** Pick the stair side, switching each terrace when the seed asks for a switchback. */
function stairSide(climb: (typeof climbs)[number], level: number) {
  if (climb === 'Links') return -1
  if (climb === 'Rechts') return 1
  return level % 2 === 0 ? 1 : -1
}

function furnishCache(p: IslandPrefab, x: number, y: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Item.Hoe, count: 1 },
    { id: Block.CeramicJug, count: 1 },
  ]
  p.treasure(x, y, z, loot)
}

export default definePrefab({
  lore: { stories: [
    'Der Hang war dem Pächter für einen Spaten zu steil. Er grub im Sitzen kleine Stufen und pflanzte hinter jedem seiner Absätze einen Setzling.',
  ] },
  id: 'garden-2', name: 'Kleine Hangbeete', family: 'garden', residents: ['gardener'], site: 'field',
  profile: { width: 5, length: 8, height: 8, groundProbeReach: 12, maxGroundRelief: 8, faceUphill: 'back', requiresAccess: true },
  trimOffset: 1,
}, p => {
  const tight = p.appearance('Zuschnitt', ['Weit', 'Eng']) === 'Eng'
  const w = 4 - Number(tight)
  const levels = p.appearance('Ebenen', [3, 4])
  const climb = p.appearance('Treppe', climbs)
  const keep = p.appearance('Fund', keeps)
  const age = p.appearance('Baualter', ['Junger Putz', 'Alter Ziegel'])
  const condition = p.appearance('Erhaltung', ['Gepflegt', 'Verwildert', 'Lücke'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = age === 'Junger Putz' ? Block.Limestone : Block.FlemishBrick
  const worn = condition === 'Verwildert'
  const findLevel = keep === 'Unten' ? 0 : keep === 'Oben' ? levels - 1 : Math.floor((levels - 1) / 2)
  const front = 2
  let doorX = 0
  let doorY = 1
  let doorZ = front
  let standX = 0
  let standY = 1
  let standZ = front
  let chestX = 1
  let chestY = 1
  let chestZ = front

  for (let level = 0; level < levels; level++) {
    const edge = front - 3 * level
    const side = stairSide(climb, level)
    const path = side * (w - 1)
    p.place(gardenSurface, [0, level, edge - 2], { halfWidth: w, depth: 3, finish: Block.GardenPaving })
    if (!(condition === 'Lücke' && level === 1)) {
      p.place(cultivatedBed, [2 - w, level, edge - 1], { width: 2 * w - 3, depth: 1, worn })
    }
    for (const lane of [1 - w, w - 1]) p.box(lane, level + 1, edge - 2, lane, level + 2, edge, Block.Air)
    p.box(1 - w, level + 1, edge, w - 1, level + 2, edge, Block.Air)
    p.box(1 - w, level + 1, edge - 2, w - 1, level + 2, edge - 2, Block.Air)
    if (level > 0) p.cell(path, level, edge + 1, Block.StoneStairs + (p.rotation + 2) % 4)
    for (const x of [-w, w]) p.box(x, level + 1, edge - 2, x, level + 1, edge, worn ? Block.MossCobble : stone)
    if (level !== findLevel) continue
    doorX = path
    doorY = level + 1
    doorZ = edge - 1
    standX = path
    standY = level + 1
    standZ = edge
    chestX = path - side
    chestY = level + 1
    chestZ = edge - 1
    if (sealed) p.cell(doorX, doorY, doorZ, Block.OakGate + p.rotation % 2)
    furnishCache(p, chestX, chestY, chestZ)
    p.cell(side * w, level + 2, chestZ, Block.CeramicJug)
  }

  const crown = front - 3 * (levels - 1)
  p.place(masonryWall, [0, levels - 1, crown - 3], {
    halfSpan: w, height: 3, stone, plinth: Block.CutStone,
    cornice: age === 'Junger Putz' ? Block.StuccoCornice : p.palette.trim,
  })
  p.cell(0, 1, front - 1, Block.GlowMoss)
  p.box(-w, 1, front, -w, 4, front, p.palette.beam)
  p.box(-w, 4, front, -1, 4, front, p.palette.beam)
  p.cell(-1, 3, front, Block.PaperLantern)
  if (condition !== 'Gepflegt') p.cell(w, 1, front, Block.MossCobble)

  p.describe('Ebenen', levels)
  p.describe('Räume', levels)
  p.describePoint('Tür', doorX, doorY, doorZ)
  p.describePoint('Stand', standX, standY, standZ)
  p.describePoint('Kisten', chestX, chestY, chestZ)
  p.describe('Halb', w)
  approach(p, front + 1)
  p.workspot('harvest', 1 - w, front, [2 - w, front - 1], 1)
})
