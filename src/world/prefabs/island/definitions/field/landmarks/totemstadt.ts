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
  if (name === 'Leder') return Block.HayBale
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
  const north = p.appearance('Nord', norths)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = TOTEM_CITY_HALF
  const gate = half - 4

  p.box(1 - half, -3, 1 - half, half - 2, -1, gate, Block.Earth)
  p.box(1 - half, 0, 1 - half, half - 2, 0, gate, Block.RedClay)
  p.box(-2, 0, 4 - half, 2, 0, gate, Block.Boards)
  p.box(4 - half, 0, -2, half - 4, 0, 2, Block.Boards)
  p.box(1 - half, 1, 1 - half, half - 2, 12, gate, Block.Air)

  p.box(1 - half, 1, gate, -4, 3, gate, Block.Log)
  p.box(4, 1, gate, half - 2, 3, gate, Block.Log)
  p.box(1 - half, 1, 1 - half, half - 2, 3, 1 - half, Block.Log)
  p.box(1 - half, 1, 2 - half, 1 - half, 3, gate - 1, Block.Log)
  p.box(half - 2, 1, 2 - half, half - 2, 3, gate - 1, Block.Log)
  p.box(half - 2, 1, -2, half - 2, 3, 2, Block.Air)
  p.box(1 - half, 1, -2, 1 - half, 3, 2, Block.Air)

  for (let x = -36; x <= 36; x += 12) for (let z = -36; z <= 36; z += 12) {
    if (Math.abs(x) <= 8 || Math.abs(z) <= 8) continue
    if (z < -20 && Math.abs(x) <= 16) continue
    teepee(p, x, z, hide)
  }
  for (const z of [-30, -14, 14, 30]) for (const x of [-8, 8]) totem(p, x, z, painted)
  if (north === 'Langhaus') lodge(p, hide)
  else spire(p)
  p.cell(8, 3, 14, Block.GlowMoss)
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
  p.describe('MoosX', 8)
  p.describe('MoosY', 3)
  p.describe('MoosZ', 14)
})

type Draw = {
  box: (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, block: number) => void
  cell: (x: number, y: number, z: number, block: number) => void
}

function teepee(p: Draw, x: number, z: number, skin: number) {
  p.box(x - 2, 1, z - 2, x + 2, 1, z + 2, skin)
  p.box(x - 1, 2, z - 1, x + 1, 2, z + 1, skin)
  p.cell(x, 1, z + 2, Block.Air)
  p.box(x, 3, z, x, 5, z, Block.Log)
  p.cell(x, 6, z, skin)
}

function totem(p: Draw, x: number, z: number, painted: boolean) {
  p.box(x, 1, z, x, 6, z, Block.Log)
  if (painted) {
    p.cell(x, 2, z, Block.FlemishBrick)
    p.cell(x, 4, z, Block.LimestoneAshlar)
  }
  p.box(x - 1, 6, z, x + 1, 6, z, Block.Boards)
  p.cell(x, 7, z, Block.RootTotem)
}

function lodge(p: Draw, skin: number) {
  p.box(-12, 1, -40, 12, 4, -24, Block.Log)
  p.box(-11, 2, -39, 11, 3, -25, Block.Air)
  p.box(-2, 1, -24, 2, 3, -24, Block.Air)
  p.box(-12, 5, -40, 12, 5, -24, skin)
  p.box(-6, 6, -36, 6, 6, -28, skin)
  p.box(-2, 7, -34, 2, 7, -30, skin)
  p.cell(0, 3, -32, Block.Campfire)
}

function spire(p: Draw) {
  p.box(-4, 1, -40, 4, 6, -32, Block.BasaltBricks)
  p.box(-2, 7, -38, 2, 14, -34, Block.Amethyst)
  p.cell(0, 15, -36, Block.Amethyst)
}
