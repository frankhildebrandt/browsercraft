import { Block, Item } from '../../../../../block-ids'
import { hollowTimber } from '../../../parts/fallen-timber'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'

const spans = [11, 13, 15] as const
const galleries = ['Wenige Löcher', 'Viele Löcher', 'Seitenkammer'] as const
const keeps = ['Links', 'Rechts'] as const

function furnishCache(p: IslandPrefab, x: number, y: number, z: number) {
  p.treasure(x, y, z, [
    { id: Item.Dewcaps, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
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
  const bark = Block.Deadwood + p.rotation % 2
  for (let z = 2 - l; z <= l - 2; z += 3) {
    const x = side * (z % 2 === 0 ? 1 : -1)
    p.cell(x, walk + 2, z, Block.Air)
    p.cell(x, walk + 3, z, Block.Air)
    p.cell(x * 2, walk + 2, z, Block.ShelfFungus)
    p.cell(-x, walk + 3, z, Block.MossCarpet)
  }
  for (const sign of [-1, 1]) {
    const x = sign * side
    const z = sign < 0 ? 1 - l : l - 2
    p.post(x * 3, walk, z, bark)
    p.box(x * 2, walk + 1, z, x * 3, walk + 1, z, bark)
    p.box(x * 3, walk + 2, z, x * 3, walk + 4, z, Block.Log)
    p.cell(x * 3, walk + 3, z + 1, Block.ShelfFungus)
    p.cell(x * 3, walk + 5, z, Block.MossCarpet)
  }
  p.post(4, floor, 1, bark)
  if (sealed) p.cell(0, walk, l, Block.OakGate + p.rotation % 2)
  p.cell(4, walk, 1, Block.GlowMoss)
  furnishCache(p, chestX, walk, chestZ)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('LaufY', walk)
  p.describe('KammerX', chamber ? side * 2 : 0)
  p.describe('Räume', gallery === 'Wenige Löcher' ? 1 : 2)
  p.describePoint('Tür', 0, walk, l)
  p.describePoint('Stand', chamber ? side : 0, walk, chestZ)
  p.describePoint('Kisten', chestX, walk, chestZ)
})
