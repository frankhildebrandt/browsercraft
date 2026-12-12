import { Block as B } from '../../../../block-ids'
import { noise } from '../../../../noise'
import type { IslandPrefab } from '../../island-prefab'
import { NAVE, NICHE_WALL, STREAM, TOWER } from './plan'

/**
 * Outlines of the two sheets that froze over each other: a thin early one that ran out wide and low, and the thick
 * tongue that buried the village. `edge` is the share of the radius over which a sheet rolls down to the ground.
 */
const SHEETS = {
  apron: { x: 21, z: 21, center: -4, edge: .22, fray: .5 },
  tongue: { x: 17.5, z: 19, center: -2, edge: .46, fray: .3 },
} as const
const FIELD = { x: 23, z0: -25, z1: 17 } as const

const clamp = (v: number) => Math.max(0, Math.min(1, v))

/** Rooms and paths on the stream that stay level underfoot. */
function level(x: number, z: number) {
  const ax = Math.abs(x)
  return (ax < NAVE.half && Math.abs(z) < NAVE.front) || (ax <= 2 && Math.abs(z) <= NAVE.front + 1) ||
    (ax <= NICHE_WALL.half && z < NAVE.back && z > NICHE_WALL.front)
}

const walls = [
  [-NAVE.half, NAVE.back, NAVE.half, NAVE.front],
  [-NICHE_WALL.half, NICHE_WALL.back, NICHE_WALL.half, NICHE_WALL.front],
  ...[-TOWER.x, TOWER.x].map(x => [x - TOWER.half, TOWER.z - TOWER.half, x + TOWER.half, TOWER.z + TOWER.half]),
] as const

/** How far the stream, coming from the back, dammed up against the walls before it froze. */
function backwater(x: number, z: number) {
  return Math.max(...walls.map(([x0, z0, x1, z1]) => {
    const reach = Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0))
    return clamp(1 - reach / 4) * (z < z0 ? 3 : 1.4)
  }))
}

/** Thickness share of a sheet over a column: 1 in its body, falling to 0 along a rim frayed into lobes. */
function sheetBody(p: IslandPrefab, x: number, z: number, sheet: keyof typeof SHEETS) {
  const { x: rx, z: rz, center, edge, fray } = SHEETS[sheet]
  const lobes = (noise(x / 7 + 40, z / 7 + 40, p.seed + sheet.length) - .5) * fray
  const rim = (Math.abs(x / rx) ** 3 + Math.abs((z - center) / rz) ** 3) ** (1 / 3) + lobes
  return 1 - (1 - clamp((1 - rim) / edge)) ** 2
}

/**
 * Crust height over a column, or undefined beyond the field. Broad mounds carry pressure ridges that bow downstream,
 * and both sheets follow the real terrain at their rim instead of ending in a wall.
 */
function crust(p: IslandPrefab, x: number, z: number, foot: number) {
  if (Math.abs(x) <= 2 && z >= foot) return
  const body = sheetBody(p, x, z, 'tongue')
  const mounds = (noise(x / 9, z / 9, p.seed + 1) - .5) * 4
  const ridges = .7 * Math.sin(Math.hypot(x, z + 30) * .95 + noise(x / 9, z / 9, p.seed + 2) * 6)
  const ground = p.ground(x, z)
  // The early sheet stays clear of the way up to the portal.
  const apron = Math.abs(x) <= 3 && z > NAVE.front ? 0 : 2.4 * sheetBody(p, x, z, 'apron')
  const tongue = (STREAM + mounds + ridges + backwater(x, z) - ground) * body
  const top = level(x, z) ? STREAM : Math.round(ground + Math.max(apron, tongue))
  return top > ground ? { top, body, hollow: body > .9 && mounds + ridges < -1.2 } : undefined
}

/** Lowest and highest level at which the stream touches a wall column, seen from outside and from the floor within. */
export function shoreline(p: IslandPrefab, x: number, z: number) {
  const outside = [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]
    .filter(([nx, nz]) => !walls.some(([x0, z0, x1, z1]) => nx >= x0 && nx <= x1 && nz >= z0 && nz <= z1))
    .map(([nx, nz]) => crust(p, nx, nz, FIELD.z1 + 1)?.top ?? p.ground(nx, nz))
  return [Math.min(STREAM, ...outside), Math.max(...outside.length ? outside : [STREAM])]
}

/**
 * The frozen lava field that swallowed the village. Glassy streaks and ash-filled hollows break up the basalt, and
 * narrow fissures still show embers in their depth.
 */
export function lavaField(p: IslandPrefab) {
  const foot = stepsFoot(p) ?? FIELD.z1
  for (let x = -FIELD.x; x <= FIELD.x; x++) for (let z = FIELD.z0; z <= FIELD.z1; z++) {
    const column = crust(p, x, z, foot)
    if (!column) continue
    const { top, body, hollow } = column
    const fissure = !level(x, z) && body > .9 && top > 3 && Math.abs(noise(x / 6, z / 6, p.seed + 3) - .5) < .03
    p.post(x, fissure ? top - 1 : top, z, B.Basalt)
    if (fissure) {
      p.cell(x, top - 1, z, B.Emberstone)
      continue
    }
    const streak = noise(x / 3, z / 5, p.seed + 4)
    if (hollow && !level(x, z)) p.cell(x, top, z, B.Cinder)
    else if (streak > .7) p.cell(x, top, z, B.Obsidian)
  }
}

const firstTread = NAVE.front + 2

/** Row in which a flight falling one block per step from the portal meets the terrain. */
function stepsFoot(p: IslandPrefab) {
  for (let step = 0; step <= 12; step++) {
    const rise = p.ground(0, firstTread + step) - STREAM + step
    if (rise >= 0) return rise <= 1 ? firstTread + step : undefined
  }
}

/** Broad basalt treads climb from the terrain onto the stream in front of the portal. */
export function streamSteps(p: IslandPrefab) {
  const foot = stepsFoot(p)
  if (foot === undefined) return
  p.access(0, foot)
  p.cell(3, p.ground(3, foot) + 1, foot, B.TrailSign)
  for (let z = firstTread; z < foot; z++) {
    const y = STREAM - (z - firstTread)
    for (let x = -1; x <= 1; x++) p.post(x, y - 1, z, B.BasaltBricks)
    p.box(-1, y, z, 1, y, z, B.BasaltStairs + (p.rotation + 2) % 4)
    p.box(-1, y + 1, z, 1, y + 4, z, B.Air)
  }
}
