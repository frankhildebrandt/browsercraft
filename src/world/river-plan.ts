import type { IslandBiome } from './biomes'
import type { Vec3 } from './grid'
import type { IslandShape } from 'slop3.js/terrain/islands'
import { hashAt, noise } from './noise'
import { WATERLINE } from './ocean'
import { RiverChannel } from './river-channel'

const moist = new Set<IslandBiome>(['alpen', 'temperate', 'birkenhain', 'nadelwald', 'herbstwald', 'nebelwald',
  'mammutwald', 'mangroven', 'regenwald', 'ebenholzdschungel', 'smaragdtal', 'mondseen', 'frostfjord', 'schlamm', 'sumpf', 'kronenfall'])
type Ground = (x: number, z: number) => number
type Reserve = (x: number, z: number, reach: number) => boolean
const directions = Array.from({ length: 16 }, (_, index) => [Math.cos(index * Math.PI / 8), Math.sin(index * Math.PI / 8)] as const)

export function planRivers(seed: number, biome: IslandBiome, outline: IslandShape, ground: Ground, reserved: Reserve): RiverChannel[] {
  const span = Math.min(outline.width, outline.depth)
  if (span < 512 || !moist.has(biome) || hashAt(0, 1831, 0, seed) < .17) return []
  const rivers: RiverChannel[] = []
  const reach = Math.min(720, span * .34)
  const spacing = Math.min(21, 9 + Math.sqrt(span / 32))
  const target = span >= 2048 ? 2 : 1
  for (let attempt = 0; attempt < 108 && rivers.length < target; attempt++) {
    const x = Math.round((hashAt(attempt, 1832, 0, seed) - .5) * outline.width * .87)
    const z = Math.round((hashAt(attempt, 1833, 0, seed) - .5) * outline.depth * .87)
    const coast = outline.inlandDistance(x, z)
    if (coast < 48 || coast > reach || reserved(x, z, 16)) continue
    const upper = ground(x, z)
    if (upper < WATERLINE + 17 || upper > WATERLINE + 195) continue
    if (rivers.some(river => Math.hypot(x - river.points[0][0], z - river.points[0][2]) < reach)) continue
    const route = findMouth([x, upper - 2, z], coast, spacing, seed, outline, ground, reserved, rivers)
    if (route) rivers.push(new RiverChannel(route, 4 + Math.floor(hashAt(attempt, 1834, 0, seed) * 3)))
  }
  return rivers
}

/** Prefer valleys and steady downhill travel. Strict coastal progress prevents loops. */
function findMouth(source: Vec3, inland: number, step: number, seed: number, outline: IslandShape, ground: Ground,
  reserved: Reserve, rivers: readonly RiverChannel[]) {
  const points = [source]
  let current = source
  for (let count = 0; count < 70; count++) {
    const [x, y, z] = current
    let best: { point: Vec3; coast: number; score: number } | undefined
    for (const [dx, dz] of directions) {
      const nx = Math.round(x + dx * step), nz = Math.round(z + dz * step)
      const coast = outline.inlandDistance(nx, nz)
      if (coast > inland - 1.4 || reserved(nx, nz, 14) || reserved((nx + x) / 2, (nz + z) / 2, 14) ||
        rivers.some(river => river.sample(nx, nz))) continue
      const groundY = ground(nx, nz)
      const above = groundY - y
      if (above > 17) continue
      const level = Math.max(WATERLINE, Math.min(y, groundY - 2))
      const grain = noise(nx / 38, nz / 38, seed + 1835)
      const score = (inland - coast) * 1.3 - Math.abs(above + 6) * .72 - Math.max(0, above) * 1.1 + grain * 13
      if (!best || score > best.score) best = { point: [nx, level, nz], coast, score }
    }
    if (!best) return
    current = best.point
    inland = best.coast
    points.push(best.point)
    if (inland <= -6 && current[1] === WATERLINE) return points.length >= 5 ? points : undefined
  }
}
