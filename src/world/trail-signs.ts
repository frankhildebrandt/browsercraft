import { Block } from './block-ids'
import type { IslandBiome } from './biomes'
import { trailKey, type TrailGround } from './graded-trail'
import type { Vec3 } from './grid'
import { TrailFixtures } from './trail-fixtures'

export interface TrailDirection {
  readonly name: string
  readonly dx: number
  readonly dz: number
  readonly distance: number
  readonly pathType?: 'Naturpfad' | 'Bergpfad' | 'Klettersteig' | 'Gratpfad' | 'Felstunnel' | 'Höhleneingang'
}

const materials = new Map<number, number>([[Block.AlpineTrailMarker, Block.Granite],
  [Block.SandstoneTrailMarker, Block.SandstoneAshlar], [Block.SlateTrailMarker, Block.SlateAshlar]])
const dry = new Set<IslandBiome>(['wueste', 'grauweite', 'steppe', 'rotbruch', 'mediterran'])
const cold = new Set<IslandBiome>(['frostfjord', 'winterlande', 'klippen'])

export const isTrailSign = (id: number) => id === Block.TrailSign || materials.has(id)

export const trailDirection = (name: string, [x, , z]: Vec3, next: Vec3, distance: number,
  pathType?: TrailDirection['pathType']): TrailDirection =>
  ({ name, dx: next[0] - x, dz: next[2] - z, distance, ...(pathType && { pathType }) })

export class TrailSigns extends TrailFixtures {
  private readonly plates = new Map<number, { at: Vec3; station: Vec3; directions: readonly TrailDirection[] }>()
  private readonly waymark: number

  constructor(biome: IslandBiome = 'temperate', private readonly spacing = 0) {
    super()
    this.waymark = biome === 'alpen' ? Block.AlpineTrailMarker : dry.has(biome) ? Block.SandstoneTrailMarker
      : cold.has(biome) ? Block.SlateTrailMarker : Block.TrailSign
  }

  atBlock([x, y, z]: Vec3) {
    const sign = this.plates.get(trailKey(x, z))
    if (sign?.at[1] === y) return sign.directions
  }

  mark(station: Vec3, directions: readonly TrailDirection[], ground: TrailGround, waymark = false) {
    if (this.consolidate(station, directions)) return true
    const [x, y, z] = station
    for (let radius = 1; radius <= 4; radius++) {
      for (const [dx, dz] of [[radius, 0], [-radius, 0], [0, -radius], [0, radius]]) {
        const base = ground(x + dx, z + dz)
        if (!base || this.has(base[0], base[2]) || Math.abs(y - base[1]) > 3) continue
        const height = Math.max(base[1], y) + (waymark && this.waymark !== Block.TrailSign ? 1 : 2)
        if (this.tooClose([base[0], height, base[2]])) continue
        this.post(base, y, directions, waymark, station)
        return true
      }
    }
  }

  post(base: Vec3, floor: number, directions: readonly TrailDirection[], waymark = false, station: Vec3 = base) {
    if (this.consolidate(station, directions)) return
    const block = waymark ? this.waymark : Block.TrailSign
    const supports = Array<number>(Number(block === Block.TrailSign) + Math.max(0, floor - base[1]))
      .fill(materials.get(block) ?? Block.LarchLog)
    this.add(base, [...supports, block])
    this.plates.set(trailKey(base[0], base[2]), { at: [base[0], base[1] + supports.length + 1, base[2]], station, directions })
  }

  private consolidate(station: Vec3, directions: readonly TrailDirection[]) {
    if (!this.spacing) return false
    for (const plate of this.plates.values()) {
      if (!this.close(plate.station, station, 4)) continue
      const combined = new Map(plate.directions.map(direction => [direction.name, direction]))
      for (const direction of directions) {
        const previous = combined.get(direction.name)
        if (!previous || (direction.pathType && !previous.pathType)) combined.set(direction.name, direction)
      }
      plate.directions = [...combined.values()]
      return true
    }
    return false
  }

  private close([x, y, z]: Vec3, [tx, ty, tz]: Vec3, distance: number) {
    return (x - tx) ** 2 + (y - ty) ** 2 + (z - tz) ** 2 < distance ** 2
  }

  private tooClose(at: Vec3) {
    if (!this.spacing) return false
    for (const plate of this.plates.values()) if (this.close(plate.at, at, this.spacing)) return true
    return false
  }
}
