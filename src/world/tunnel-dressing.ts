import type { TrailCell, TrailGround } from './graded-trail'
import type { Vec3 } from './grid'
import type { TrailMaterials } from './trail-engineering'
import { trailTunnelRoof } from './trail-headroom'

type Side = readonly [number, number]
interface TunnelSurvey {
  ground: TrailGround
  occupied(x: number, z: number): boolean
  cellAt(x: number, z: number): TrailCell | undefined
}

interface TunnelStation {
  readonly cell: TrailCell
  readonly side: Side
  readonly style: TrailMaterials
  readonly rib: boolean
  readonly lamp: boolean
  readonly portal?: boolean
}

const hasRoof = (cell: TrailCell, roof: number) => (cell.nativeY ?? cell.at[1]) >= roof

/** Recess lights into finished ceilings or into the side of an open portal. */
export class TunnelDressing {
  private readonly pending: TunnelStation[] = []

  constructor(private readonly recessed: boolean, private readonly put: (at: Vec3, block: number) => void,
    private readonly walkingGrade: boolean) {}

  station(station: TunnelStation, survey: TunnelSurvey) {
    if (this.recessed) {
      this.pending.push(station)
      return
    }
    const [x, y, z] = station.cell.at
    if (station.rib) this.rib(station, survey, y + 5)
    if (station.lamp) this.put([x, y + 4, z], station.style.light)
  }

  finish(survey: TunnelSurvey) {
    const lights: [Vec3, number][] = []
    for (const station of this.pending) {
      const { cell, side, style, rib, lamp, portal } = station
      const [x, , z] = cell.at
      const roof = trailTunnelRoof(cell, survey.cellAt, this.walkingGrade)
      const covered = hasRoof(cell, roof)
      if (covered && (rib || portal)) this.rib(station, survey, roof)
      if (!lamp) continue
      const at: Vec3 | undefined = covered ? [x, roof, z] : this.wallLight(cell.at, side, roof - 2, survey)
      if (this.walkingGrade) lights.push([at ?? [x, roof, z], style.light])
      else if (at) this.put(at, style.light)
    }
    for (const [at, light] of lights) this.put(at, light)
    this.pending.length = 0
  }

  private wallLight([x, , z]: Vec3, [dx, dz]: Side, y: number, survey: TunnelSurvey): Vec3 | undefined {
    for (const bearing of [-1, 1]) for (let reach = 1; reach <= 2; reach++) {
      const nx = x + dx * bearing * reach, nz = z + dz * bearing * reach
      if (survey.cellAt(nx, nz)) continue
      if (!survey.occupied(nx, nz) && (survey.ground(nx, nz)?.[1] ?? -Infinity) >= y) {
        return [nx, y, nz]
      }
      break
    }
  }

  private rib({ cell, side: [dx, dz], style, portal }: TunnelStation, survey: TunnelSurvey, roof: number) {
    const [x, y, z] = cell.at
    const material = style.timber ? style.beam : style.stone
    this.put([x, roof, z], material)
    if (portal && hasRoof(cell, roof + 1)) this.put([x, roof + 1, z], style.trim)
    for (const side of [-1, 1]) {
      for (let lane = 1; lane <= 2; lane++) {
        const nx = x + dx * side * lane, nz = z + dz * side * lane
        const adjacent = survey.cellAt(nx, nz)
        if (adjacent?.work === 'tunnel' && adjacent.at[1] === y) {
          const height = this.recessed ? trailTunnelRoof(adjacent, survey.cellAt, this.walkingGrade) : roof
          if (!this.recessed || hasRoof(adjacent, height)) this.put([nx, height, nz], portal ? style.trim : material)
          continue
        }
        const native = survey.ground(nx, nz)
        if (!survey.occupied(nx, nz) && native && native[1] >= roof && native[1] <= y + 45) {
          for (let offset = 1; offset <= roof - y; offset++) {
            const trim = offset === 1 || offset === 4 || (portal && y + offset === roof)
            this.put([nx, y + offset, nz], trim ? style.trim : material)
          }
        }
        break
      }
    }
  }
}
