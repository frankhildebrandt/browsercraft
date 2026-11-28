import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { approach } from '../../../parts/regional/fittings'
import { masonryWall } from '../../../parts/masonry-wall'
import { tier } from '../../../parts/tier'

const heights = ['Gleich', 'Linke höher', 'Rechte höher'] as const
const keeps = ['Links', 'Rechts', 'Nord'] as const

/** Stack the twin-stele cache so later offerings can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
}, x: number, z: number) {
  const loot = [
    { id: Item.Crystal, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: Block.CutStone, count: 2 + Math.floor(p.roll(62, x, z) * 3) },
  ]
  p.treasure(x, 1, z, loot)
  p.cell(x, 2, z, Block.FreightCrate)
  p.cell(x, 3, z, Block.PaperLantern)
}

export default definePrefab({
  lore: { stories: [
    'Die beiden Stelen stehen einen Schritt auseinander. Das ist die Breite des Handkarrens, auf dem die Schwestern ihre Mutter durch den Pass brachten. Bei der Einweihung schob sie ihn selbst hindurch.',
  ] },
  id: 'monument-4', name: 'Zwillingsstele', family: 'monument', site: 'field',
  profile: { width: 5, length: 6, height: 8, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 3,
}, p => {
  const tight = p.appearance('Zuschnitt', ['Weit', 'Eng']) === 'Eng'
  const outerX = p.width - Number(tight)
  const outerZ = p.length - Number(tight)
  const height = p.appearance('Höhen', heights)
  const keep = p.appearance('Fund', keeps)
  const condition = p.appearance('Erhaltung', ['Gepflegt', 'Verwittert', 'Lücke'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = p.palette.stone
  const worn = condition !== 'Gepflegt'
  const north = keep === 'Nord'
  const findSide = keep === 'Links' ? -1 : 1
  const doorX = north ? 0 : findSide * 2
  const doorZ = north ? -1 : 0
  const standZ = north ? -2 : 0
  const chestX = north ? 1 : doorX
  const chestZ = north ? -2 : 1
  const left = height === 'Rechte höher' ? 4 : 6
  const right = height === 'Linke höher' ? 4 : 6
  const wall = {
    halfSpan: outerX, height: 3, stone, plinth: Block.CutStone, cornice: p.palette.trim,
    weathering: worn ? {
      stone: Block.MossCobble, chance: condition === 'Verwittert' ? .5 : .28,
      sample: (x: number, y: number) => p.roll(18, x, y),
    } : undefined,
  }

  p.foundation(outerX, outerZ, stone)
  p.box(1 - outerX, 0, 1 - outerZ, outerX - 1, 0, outerZ - 1, Block.GardenPaving)
  p.cell(0, 0, 0, Block.CompassMosaic)
  p.box(1 - outerX, 1, 1 - outerZ, outerX - 1, 4, outerZ - 1, Block.Air)
  for (const z of [-outerZ, outerZ]) p.place(masonryWall, [0, 1, z], wall)
  for (const x of [-outerX, outerX]) p.place(masonryWall, [x, 1, 0], { ...wall, halfSpan: outerZ }, 1)
  p.place(tier, [-2, 0, 3], { halfWidth: 1, height: left })
  p.place(tier, [2, 0, 3], { halfWidth: 1, height: right })
  p.cell(-2, left + 1, 3, Block.QuartzLantern)
  p.cell(2, right + 1, 3, Block.QuartzLantern)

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
  p.describe('Räume', 2)
  p.describe('Linkshöhe', left)
  p.describe('Rechtshöhe', right)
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
