import { Block } from '../block-ids'
import { type TrailGround, trailKey } from '../graded-trail'
import { CAVE_NETWORK_GENERATOR_VERSION, chunkOf, columnKey, type Vec3 } from '../grid'
import { hashAt } from '../noise'
import type { Terrain } from '../terrain'
import type { TrailFootprint } from '../mountain-trails'
import type { CaveBrush } from './cave-brush'
import { CaveMouth, type CaveEntrance, type MouthGround } from './cave-mouth'
import { caveName, caveStyle } from './cave-biomes'
import type { CaveRoof } from 'slop3.js/voxel/caves'
import { ConnectedCaves } from './connected-caves'
import { planRifts } from './rift-planner'
import { SubsurfaceCaves } from './subsurface-caves'
import type { Underground } from './underground'

type Connect = (entrance: CaveEntrance, free: (x: number, z: number) => boolean) => boolean

/** A shaped opening in the ground, together with the ground height it leaves behind. */
interface Opening {
  readonly cuts: ReadonlyMap<number, { readonly x: number; readonly z: number }>
  surface(x: number, z: number): number | undefined
  stamp(brush: CaveBrush, rock: number, surface: (x: number, z: number) => number): void
}

/** Survey the entrances once and stamp only the caves overlapping the generated chunk. */
export class IslandCaves {
  readonly entrances: CaveEntrance[] = []
  private readonly openings = new Map<string, Opening[]>()
  private readonly cuts = new Map<number, number>()
  private readonly connected?: ConnectedCaves
  private readonly underground: Underground
  private readonly ground: MouthGround

  constructor(private readonly terrain: Terrain, private readonly seed: number,
    blocked: (x: number, z: number) => boolean, connect: Connect) {
    const protectedGround = (x: number, z: number) => x < terrain.minX + 12 || x > terrain.maxX - 12 ||
      z < terrain.minZ + 12 || z > terrain.maxZ - 12 || Math.hypot(x, z) < 24 ||
      terrain.dock.reserves(x - 1, x + 1, z - 1, z + 1) || blocked(x, z)
    this.ground = {
      surface: (x, z) => terrain.surface(x, z), dry: (x, z) => terrain.waterlineAt(x, z),
      blocked: (x, z) => protectedGround(x, z) || this.cuts.has(trailKey(x, z)) || terrain.naturalSurfaceBlock(x, z) === Block.Lava,
    }
    this.connected = terrain.version >= CAVE_NETWORK_GENERATOR_VERSION ? new ConnectedCaves(terrain, seed) : undefined
    this.underground = this.connected ?? new SubsurfaceCaves(terrain, seed)
    this.surveyMouths(protectedGround, connect)
  }

  /** Crack the ground that is still free once every path and building stands. */
  openRifts() {
    const { terrain, seed, connected } = this
    if (connected) for (const rift of planRifts(terrain, seed, (tx, tz) => connected.hub(tx, tz), this.ground)) {
      this.open(rift, rift.entrance)
      connected.connectRift(rift)
    }
  }

  /** Look around the dock in widening rings for slopes that take a walkable portal and a trail. */
  private surveyMouths(protectedGround: (x: number, z: number) => boolean, connect: Connect) {
    const { terrain, seed, ground } = this
    const [dockX, , dockZ] = terrain.dock.trailHead
    const native: TrailGround = (x, z) => {
      if (protectedGround(x, z)) return
      const y = terrain.surface(x, z)
      if (y > terrain.waterlineAt(x, z) + 7 && terrain.naturalSurfaceBlock(x, z, y) !== Block.Lava) return [x, y, z]
    }
    const max = terrain.discoveryDensity === 'reich' && Math.min(terrain.width, terrain.depth) >= 384 ? 2 : 1
    const radii = [28, 44, 62, 84, 110, 148, 200, 270, 355]
    for (const [band, radius] of radii.entries()) {
      for (let i = 0; i < 10; i++) {
        const angle = (i + hashAt(band, 920, i, seed)) / 10 * Math.PI * 2
        const start = native(dockX + Math.round(Math.cos(angle) * radius), dockZ + Math.round(Math.sin(angle) * radius))
        if (!start || this.entrances.some(({ approach }) => Math.hypot(start[0] - approach[0], start[2] - approach[2]) < 50)) continue
        const first = Math.floor(hashAt(start[0], 901, start[2], seed) * 4)
        const gorge = start[1] > ground.dry(start[0], start[2]) + 20 && hashAt(start[0], 902, start[2], seed) > .40
        const style = caveStyle(terrain.biome, hashAt(start[0], 903, start[2], seed))
        const name = caveName(style, gorge) + (this.entrances.length ? ' am Höhenweg' : '')
        const mouth = [0, 1, 2, 3].map(offset => (first + offset) % 4).map(direction =>
          CaveMouth.survey(start, name, gorge ? 'gorge' : 'cave', direction, seed, ground)).find(candidate => candidate)
        if (!mouth || !connect(mouth.entrance, (x, z) => !mouth.cuts.has(trailKey(x, z)) && !this.cuts.has(trailKey(x, z)))) continue
        this.open(mouth, mouth.entrance)
        this.underground.connectMouth(mouth, style)
        if (this.entrances.length >= max) return
      }
    }
  }

  private open(opening: Opening, entrance: CaveEntrance) {
    this.entrances.push(entrance)
    const columns = new Set<string>()
    for (const { x, z } of opening.cuts.values()) {
      columns.add(columnKey(chunkOf(x), chunkOf(z)))
      const floor = opening.surface(x, z)
      if (floor !== undefined) this.cuts.set(trailKey(x, z), floor)
    }
    for (const key of columns) {
      const list = this.openings.get(key)
      if (list) list.push(opening)
      else this.openings.set(key, [opening])
    }
  }

  surface(x: number, z: number) { return this.cuts.get(trailKey(x, z)) }

  *surfaceCuts() { yield* this.cuts }

  /** Dig from a cellar towards the nearest cavern, if there is a dry one below. */
  tap(from: Vec3, width?: number) { return this.underground.descend?.(from, 0, width) ?? false }

  caverns() { return this.underground.caverns?.() ?? [] }

  /** Keep buildings placed after the caves off the openings. */
  intersects({ minX, maxX, minZ, maxZ }: TrailFootprint) {
    for (let z = minZ; z <= maxZ; z++) for (let x = minX; x <= maxX; x++) if (this.cuts.has(trailKey(x, z))) return true
    return false
  }

  stamp(brush: CaveBrush, cx: number, cz: number, rock: number, roof: CaveRoof) {
    const bedrock = (x: number, z: number) => Math.min(roof(x, z), (this.surface(x, z) ?? Infinity) - 2)
    this.underground.stamp(brush, cx, cz, bedrock)
    for (const opening of this.openings.get(columnKey(cx, cz)) ?? []) opening.stamp(brush, rock, this.ground.surface)
  }
}
