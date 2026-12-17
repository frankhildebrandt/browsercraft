import { Block, Item } from '../../../../../block-ids'
import { pairedSteps } from '../../../parts/entrance-steps'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { masonryWall } from '../../../parts/masonry-wall'
import { slateGable } from '../../../parts/slate-gable'

const lengths = ['Kurz', 'Lang'] as const
const keeps = ['Links', 'Rechts'] as const
const roofs = ['Schiefer', 'Ziegel'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Block.CeramicJug, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: Item.Rod, count: 1 },
  ])
  p.cell(x + Math.sign(x), 1, z, Block.FreightCrate)
  p.cell(x + Math.sign(x), 2, z, Block.PaperLantern)
}

export default definePrefab({
  lore: { stories: [
    'Im Wasserhaus bewahrte eine Frau den einzigen Schlüssel auf. Als sie krank wurde, stellte sie allen einen Krug hin und ließ offen. Später rostete der Schlüssel unbenutzt am Haken.',
  ] },
  id: 'well-4', name: 'Steinernes Wasserhaus', family: 'well', residents: ['villager'], site: 'field',
  profile: { width: 6, length: 6, height: 8, groundProbeReach: 10, maxGroundRelief: 6, minimumDryRise: 3, requiresAccess: true },
  trimOffset: 3,
}, p => {
  const span = p.appearance('Haus', lengths) === 'Lang' ? 2 : 1
  const keep = p.appearance('Becken', keeps)
  const roof = p.appearance('Dach', roofs)
  const condition = p.appearance('Erhaltung', ['Trocken', 'Feucht', 'Lücke'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const side = keep === 'Links' ? -1 : 1
  const { palette: { stone, trim } } = p
  const outerZ = p.length
  const basin = side * 3
  const doorX = side * 2
  const doorZ = 4
  const chestX = doorX
  const chestZ = 5
  const wet = condition === 'Feucht'
  const wall = {
    halfSpan: p.width, height: 4, stone, plinth: Block.CutStone, cornice: trim,
    weathering: wet ? { stone: Block.MossCobble, chance: .4, sample: (x: number, y: number) => p.roll(18, x, y) } : undefined,
  }

  p.foundation(p.width, outerZ, stone)
  p.box(1 - p.width, 0, 1 - outerZ, p.width - 1, 0, outerZ - 1, Block.GardenPaving)
  p.box(1 - p.width, 1, 1 - outerZ, p.width - 1, 4, outerZ - 1, Block.Air)
  for (const z of [-outerZ, outerZ]) p.place(masonryWall, [0, 1, z], wall)
  for (const x of [-p.width, p.width]) p.place(masonryWall, [x, 1, 0], { ...wall, halfSpan: outerZ }, 1)
  for (let z = 0; z <= span; z++) {
    p.cell(basin, 0, z, Block.Water)
    p.cell(basin - side, 1, z, wet ? Block.MossCobble : stone)
    p.cell(basin + side, 1, z, stone)
  }
  p.place(slateGable, [0, 0, 0], {
    width: p.width - 1, length: outerZ - 1, eaves: 5, wall: stone,
    tile: roof === 'Ziegel' ? Block.ClayRoof : Block.SlateRoof,
    breach: condition === 'Lücke',
  })
  p.cell(0, 6, 0, Block.PaperLantern)
  p.cell(-side * 2, 1, 2, Block.CeramicJug)
  for (let z = 0; z <= outerZ; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (let x = side; x !== doorX; x += side) p.box(x, 1, doorZ, x, 2, doorZ, Block.Air)
  if (sealed) p.cell(doorX, 1, doorZ, Block.OakGate + (p.rotation + 1) % 2)
  else p.box(doorX, 1, doorZ, doorX, 2, doorZ, Block.Air)
  p.cell(1, 1, 2, Block.GlowMoss)
  furnishCache(p, chestX, chestZ)
  p.workspot('water', 0, 3, [0, 0], 1)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', outerZ)
  p.describe('BeckenX', basin)
  p.describe('Räume', 2)
  p.describePoint('Tür', doorX, 1, doorZ)
  p.describePoint('Stand', doorX, 1, doorZ)
  p.describePoint('Kisten', chestX, 1, chestZ)
  p.place(pairedSteps, [0, 0, outerZ], { footing: stone, tread: Block.StoneStairs, reach: 10 })
})
