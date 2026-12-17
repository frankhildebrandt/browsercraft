import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import type { PrefabProfile } from '../../prefab-profile'
import { landwardSteps } from '../signal-station/quarters'
import { farmGable, hayDormer } from './roof'
import { hayBarn, livingRooms } from './rooms'

export const farmProfile = { width: 14, length: 6, groundProbeReach: 15, maxGroundRelief: 6,
  minimumDryRise: 2, faceUphill: 'back', requiresAccess: true } as const satisfies Omit<PrefabProfile, 'height'>

const paints = {
  'Kreide und Ocker': { wall: B.Limewash, panel: B.OchrePanel, barn: B.OchreBarnBoards, gate: B.OxbloodPanel },
  'Perlgrau und Ochsenrot': { wall: B.BirchBoards, panel: B.OxbloodPanel, barn: B.WeatheredBarnBoards, gate: B.OxbloodPanel },
  'Lärche und Salbei': { wall: B.LarchBoards, panel: B.SagePanel, barn: B.WeatheredBarnBoards, gate: B.SagePanel },
} as const
type Paint = typeof paints[keyof typeof paints]

/** Support the walls down to the actual meadow and keep the exposed plinth continuous on sloping sites. */
function shell(p: IslandPrefab, left: number, right: number, front: number, eaves: number, wall: number, floor: number) {
  p.box(left, 1, -5, right, eaves, front, B.Air)
  p.box(left, 0, -5, right, 0, front, B.SandstoneAshlar)
  p.box(left + 1, 0, -4, right - 1, 0, front - 1, floor)
  for (const x of [left, right]) {
    for (let z = -4; z < front; z++) p.post(x, -1, z, B.SandstoneAshlar)
    p.box(x, 1, -5, x, eaves - 1, front, wall)
  }
  for (const z of [-5, front]) {
    for (let x = left; x <= right; x++) p.post(x, -1, z, B.SandstoneAshlar)
    p.box(left, 1, z, right, eaves - 1, z, wall)
  }
}

function windowWall(p: IslandPrefab, paint: Paint, longBand: boolean, cross: boolean) {
  const pane = B.WhiteCasement + p.rotation % 2, sidePane = B.WhiteCasement + (p.rotation + 1) % 2
  for (const x of [-10, -9, -8, -6, -5, -4]) {
    if (p.ground(x, 6) < -1) p.cell(x, -1, 5, B.OakWindow + p.rotation % 2)
  }
  for (const y of [2, 6]) {
    const top = y === 6 && !cross ? y : y + 1
    p.box(-10, y - 1, 5, 0, y - 1, 5, paint.panel)
    p.box(-10, y, 5, -3, top, 5, pane)
    const pier = longBand ? -8 : -7
    p.box(pier, y, 5, longBand ? pier : pier + 1, top, 5, paint.wall)
    p.box(-11, y, -3, -11, top, -2, sidePane)
    p.box(-11, y, 1, -11, top, 2, sidePane)
    for (const x of [-9, -5, -2]) p.cell(x, y, -5, pane)
  }
  if (cross) {
    p.box(-7, 9, 5, -3, 9, 5, paint.panel)
    p.box(-6, 10, 5, -4, 10, 5, pane)
    p.cell(-5, 12, 5, B.WoodPaneling)
  }
  for (const x of [-11, -2, 1]) p.box(x, 1, 5, x, cross ? 7 : 6, 5, B.LarchLog)
  p.box(-1, 1, 5, 0, 3, 5, B.Air)
  p.box(-2, 4, 5, 1, 4, 5, paint.gate)
  p.box(-2, 4, 6, 1, 4, 6, B.LarchHalf)
  p.cell(-2, 3, 6, B.HangingLantern)
  // The planted sills hang outside the living-room windows, away from the raised entrance.
  for (const x of longBand ? [-6, -5, -4] : [-9, -8, -4]) {
    p.cell(x, 1, 6, B.ClayPlanter)
    p.cell(x, 2, 6, B.AshPoppy)
  }
}

function barnDoors(p: IslandPrefab, end: number, front: number, paint: Paint) {
  const door = Math.floor((end + 1) / 2)
  p.box(door - 2, 1, front, door + 2, 4, front, B.LarchLog)
  p.box(door - 1, 1, front, door + 1, 3, front, B.Air)
  for (const x of [door - 2, door + 2]) p.box(x, 1, front, x, 3, front, paint.gate)
  p.box(door - 1, 4, front, door + 1, 4, front, paint.gate)
  p.workspot('hammer', door - 2, front - 1, [door - 2, front], 1)
  p.cell(end - 1, 3, front, B.BirchWindow + p.rotation % 2)
  const sidePane = B.OakWindow + (p.rotation + 1) % 2
  for (const z of [-3, 1]) p.cell(end, 2, z, sidePane)
  p.cell(end, 5, -1, B.LarchFence)
  p.cell(end, 5, 0, B.LarchFence)
}

/** A lean-to keeps split billets off the meadow, behind the west corner of the house. */
function woodStore(p: IslandPrefab) {
  const firewood = B.SplitFirewood + (p.rotation + 1) % 2
  for (const z of [-5, -1]) p.post(-14, 2, z, B.LarchLog)
  for (let x = -14; x < -11; x++) {
    p.box(x, 0, -5, x, 0, -1, B.LarchBoards)
    p.box(x, 1, -4, x, 1, -2, firewood)
    const y = x + 17
    for (const z of [-5, -1]) p.cell(x, y - 1, z, B.LarchLog)
    p.box(x, y, -6, x, y, -1, B.ShinglePitch + (p.rotation + 3) % 4)
  }
}

/** The house always fronts the path. On a cross-ridged farm the barn is set one bay back. */
export function appenzellFarm(p: IslandPrefab, form: 'Kreuzfirst' | 'Durchfirst') {
  const cross = form === 'Kreuzfirst', front = cross ? 3 : 5, eaves = cross ? 8 : 7
  const end = p.appearance('Tenne', ['Kurztenne', 'Langtenne']) === 'Langtenne' ? 13 : 9
  const paint = paints[p.appearance('Fassung', ['Kreide und Ocker', 'Perlgrau und Ochsenrot', 'Lärche und Salbei'])]
  const cover = p.appearance('Deckung', ['Ziegel', 'Holzschindeln'])
  const longBand = p.appearance('Fensterwagen', ['Langreihe', 'Zwillingsgruppen']) === 'Langreihe'
  const schopf = p.appearance('Nebenbau', ['Holzschopf', 'Heugaube']) === 'Holzschopf'
  shell(p, 1, end, front, cross ? 6 : eaves, paint.barn, B.LarchBoards)
  shell(p, -11, 1, 5, eaves, paint.wall, B.LarchParquet)
  if (cross) {
    p.place(farmGable, [(1 + end) / 2, 6, -1], { halfWidth: 4, halfLength: (end - 1) / 2, steep: false,
      cover, front: paint.barn, back: paint.barn }, 1)
    p.place(farmGable, [-5, eaves, 0], { halfWidth: 6, halfLength: 5, steep: true, cover, front: paint.wall, back: paint.wall })
  } else {
    p.place(farmGable, [(end - 11) / 2, eaves, 0], { halfWidth: 5, halfLength: (end + 11) / 2, steep: false,
      cover, front: paint.wall, back: paint.barn }, 1)
  }
  if (schopf) woodStore(p)
  else hayDormer(p, end - 3, cross ? 8 : 9, cross ? 1 : 3, cover)
  windowWall(p, paint, longBand, cross)
  barnDoors(p, end, front, paint)
  livingRooms(p)
  hayBarn(p, end, front)
  const stack = cross ? 15 : 10
  p.box(-4, 5, -3, -4, stack, -3, B.LimestoneAshlar)
  p.cell(-4, stack + 1, -3, B.SlateAshlarHalf)
  p.box(-1, 0, 6, 1, 0, 6, B.SandstoneAshlar)
  p.place(landwardSteps, [0, 0, 6], { run: 1, stair: B.SandstoneAshlarStairs, footing: B.SandstoneAshlar })
}
