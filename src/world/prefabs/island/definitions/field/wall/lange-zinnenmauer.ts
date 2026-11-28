import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const spans = [11, 17, 23] as const
const fabrics = ['Ziegel', 'Bruchstein', 'Stampferde'] as const
const watches = ['Ein Turm', 'Zwei Türme', 'Torhaus'] as const
const states = ['Gepflegt', 'Verwittert', 'Bresche'] as const

/** Stack the wall cache so later frontier goods can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, y: number, z: number) {
  p.treasure(x, y, z, [
    { id: Item.StormRivet, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, y + 1, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'Die Wachen schlugen an jeder Zinne einmal gegen den Schild. Blieb ein Schlag aus, ging jemand nachsehen. So rettete ein verstummter Takt den ältesten Mann der Wache.',
  ] },
  id: 'wall-1', name: 'Lange Zinnenmauer', family: 'wall', site: 'field',
  profile: { width: 5, length: 8, height: 8, groundProbeReach: 10, maxGroundRelief: 6, minimumDryRise: 3, requiresAccess: true },
  trimOffset: 4,
}, p => {
  const span = p.appearance('Mauerlänge', spans)
  const fabric = p.appearance('Mauerwerk', fabrics)
  const watch = p.appearance('Wacht', watches)
  const state = p.appearance('Erhaltung', states)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const deck = fabric === 'Stampferde' ? 3 : 4
  const walk = deck + 1
  const stone = fabric === 'Ziegel' ? Block.FlemishBrick : fabric === 'Stampferde' ? Block.Terracotta : p.palette.stone
  const towers = watch === 'Zwei Türme' ? [l - 3, 3 - l] : [3 - l]
  const far = 3 - l

  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) {
    p.post(x, deck - 1, z, stone)
    p.cell(x, deck, z, stone)
    p.box(x, walk, z, x, walk + 1, z, Block.Air)
  }
  const towerHere = (z: number) => towers.some(tower => Math.abs(z - tower) <= 1)
  for (let z = -l; z <= l; z++) {
    if (towerHere(z) || z % 2 !== 0) continue
    if (state === 'Bresche' && Math.abs(z) < 3) continue
    if (state === 'Verwittert' && z % 4 === 0) continue
    for (const x of [-2, 2]) p.cell(x, walk, z, stone)
  }
  for (const tower of towers) {
    for (let z = tower - 1; z <= tower + 1; z++) for (const x of [-2, 2]) {
      p.box(x, deck, z, x, deck + 3, z, stone)
    }
    p.box(-1, deck + 3, tower - 1, 1, deck + 3, tower + 1, stone)
    p.lantern(0, deck + 4, tower)
  }
  if (watch === 'Torhaus') {
    p.box(0, 1, -1, 0, 2, 1, Block.Air)
    p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  }
  if (sealed) p.cell(0, walk, 0, Block.OakGate + p.rotation % 2)
  p.post(3, 0, 2, stone)
  p.cell(3, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, walk, far)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('LaufY', walk)
  p.describe('Räume', watch === 'Ein Turm' ? 1 : 2)
  p.describe('TürX', 0)
  p.describe('TürY', walk)
  p.describe('TürZ', 0)
  p.describe('StandX', 0)
  p.describe('StandY', walk)
  p.describe('StandZ', far)
  p.describe('KistenX', 1)
  p.describe('KistenY', walk)
  p.describe('KistenZ', far)
  const stairs = Block.StoneStairs + (p.rotation + 2) % 4
  let step = deck
  for (let z = l + 1; z <= l + 12; z++) {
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
