import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { arch } from '../../../parts/arch'
import { masonryWall } from '../../../parts/masonry-wall'
import { approach } from '../../../parts/regional/fittings'
import { slateGable } from '../../../parts/slate-gable'

const forms = ['Offene Rose', 'Hofrose', 'Kuppelrose'] as const
const keeps = ['Links', 'Rechts', 'Nord'] as const

/** Stack the survey cache so later maps can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 1 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Item.Crystal, count: 1 + Math.floor(p.roll(62, x, z) * 2) },
    { id: Block.CompassMosaic, count: 1 },
  ]
  p.treasure(x, 1, z, loot)
  p.cell(x, 2, z, Block.FreightCrate)
  p.cell(x, 3, z, Block.PaperLantern)
}

export default definePrefab({
  lore: { stories: [
    'Auf dem Platz prüfte eine blinde Seglerin die Richtung mit einem nassen Finger. Die Maler drehten ihre Windrose nach ihrem Urteil. Bei der nächsten Sturmflut wies sie genau landwärts.',
  ] },
  id: 'monument-8', name: 'Platz der Windrosen', family: 'monument', site: 'field',
  profile: { width: 6, length: 7, height: 7, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 7,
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
  const dome = form === 'Kuppelrose'
  const enclosed = form !== 'Offene Rose'
  const findSide = keep === 'Links' ? -1 : 1
  const doorX = north ? 0 : findSide * 2
  const doorZ = north ? -1 : 0
  const standZ = north ? -2 : 0
  const chestX = north ? 1 : doorX
  const chestZ = north ? -2 : 1
  const wall = {
    halfSpan: 2, height: 3, stone, plinth: Block.CutStone, cornice,
    weathering: worn ? {
      stone: Block.MossCobble, chance: condition === 'Verwildert' ? .5 : .28,
      sample: (x: number, y: number) => p.roll(18, x, y),
    } : undefined,
  }

  p.foundation(outerX, outerZ, stone)
  p.box(-1, 0, 1 - outerZ, 1, 0, outerZ - 1, Block.GardenPaving)
  p.box(1 - outerX, 0, -1, outerX - 1, 0, 1, Block.GardenPaving)
  p.cell(0, 0, 0, Block.CompassMosaic)
  p.box(-1, 1, 1 - outerZ, 1, 3, outerZ, Block.Air)
  p.box(1 - outerX, 1, -1, outerX, 3, 1, Block.Air)

  p.place(masonryWall, [0, 1, outerZ], wall)
  p.place(arch, [0, 0, outerZ], { halfWidth: 1, height: 3, material: stone })
  p.box(0, 1, outerZ, 0, 2, outerZ, Block.Air)
  for (const x of [-1, 1]) p.cell(x, 3, outerZ, Block.PaperLantern)
  p.place(masonryWall, [0, 1, -outerZ], wall)
  p.place(arch, [0, 0, -outerZ], { halfWidth: 1, height: 3, material: stone })
  p.box(0, 1, -outerZ, 0, 2, -outerZ, Block.Air)
  p.place(masonryWall, [outerX, 1, 0], wall, 1)
  p.place(arch, [outerX, 0, 0], { halfWidth: 1, height: 3, material: stone }, 1)
  p.box(outerX, 1, 0, outerX, 2, 0, Block.Air)
  p.place(masonryWall, [-outerX, 1, 0], wall, 1)
  p.place(arch, [-outerX, 0, 0], { halfWidth: 1, height: 3, material: stone }, 1)
  p.box(-outerX, 1, 0, -outerX, 2, 0, Block.Air)

  if (dome) {
    p.place(slateGable, [0, 0, -outerZ + 2], {
      width: 2, length: 2, eaves: 4, wall: stone, tile: worn ? Block.SlateRoof : Block.ClayRoof,
      underlay: stone, flatCourse: worn ? Block.BlueSlate : Block.ClayRoofTile,
    })
  }
  if (enclosed) {
    for (const x of [-2, 2]) {
      p.box(x, 1, 2, x, 3, outerZ - 1, stone)
      p.box(x, 1, 1 - outerZ, x, 3, -2, stone)
    }
    for (const z of [-2, 2]) {
      p.box(2, 1, z, outerX - 1, 3, z, stone)
      p.box(1 - outerX, 1, z, -2, 3, z, stone)
    }
  }

  p.cell(1, 1, 3, Block.GlowMoss)
  if (worn) p.cell(outerX, 1, 2, Block.MossCobble)
  if (condition === 'Lücke') p.cell(outerX, 2, 1, Block.Air)
  for (let z = Math.min(standZ, 0); z <= outerZ; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (let x = 1 - outerX; x < outerX; x++) p.box(x, 1, doorZ, x, 2, doorZ, Block.Air)
  p.cell(2, 1, outerZ - 1, Block.BronzeMedallion)
  p.cell(outerX - 1, 1, 1, Block.SurveyStone)
  p.cell(1 - outerX, 1, 1, Block.MemorialFinial)
  if (sealed) {
    const gate = north ? Block.OakGate + p.rotation % 2 : Block.OakGate + (p.rotation + 1) % 2
    p.cell(doorX, 1, doorZ, gate)
  }
  furnishCache(p, chestX, chestZ)

  p.describe('Hofbreite', outerX)
  p.describe('Hoflänge', outerZ)
  p.describe('Räume', dome ? 3 : 2)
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
