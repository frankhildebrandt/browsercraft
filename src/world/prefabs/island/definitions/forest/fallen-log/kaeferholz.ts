import { Block, Item } from '../../../../../block-ids'
import { hollowTimber } from '../../../parts/fallen-timber'
import { definePrefab } from '../../../prefab-design'

const spans = [11, 13, 15] as const
const galleries = ['Wenige Löcher', 'Viele Löcher', 'Seitenkammer'] as const
const keeps = ['Links', 'Rechts'] as const

/** Stack the beetle-wood cache so later gallery finds can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, y: number, z: number) {
  p.treasure(x, y, z, [
    { id: Item.Dewcaps, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, y + 1, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'Der Förster hielt den Stamm für wertlos. Seine Tochter legte nachts das Ohr daran und hörte tausend kleine Esser. Am Morgen erklärte sie ihm, warum der Tisch bereits vergeben war.',
  ] },
  id: 'fallen-log-4', name: 'Käferholz', family: 'fallen-log', site: 'forest',
  profile: { width: 3, length: 7, height: 5, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 3,
}, p => {
  const span = p.appearance('Stammlänge', spans)
  const gallery = p.appearance('Fraßbild', galleries)
  const side = p.appearance('Fraßseite', keeps) === 'Links' ? -1 : 1
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const floor = hollowTimber(p, l, 2, true)
  const walk = floor + 1
  const holes = gallery === 'Wenige Löcher' ? [2, -2] : []
  for (const z of holes) p.box(side * 2, walk, z, side * 2, walk, z, Block.Air)
  if (gallery === 'Viele Löcher') for (let z = 1 - l; z < l; z++) if (z % 2 !== 0) {
    for (const face of [-1, 1] as const) p.cell(face * 2, walk, z, Block.Air)
  }
  const chamber = gallery === 'Seitenkammer'
  const chestX = chamber ? side * 2 : -side
  const chestZ = chamber ? 0 : -2
  if (chamber) p.box(side * 2, walk, 0, side * 2, walk + 1, 0, Block.Air)
  if (sealed) p.cell(0, walk, l, Block.OakGate + p.rotation % 2)
  p.cell(4, walk, 1, Block.GlowMoss)
  furnishCache(p, chestX, walk, chestZ)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('LaufY', walk)
  p.describe('KammerX', chamber ? side * 2 : 0)
  p.describe('Räume', gallery === 'Wenige Löcher' ? 1 : 2)
  p.describe('TürX', 0)
  p.describe('TürY', walk)
  p.describe('TürZ', l)
  p.describe('StandX', chamber ? side : 0)
  p.describe('StandY', walk)
  p.describe('StandZ', chestZ)
  p.describe('KistenX', chestX)
  p.describe('KistenY', walk)
  p.describe('KistenZ', chestZ)
})
