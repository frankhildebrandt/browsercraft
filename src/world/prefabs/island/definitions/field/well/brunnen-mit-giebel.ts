import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { slateGable } from '../../../parts/slate-gable'
import { wellShaft } from '../../../parts/well-shaft'

const spans = ['Schmal', 'Breit'] as const
const keeps = ['Links', 'Rechts'] as const

/** Stack the gable-well cache so later tackle can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Block.RopeCoil, count: 1 },
    { id: Block.CeramicJug, count: 1 },
    { id: Item.Rod, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
  p.cell(x, 3, z, Block.PaperLantern)
}

export default definePrefab({
  lore: { stories: [
    'Unter dem Brunnenfirst nisteten jedes Jahr Schwalben. Als sie eines Frühlings ausblieben, sah die Küferin nach und entdeckte das morsche Seil, ehe der erste volle Eimer fiel.',
    'Früher hing ein kleiner Becher neben dem Eimer. Wer zu schwach zum Ziehen war, fand ihn vom letzten Besucher gefüllt.',
  ] },
  id: 'well-8', name: 'Brunnen mit Giebel', family: 'well', residents: ['villager'], site: 'field',
  profile: { width: 5, length: 6, height: 8, groundProbeReach: 10, maxGroundRelief: 6, minimumDryRise: 8, requiresAccess: true },
  trimOffset: 7,
}, p => {
  const depth = p.appearance('Schachttiefe', [4, 6])
  const span = p.appearance('Giebel', spans)
  const keep = p.appearance('Schöpfseite', keeps)
  const condition = p.appearance('Erhaltung', ['Gepflegt', 'Verwittert', 'Lücke'])
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const side = keep === 'Links' ? -1 : 1
  const { palette: { stone } } = p
  const worn = condition !== 'Gepflegt'
  const rim = worn ? Block.MossedAshlar : Block.LimestoneAshlar
  const outerZ = p.length
  const doorX = side * 2
  const doorZ = 3
  const chestX = doorX
  const chestZ = 4

  p.foundation(p.width, outerZ, stone)
  p.box(1 - p.width, 0, 1 - outerZ, p.width - 1, 0, outerZ - 1, Block.GardenPaving)
  p.box(1 - p.width, 1, 1 - outerZ, p.width - 1, 3, outerZ - 1, Block.Air)
  p.place(wellShaft, [side * 2, 0, 0], { width: 3, depth, stone, rim, rounded: span === 'Schmal' })
  p.place(slateGable, [side * 2, 0, 0], {
    width: 2, length: span === 'Breit' ? 2 : 1, eaves: 5, wall: stone,
    tile: worn ? Block.SlateRoof : Block.ClayRoof, breach: condition === 'Lücke',
  })
  for (const x of [side * 4, side]) p.cell(x, 4, 0, Block.PaperLantern)
  p.cell(-side * 2, 1, 2, Block.WoodenSeat)
  p.cell(-side * 2, 1, 3, Block.CeramicJug)
  if (worn) p.cell(-side * 3, 1, 2, Block.MossCobble)
  for (let z = 0; z <= outerZ; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (let x = side; x !== doorX; x += side) p.box(x, 1, doorZ, x, 2, doorZ, Block.Air)
  if (sealed) p.cell(doorX, 1, doorZ, Block.OakGate + (p.rotation + 1) % 2)
  else p.box(doorX, 1, doorZ, doorX, 2, doorZ, Block.Air)
  p.cell(1, 1, 2, Block.GlowMoss)
  furnishCache(p, chestX, chestZ)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', outerZ)
  p.describe('Schöpfseite', keep)
  p.describe('Räume', 2)
  p.describe('TürX', doorX)
  p.describe('TürY', 1)
  p.describe('TürZ', doorZ)
  p.describe('StandX', doorX)
  p.describe('StandY', 1)
  p.describe('StandZ', doorZ)
  p.describe('KistenX', chestX)
  p.describe('KistenY', 1)
  p.describe('KistenZ', chestZ)
  const stairs = Block.StoneStairs + (p.rotation + 2) % 4
  let step = 0
  for (let z = outerZ + 1; z <= outerZ + 10; z++) {
    const low = Math.min(p.ground(0, z), p.ground(1, z))
    if (low >= step) {
      for (const x of [0, 1]) p.box(x, low + 1, z, x, low + 4, z, Block.Air)
      p.access(0, z)
      break
    }
    for (const x of [0, 1]) {
      if (p.ground(x, z) < step) p.post(x, step - 1, z, stone)
      p.cell(x, step, z, stairs)
      p.box(x, step + 1, z, x, step + 4, z, Block.Air)
    }
    step -= 1
  }
})
