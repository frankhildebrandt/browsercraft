import { Block, Item } from '../../../../../block-ids'
import { hashAt } from '../../../../../noise'
import { definePrefab } from '../../../prefab-design'

const hides = ['Ocker', 'Rot', 'Leder'] as const
const poles = ['Bemalt', 'Schlicht'] as const
const norths = ['Langhaus', 'Spitze'] as const

/** One block in eight islands grows this camp, and never on the same roll as the violet city. */
export const TOTEM_CITY_CHANCE = 0.12
export const TOTEM_CITY_TAG = 8817
export const TOTEM_CITY_HALF = 50

export function totemCityAppears(seed: number) {
  return hashAt(0, TOTEM_CITY_TAG, 0, seed) < TOTEM_CITY_CHANCE
}

/** South edge stays at world z 20 once the anchor is -40, stairs included. */
export function totemCityAnchor() {
  return -40
}

export function hideBlock(name: typeof hides[number]) {
  if (name === 'Rot') return Block.FlemishBrick
  if (name === 'Leder') return Block.CanvasLinen
  return Block.CanvasOchre
}

export default definePrefab({
  id: 'totem-city', name: 'Totemstadt', family: 'totem-city', site: 'field',
  landmark: true, trimOffset: 0,
  profile: { width: TOTEM_CITY_HALF, length: TOTEM_CITY_HALF, height: 24, groundProbeReach: 8,
    maxGroundRelief: 24, requiresAccess: true },
}, p => {
  const hide = hideBlock(p.appearance('Haut', hides))
  const painted = p.appearance('Pfähle', poles) === 'Bemalt'
  const tall = p.appearance('Nord', norths) === 'Langhaus'
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = TOTEM_CITY_HALF
  const gate = half - 4

  p.box(1 - half, -3, 1 - half, half - 2, -1, gate, Block.Earth)
  p.box(1 - half, 0, 1 - half, half - 2, 0, gate, Block.RedClay)
  p.box(-1, 0, 4, 1, 0, gate, Block.Earth)
  p.box(1 - half, 1, 1 - half, half - 2, 20, gate, Block.Air)

  stockade(p, half, gate)
  for (const [x, z, radius, height] of tents) cone(p, x, z, radius, height + (tall ? 2 : 0), hide)
  for (const z of [8, 22, 36]) {
    totem(p, -6, z, painted, 13)
    totem(p, 6, z, painted, 11)
  }
  lodge(p, hide)
  spire(p)
  p.cell(-6, 5, 8, Block.GlowMoss)
  p.box(0, 1, gate, 0, 2, gate, Block.Air)
  if (sealed) p.cell(0, 1, gate, Block.OakGate + p.rotation % 2)
  let tread = 0
  for (let z = gate + 1; z <= gate + 6; z++) {
    const ground = Math.min(p.ground(-1, z), p.ground(0, z), p.ground(1, z))
    if (ground >= tread - 1) {
      p.access(0, z)
      p.access(1, z)
      break
    }
    for (const x of [-1, 0, 1]) {
      p.post(x, tread, z, Block.Log)
      p.cell(x, tread, z, Block.StoneStairs + (p.rotation + 2) % 4)
      p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
    }
    tread -= 1
  }
  p.treasure(3, 1, 4, [
    { id: Item.Opal, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])

  p.describe('Grösse', half * 2)
  p.describe('Hofbreite', half * 2)
  p.describe('Hoflänge', half * 2)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', gate)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 4)
  p.describe('KistenX', 3)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 4)
  p.describe('MoosX', -6)
  p.describe('MoosY', 5)
  p.describe('MoosZ', 8)
})

type Draw = {
  box: (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, block: number) => void
  cell: (x: number, y: number, z: number, block: number) => void
}

/** Tall hide cones. Each one sits beside the dirt path, never on it. */
const tents: readonly (readonly [number, number, number, number])[] = [
  [16, 30, 5, 11], [-16, 32, 4, 10], [20, 16, 6, 13], [-20, 14, 5, 12],
  [18, 2, 4, 9], [-18, 0, 5, 11], [16, -12, 4, 10], [-17, -14, 6, 13],
  [30, 24, 3, 8], [-30, 22, 3, 8], [32, 6, 4, 9], [-32, 4, 3, 8],
  [26, -8, 3, 8], [-28, -6, 4, 9], [12, -24, 3, 7], [-12, -22, 3, 7],
]

function stockade(p: Draw, half: number, gate: number) {
  for (let x = 1 - half; x <= half - 2; x += 2) {
    if (Math.abs(x) <= 3) continue
    const rise = 4 + (Math.abs(x) % 4 === 0 ? 2 : 0)
    p.box(x, 1, gate, x, rise, gate, Block.Log)
    p.box(x, 1, 1 - half, x, rise - 1, 1 - half, Block.Log)
  }
  for (let z = 2 - half; z <= gate - 2; z += 2) {
    const rise = 4 + (Math.abs(z) % 4 === 0 ? 2 : 0)
    p.box(1 - half, 1, z, 1 - half, rise, z, Block.Log)
    p.box(half - 2, 1, z, half - 2, rise, z, Block.Log)
  }
}

/** Hide shell with a log rib at each corner and a pole up the middle. */
function cone(p: Draw, x: number, z: number, radius: number, height: number, skin: number, y0 = 1) {
  for (let step = 0; step < height; step++) {
    const y = y0 + step
    const r = Math.max(0, Math.round(radius * (height - step) / height))
    if (r === 0) {
      p.cell(x, y, z, Block.Log)
      continue
    }
    p.box(x - r, y, z - r, x + r, y, z + r, skin)
    if (r > 1) p.box(x - r + 1, y, z - r + 1, x + r - 1, y, z + r - 1, Block.Air)
    for (const [dx, dz] of [[-r, -r], [-r, r], [r, -r], [r, r], [0, 0]]) p.cell(x + dx, y, z + dz, Block.Log)
    if (step < 2) p.cell(x, y, z + r, Block.Air)
  }
}

function totem(p: Draw, x: number, z: number, painted: boolean, height: number) {
  p.box(x, 1, z, x, height, z, Block.Log)
  if (painted) {
    p.cell(x, 3, z, Block.FlemishBrick)
    p.cell(x, 6, z, Block.LimestoneAshlar)
    p.cell(x, 9, z, Block.HoneyClinker)
  }
  const wing = height - 1
  p.box(x - 2, wing, z, x + 2, wing, z, Block.Boards)
  p.box(x, wing, z - 1, x, wing, z + 1, Block.Boards)
  p.cell(x, height + 1, z, Block.RootTotem)
}

function lodge(p: Draw, skin: number) {
  p.box(-8, 1, -40, 8, 3, -26, Block.Log)
  p.box(-7, 1, -39, 7, 3, -27, Block.Air)
  p.box(-2, 1, -26, 2, 3, -26, Block.Air)
  cone(p, 0, -33, 8, 12, skin, 4)
  p.cell(0, 2, -33, Block.Campfire)
}

function spire(p: Draw) {
  p.box(-6, 1, -48, 6, 8, -44, Block.BasaltBricks)
  p.box(-3, 9, -47, 3, 18, -45, Block.Amethyst)
  p.cell(0, 19, -46, Block.Amethyst)
}
