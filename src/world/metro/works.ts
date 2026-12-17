import { Block } from '../block-ids'
import { chunkOf, columnKey, METRO_INTERCHANGE_GENERATOR_VERSION, METRO_RIGHT_OF_WAY_GENERATOR_VERSION } from '../grid'
import type { Vec3 } from '../grid'
import type { VoxelBrush } from '../prefabs/voxel-brush'
import type { MetroDockCell, MetroLine, MetroNetwork, MetroStop, RailPoint } from './network'
import { SURFACE_PLATFORM_END, surfaceStationCell, WIDE_METRO_PLATFORM_END, WIDE_METRO_TRACKS } from './network'
import { LANDING_LENGTH, metroStairs, metroTransferLevel, openTransferPort, stairCell, stampMetroStairs, STRAIGHT_STAIR_START } from './stairs'
import { stampInterchange, transferPaths } from './interchange'
import { passageTurns } from './passage-turns'
import { stampPlatformStair } from './platform-stair'
import { gradedSegments, railHeight } from './grades'
import { metroTurnRadius, railTurn } from './rail-turn'
import { stampDockAccess, stampDockSign } from './dock-access'
import { stampStairFoundation } from './stair-foundation'
import { stampViaductPier } from './viaduct'
import type { Terrain } from '../terrain'
import { railAtSharedPlatform, sharedPlatformAccess, stampSharedPlatform } from './shared-platform'
import { stampSurfaceStation, surfaceAccessEnd, surfaceStationRoom } from './surface-station-works'
import { reservesStationStairs } from './walking-access'

const walls: readonly number[] = [Block.GraniteAshlar, Block.FlemishBrick, Block.SlateAshlar, Block.MarbleTiles]
const tiles = [Block.SlateMosaic, Block.GlazedTerracotta, Block.BasaltBricks, Block.QuartzPillar]
const lamps = [Block.QuartzLantern, Block.CopperLantern, Block.Glow, Block.PaperLantern]

interface Track { from: RailPoint; to: RailPoint; y: number; style: number; line: number; raisedRails: boolean; graded: boolean;
  axis: 0 | 1; exposed: boolean; modernLighting: boolean }
interface Passage { point: RailPoint; level: number }
type SharedAccess = ReturnType<typeof sharedPlatformAccess>
interface Works { tracks: Track[]; stops: MetroStop[]; passages: Passage[]; shared: [MetroStop, MetroStop][]; islandStairs: SharedAccess[]; dockPath: MetroDockCell[];
  curveCells: Vec3[]; dockSign?: MetroStop }

const tunnelCeiling = (style: number) => style === 1 ? 6 : 5
const stationCeiling = (style: number) => style === 3 ? 8 : 6

function tunnel(brush: VoxelBrush, { from: [x, z], to: [nx, nz], y, style, exposed }: Track, shell: boolean,
  ground?: (x: number, z: number) => number) {
  const width = (style === 2 ? 4 : 3) + Number(shell)
  if (exposed) {
    if (shell) brush.fill([Math.min(x, nx) - 2, y - 2, Math.min(z, nz) - 2],
      [Math.max(x, nx) + 2, y - 1, Math.max(z, nz) + 2], walls[style])
    else {
      brush.fill([Math.min(x, nx) - 2, y, Math.min(z, nz) - 2],
        [Math.max(x, nx) + 2, y + 6, Math.max(z, nz) + 2], Block.Air)
      if (ground) for (let px = Math.max(brush.minX, Math.min(x, nx) - 2); px <= Math.min(brush.maxX, Math.max(x, nx) + 2); px++) {
        for (let pz = Math.max(brush.minZ, Math.min(z, nz) - 2); pz <= Math.min(brush.maxZ, Math.max(z, nz) + 2); pz++) {
          const top = ground(px, pz) + 2
          if (top > y + 6) brush.fill([px, y + 7, pz], [px, top, pz], Block.Air)
        }
      }
    }
    return
  }
  const height = tunnelCeiling(style) - 1
  brush.fill([Math.min(x, nx) - width, y - Number(shell), Math.min(z, nz) - width],
    [Math.max(x, nx) + width, y + height + Number(shell), Math.max(z, nz) + width], shell ? walls[style] : Block.Air)
}

function rails(brush: VoxelBrush, { from: [x, z], to: [nx, nz], y, style, raisedRails, graded, axis, exposed, modernLighting }: Track,
  terrain?: Terrain) {
  const alongX = axis === 0
  const floor = y - 1
  const start = alongX ? Math.min(x, nx) : Math.min(z, nz)
  const end = alongX ? Math.max(x, nx) : Math.max(z, nz)
  const low = Math.max(start, alongX ? brush.minX : brush.minZ)
  const high = Math.min(end, alongX ? brush.maxX : brush.maxZ)
  const point = (along: number, across: number, level: number): Vec3 => alongX ? [along, level, z + across] : [x + across, level, along]
  if (graded) brush.fill(point(start, -2, floor), point(end, 2, floor), walls[style])
  if (raisedRails) {
    brush.fill(point(start, 0, y), point(end, 0, y), alongX ? Block.MetroRailX : Block.MetroRailZ)
    if (exposed) for (const edge of [-2, 2]) {
      brush.fill(point(start, edge, y), point(end, edge, y), Block.IronFence)
      if (!terrain) for (let along = low; along <= high; along++) {
        if (along % 8 === 0) brush.fill(point(along, edge, y - 40), point(along, edge, y - 2), walls[style],
          existing => existing === Block.Air || existing === Block.Water)
      }
    }
    if (exposed && terrain) {
      const pierStart = Math.max(start, (alongX ? brush.minX : brush.minZ) - 2)
      const pierEnd = Math.min(end, (alongX ? brush.maxX : brush.maxZ) + 2)
      for (let u = Math.ceil(pierStart / 16) * 16; u <= pierEnd; u += 16) stampViaductPier(brush, terrain, point(u, 0, y), axis, walls[style])
    }
  } else for (const side of [-1, 1]) brush.fill(point(start, side, floor), point(end, side, floor), Block.TinPlate)
  for (let along = low; along <= high; along++) {
    if (along % 3 === 0) brush.write(...point(along, 0, floor), tiles[style])
    if (!exposed && !modernLighting && along > start + 6 && along < end - 6 && along % 19 === 0) {
      brush.write(...point(along, 3, y + 3), lamps[style])
    }
  }
}

/** Fit lights in an existing ceiling tile after crossing tunnels and stations have been carved. */
function tunnelLights(brush: VoxelBrush, { from, to, axis, y, style, exposed, modernLighting }: Track) {
  if (exposed || !modernLighting) return
  const low = Math.max(Math.min(from[axis], to[axis]), axis === 0 ? brush.minX : brush.minZ)
  const high = Math.min(Math.max(from[axis], to[axis]), axis === 0 ? brush.maxX : brush.maxZ)
  const ceiling = y + tunnelCeiling(style)
  for (let along = Math.ceil(low / 8) * 8; along <= high; along += 8) {
    let installed = false
    for (let roof = ceiling; roof <= ceiling + 2 && !installed; roof++) {
      const point: Vec3 = axis === 0 ? [along, roof, from[1]] : [from[0], roof, along]
      brush.write(...point, Block.MetroCeilingLight, existing => {
        installed = existing === Block.MetroCeilingLight || walls.includes(existing)
        return installed
      })
    }
  }
}

function room(brush: VoxelBrush, stop: MetroStop, shell: boolean) {
  if (stop.surface) return surfaceStationRoom(brush, stop, walls[stop.style], shell)
  const [x, y, z] = stop.rail.map(Math.floor)
  if (stop.oppositeRail) {
    const at = (u: number, v: number, h: number): Vec3 => stop.axis === 0 ? [x + u, y + h, z + v * stop.side] : [x + v * stop.side, y + h, z + u]
    const edge = Number(shell)
    const length = stop.wide ? WIDE_METRO_PLATFORM_END : 7
    const end = (stop.wide ? WIDE_METRO_TRACKS : 10) + 4
    brush.fill(at(-length - edge, -4 - edge, -edge), at(length + edge, end + edge, stationCeiling(stop.style) - 1 + edge),
      shell ? walls[stop.style] : Block.Air)
    return
  }
  const length = 7 + Number(shell), width = 9 + Number(shell)
  const a = stop.axis === 0 ? length : width, b = stop.axis === 0 ? width : length
  const height = stop.style === 3 ? 7 : 5
  brush.fill([x - a, y - Number(shell), z - b], [x + a, y + height + Number(shell), z + b], shell ? walls[stop.style] : Block.Air)
}

function platform(brush: VoxelBrush, stop: MetroStop) {
  const [x, y, z] = stop.rail.map(Math.floor)
  const at = (u: number, v: number, h: number): Vec3 => stop.axis === 0 ? [x + u, y + h, z + v] : [x + v, y + h, z + u]
  if (stop.oppositeRail) {
    const length = stop.wide ? WIDE_METRO_PLATFORM_END : 7
    const railSide = (stop.wide ? WIDE_METRO_TRACKS : 10) - 2
    brush.fill(at(-length, stop.side * 2, 0), at(length, stop.side * railSide, 0), tiles[stop.style])
    for (const edge of [2, railSide]) brush.fill(at(-length, stop.side * edge, 0), at(length, stop.side * edge, 0), Block.BrassPanel)
    if (!stop.wide) for (const along of [-5, 0, 5]) for (const edge of [2, railSide]) {
      brush.write(...at(along, stop.side * edge, 4), lamps[stop.style])
    }
    return
  }
  for (const side of [-1, 1]) {
    brush.fill(at(-7, side * 2, 0), at(7, side * 8, 0), tiles[stop.style])
    brush.fill(at(-7, side * 2, 0), at(7, side * 2, 0), Block.BrassPanel)
    for (const along of [-6, 0, 6]) {
      brush.fill(at(along, side * 9, 1), at(along, side * 9, 4), stop.style === 3 ? Block.QuartzPillar : walls[stop.style])
      brush.write(...at(along, side * 8, 4), lamps[stop.style])
    }
  }
}

function platformLights(brush: VoxelBrush, stop: MetroStop) {
  if (!stop.wide || stop.surface) return
  const [x, y, z] = stop.rail.map(Math.floor)
  const ceiling = y + stationCeiling(stop.style)
  for (const along of [-14, -7, 0, 7, 14]) for (const across of [3, WIDE_METRO_TRACKS - 3]) {
    const side = stop.side * across
    const at: Vec3 = stop.axis === 0 ? [x + along, ceiling, z + side] : [x + side, ceiling, z + along]
    brush.write(...at, Block.MetroCeilingLight, existing => existing === walls[stop.style])
  }
}

function entrance(brush: VoxelBrush, stop: MetroStop) {
  const [x, ground, z] = stop.shaft.map(Math.floor)
  const floor = ground - 1, base = Math.floor(stop.platform[1])
  brush.fill([x - 2, base, z - 2], [x + 2, floor, z + 2], walls[stop.style])
  brush.fill([x - 1, base, z - 1], [x + 1, floor + 1, z + 1], Block.Air)
  brush.fill([x - 3, floor - 2, z - 3], [x + 3, floor - 1, z + 3], walls[stop.style])
  brush.fill([x - 3, floor, z - 3], [x + 3, floor, z + 3], tiles[stop.style])
  brush.fill([x - 3, floor + 1, z - 3], [x + 3, floor + 4, z + 3], Block.Air)
  brush.fill([x - 1, floor - 2, z - 1], [x + 1, floor, z + 1], Block.Air)
  const guard = [Block.IronFence, Block.CopperFence, Block.IronFence, Block.StoneFence][stop.style]
  for (const side of [-2, 2]) brush.fill([x + side, ground, z - 1], [x + side, ground, z + 1], guard)
  brush.fill([x - 1, ground, z - 2], [x + 1, ground, z - 2], guard)
  for (const side of [-1, 1]) brush.write(x + side, ground, z + 2, guard)
  brush.fill([x, base + 1, z - 1], [x, floor + 1, z - 1], Block.IronLadder + 2)
  const doorAxis = stop.axis === 0 ? 2 : 0
  const openX = doorAxis === 0 ? -stop.side : 0, openZ = doorAxis === 2 ? -stop.side : 0
  brush.fill([x, base, z], [x + openX * 4, base + 2, z + openZ * 4], Block.Air)
  for (const dx of [-3, 3]) for (const dz of [-3, 3]) {
    brush.fill([x + dx, floor + 1, z + dz], [x + dx, floor + 3, z + dz], walls[stop.style])
    brush.write(x + dx, floor + 3, z + dz, lamps[stop.style])
  }
  const [ex, , ez] = stop.entrance.map(Math.floor)
  brush.write(ex, floor, ez, Block.BrassPanel)
  if (stop.style === 0 || stop.style === 2) {
    const window = stop.style === 2 ? Block.IronWindow + Number(stop.axis === 0) : Block.CopperGrille
    if (stop.axis === 0) brush.fill([x - 2, floor + 2, z - 3], [x + 2, floor + 2, z - 3], window)
    else brush.fill([x - 3, floor + 2, z - 2], [x - 3, floor + 2, z + 2], window)
  }
  const roof = [Block.CopperPanel, Block.Brick, Block.CopperGrille, Block.QuartzPillar][stop.style]
  brush.fill([x - 3, floor + 4, z - 3], [x + 3, floor + 4, z + 3], roof)
  if (stop.style === 1 || stop.style === 3) brush.fill([x - 1, floor + 5, z - 3], [x + 1, floor + 5, z + 3], roof)
}

export class MetroWorks {
  private readonly columns = new Map<string, Works>()
  private readonly stairs = new Map<number, ReturnType<typeof metroStairs>>()
  private readonly surfaceStops: MetroStop[]

  constructor(readonly network: MetroNetwork, private readonly terrain?: Terrain) {
    this.surfaceStops = network.stops.filter(stop => stop.surface)
    const raisedRails = network.stops.some(stop => stop.enclosedStairs || stop.surface)
    const modernLighting = network.stops.some(stop => stop.wide)
    for (const line of network.lines) for (const track of [line.track, line.reverse?.track ?? []]) {
      for (let i = 1; i < track.length; i++) {
        const [from, to] = [track[i - 1], track[i]]
        const axis = from[0] === to[0] ? 1 : 0
        for (const part of gradedSegments(line, from, to)) {
          const segment: Track = { ...part, axis, line: line.id, style: line.style, raisedRails, modernLighting,
            graded: !!line.crossings || !!line.surface || !!line.mountain || !!line.surfaceStations || !!line.transferRises || !!line.profile }
          this.index(part.from, part.to, 5, cell => cell.tracks.push(segment))
        }
      }
      if (line.threeWagons) this.indexCurves(line, track)
    }
    const portGroups = new Map<number, { ports: Map<RailPoint, MetroStop | undefined>; level: number }>()
    const addPort = (stop: MetroStop, port: RailPoint, shared = false) => {
      const group = stop.interchange ?? -1
      let entry = portGroups.get(group)
      if (!entry) portGroups.set(group, entry = { ports: new Map(), level: metroTransferLevel(stop) })
      entry.ports.set(port, shared ? undefined : stop)
    }
    const shared = new Map<number, MetroStop>()
    const reserved: RailPoint[] = []
    for (const stop of network.stops) {
      const [x, , z] = stop.rail
      this.index([x, z], [x, z], stop.wide ? 26 : stop.oppositeRail ? 19 : 11, cell => cell.stops.push(stop))
      if (stop.surface) {
        const end = surfaceAccessEnd(stop)
        const [sx, , sz] = surfaceStationCell(stop, end, 0, WIDE_METRO_TRACKS / 2)
        this.index([x, z], [sx, sz], 3, cell => {
          if (!cell.stops.includes(stop)) cell.stops.push(stop)
        })
        continue
      }
      if (!stop.oppositeRail) continue
      if (stop.platformStair !== undefined && stop.sharedEntrance !== undefined) continue
      if (stop.sharedPlatform && stop.interchange !== undefined) {
        const peer = shared.get(stop.interchange)
        if (peer) {
          const [px, , pz] = railAtSharedPlatform(peer)
          const [sx, , sz] = railAtSharedPlatform(stop)
          this.index([px, pz], [sx, sz], 11, cell => cell.shared.push([peer, stop]))
          if (peer.sharedEntrance !== undefined || stop.sharedEntrance !== undefined) {
            const access = sharedPlatformAccess(peer, stop)
            addPort(stop, access.port, true)
            reserved.push(...access.reserved)
            this.index(access.reserved[0], access.port, 2, cell => cell.islandStairs.push(access))
          }
        } else shared.set(stop.interchange, stop)
      }
      const access = metroStairs(stop)
      this.stairs.set(stop.id, access)
      const extra = stop.straightStairs ? access.rows.at(-1)!.u + (access.port ? 0 : 6)
        : stop.trailApproach ? 10 + stop.trailApproach : 9
      const [sx, , sz] = stairCell(stop, extra, 0, 2)
      if (stop.straightStairs || stop.trailApproach) this.index([x, z], [sx, sz], 10, cell => {
        if (!cell.stops.includes(stop)) cell.stops.push(stop)
      })
      if (access.port) addPort(stop, access.port)
      const narrow = stop.straightStairs && access.port
      const shaftStart = narrow ? STRAIGHT_STAIR_START : stop.enclosedStairs ? -7 : -5
      const shaftEnd = stop.straightStairs ? extra - (narrow ? LANDING_LENGTH : 0) : 9
      for (let u = shaftStart; u <= shaftEnd; u++) for (let v = -2; v <= (narrow ? 2 : 6); v++) {
        const [sx, , sz] = stairCell(stop, u, 0, v)
        reserved.push([sx, sz])
      }
    }
    const harborBlocked = terrain && terrain.version >= METRO_RIGHT_OF_WAY_GENERATOR_VERSION
      ? (x: number, z: number) => terrain.dock.reserves(x - 2, x + 2, z - 2, z + 2) : undefined
    if (terrain && terrain.version >= METRO_INTERCHANGE_GENERATOR_VERSION) network.passageTurns = []
    for (const { ports, level } of portGroups.values()) {
      const cells = transferPaths([...ports.keys()], reserved, harborBlocked)
      network.passageTurns?.push(...passageTurns(cells, ports, level))
      for (const point of cells) this.index(point, point, 2, cell => cell.passages.push({ point, level }))
    }
    for (const cell of network.dockPath ?? []) {
      const [x, , z] = cell.at
      this.index([x, z], [x, z], 0, works => works.dockPath.push(cell))
    }
    const hub = network.stops.find(stop => stop.dockAccess && stop.dockPosts?.length)
    if (hub) {
      const [x, , z] = hub.dockAccess!
      this.index([x, z], [x, z], 4, works => { works.dockSign = hub })
    }
  }

  has(cx: number, cz: number) { return this.columns.has(columnKey(cx, cz)) }

  topY(cx: number, cz: number) {
    const works = this.columns.get(columnKey(cx, cz))
    if (!works) return 0
    return Math.max(0, ...works.tracks.map(track => track.y + 8),
      ...works.stops.map(stop => Math.max(stop.entrance[1] + 5, stop.platform[1] + 6)))
  }

  /** Leave room for tree crowns along exposed platforms and their pedestrian access. */
  reservesSurfaceTree(x: number, z: number, reach: number) {
    if (this.terrain) {
      const gap = reach + 3
      for (let cz = chunkOf(z - gap); cz <= chunkOf(z + gap); cz++) for (let cx = chunkOf(x - gap); cx <= chunkOf(x + gap); cx++) {
        if (this.columns.get(columnKey(cx, cz))?.tracks.some(({ exposed, from, to }) => exposed &&
          x >= Math.min(from[0], to[0]) - gap && x <= Math.max(from[0], to[0]) + gap &&
          z >= Math.min(from[1], to[1]) - gap && z <= Math.max(from[1], to[1]) + gap)) return true
      }
    }
    return this.reservesSurfaceStation(x, z, reach)
  }

  private reservesSurfaceStation(x: number, z: number, reach: number) {
    return this.surfaceStops.some(stop => {
      const dx = x - Math.floor(stop.rail[0]), dz = z - Math.floor(stop.rail[2])
      const u = stop.axis === 0 ? dx : dz
      const v = (stop.axis === 0 ? dz : dx) * stop.side
      if (Math.abs(u) <= SURFACE_PLATFORM_END + reach && v >= -4 - reach && v <= WIDE_METRO_TRACKS + 4 + reach) return true
      const end = surfaceAccessEnd(stop)
      return u >= Math.min(0, end) - reach && u <= Math.max(0, end) + reach &&
        Math.abs(v - WIDE_METRO_TRACKS / 2) <= 2 + reach
    })
  }

  /** Leave existing station structures, track beds and tunnel roofs intact when grading a footpath. */
  trailClearance(x: number, z: number) {
    if (this.reservesSurfaceStation(x, z, 0)) return Infinity
    const works = this.columns.get(columnKey(chunkOf(x), chunkOf(z)))
    let height = -Infinity
    for (const stop of works?.stops ?? []) {
      if (reservesStationStairs(stop, x, z)) return Infinity
      if (!stop.surface) {
        const [rx, y, rz] = stop.rail.map(Math.floor)
        const u = stop.axis === 0 ? x - rx : z - rz
        const v = (stop.axis === 0 ? z - rz : x - rx) * stop.side
        if (Math.abs(u) <= WIDE_METRO_PLATFORM_END + 1 && v >= -10 && v <= WIDE_METRO_TRACKS + 5) {
          height = Math.max(height, y + stationCeiling(stop.style))
        }
      }
    }
    for (const { from, to, style, y, exposed } of works?.tracks ?? []) {
      const reach = exposed ? 2 : style === 2 ? 5 : 4
      if (x >= Math.min(from[0], to[0]) - reach && x <= Math.max(from[0], to[0]) + reach &&
        z >= Math.min(from[1], to[1]) - reach && z <= Math.max(from[1], to[1]) + reach) {
        if (exposed) return Infinity
        height = Math.max(height, y + tunnelCeiling(style))
      }
    }
    for (const { point, level } of works?.passages ?? []) {
      if (Math.abs(x - point[0]) <= 2 && Math.abs(z - point[1]) <= 2) height = Math.max(height, level + 5)
    }
    return height
  }

  reservesDockFixture(x: number, z: number) {
    const works = this.columns.get(columnKey(chunkOf(x), chunkOf(z)))
    if (works?.dockPath.some(({ at, reused }) => !reused && at[0] === x && at[2] === z)) return true
    const sign = works?.dockSign
    if (!sign?.dockAccess || sign.dockAccess[2] !== z) return false
    return x >= Math.min(sign.dockAccess[0] - 1, ...(sign.dockPosts ?? [])) &&
      x <= Math.max(sign.dockAccess[0] + 1, ...(sign.dockPosts ?? []))
  }

  stamp(brush: VoxelBrush, cx: number, cz: number, ground?: (x: number, z: number) => number) {
    const works = this.columns.get(columnKey(cx, cz))
    if (!works) return
    if (ground) for (const stop of works.stops) stampStairFoundation(brush, stop, walls[stop.style], ground)
    for (const line of this.network.lines) {
      const tracks = works.tracks.filter(track => track.line === line.id)
      const stops = works.stops.filter(stop => stop.line === line.id)
      for (const track of tracks) tunnel(brush, track, true)
      for (const stop of stops) room(brush, stop, true)
      for (const track of tracks) tunnel(brush, track, false, ground)
      for (const stop of stops) room(brush, stop, false)
      for (const track of tracks) rails(brush, track, this.terrain)
      for (const stop of stops) platform(brush, stop)
    }
    for (const [a, b] of works.shared) stampSharedPlatform(brush, a, b)
    for (const stop of works.stops) if (stop.platformStair !== undefined) {
      const upper = this.network.stops[stop.platformStair]
      if (upper.platform[1] > stop.platform[1]) stampPlatformStair(brush, upper, stop)
    }
    for (const access of works.islandStairs) access.stamp(brush)
    for (const point of works.curveCells) brush.write(...point, Block.Air,
      existing => existing === Block.MetroRailX || existing === Block.MetroRailZ)
    for (const stop of works.stops) {
      const access = this.stairs.get(stop.id)
      if (stop.surface) stampSurfaceStation(brush, stop, walls[stop.style], tiles[stop.style], lamps[stop.style])
      else if (access) stampMetroStairs(brush, stop, access.rows)
      else if (!stop.oppositeRail) entrance(brush, stop)
    }
    const marked = this.network.passageTurns !== undefined
    if (works.passages.length) {
      for (const level of new Set(works.passages.map(cell => cell.level))) {
        stampInterchange(brush, works.passages.filter(cell => cell.level === level).map(cell => cell.point), level,
          this.network.lines.some(line => line.threeWagons))
      }
      if (marked) for (const { point: [x, z], level } of works.passages) brush.write(x, level - 1, z, Block.BrassPanel)
      for (const access of works.islandStairs) access.headroom(brush)
    }
    if (works.passages.length || marked) {
      for (const stop of works.stops) {
        const access = this.stairs.get(stop.id)
        if (access?.port) openTransferPort(brush, stop, access.rows, marked)
      }
    }
    stampDockAccess(brush, works.dockPath)
    if (works.dockSign) stampDockSign(brush, works.dockSign.dockAccess!, works.dockSign.dockPosts!)
    for (const track of works.tracks) tunnelLights(brush, track)
    for (const stop of works.stops) platformLights(brush, stop)
  }

  private indexCurves(line: MetroLine, track: RailPoint[]) {
    for (let index = 1; index < track.length - 1; index++) {
      const curve = railTurn(track, index, metroTurnRadius(line.threeWagons))
      if (!curve) continue
      const [x, z] = curve.pivot
      for (const [px, pz] of [curve.from, curve.to]) for (let step = 0; step < curve.radius; step++) {
        const cx = x + step * Math.sign(px - x), cz = z + step * Math.sign(pz - z)
        this.index([cx, cz], [cx, cz], 0, cell => cell.curveCells.push([cx, Math.round(railHeight(line, cx, cz)), cz]))
      }
    }
  }

  private index(a: RailPoint, b: RailPoint, margin: number, write: (cell: Works) => void) {
    for (let z = chunkOf(Math.min(a[1], b[1]) - margin); z <= chunkOf(Math.max(a[1], b[1]) + margin); z++) {
      for (let x = chunkOf(Math.min(a[0], b[0]) - margin); x <= chunkOf(Math.max(a[0], b[0]) + margin); x++) {
        const key = columnKey(x, z)
        let cell = this.columns.get(key)
        if (!cell) this.columns.set(key, cell = { tracks: [], stops: [], passages: [], shared: [], islandStairs: [], dockPath: [], curveCells: [] })
        write(cell)
      }
    }
  }
}
