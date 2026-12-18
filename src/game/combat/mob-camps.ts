import type { Vec3 } from '../../world/grid'
import { hashAt, seedHash } from '../../world/noise'
import { WATERLINE } from '../../world/ocean'
import type { Terrain } from '../../world/terrain'
import { species } from './bestiary'
import type { MobKind } from './bestiary'
import { islandFauna } from './fauna'

/** A place where mobs of one species live: its members settle on stands around `anchor`. */
export interface MobCamp {
  /** Stable index of the camp on its island. */
  readonly id: number
  readonly kind: MobKind
  readonly level: number
  readonly count: number
  /** Rough spot on the natural surface; the room looks for real stands around it. */
  readonly anchor: Vec3
  /** The lair of a boss. */
  readonly lair?: true
}

/** The species that have a camp around some place, for quests that send players hunting. */
export interface Wildlife { readonly common: readonly MobKind[]; readonly elite?: MobKind; readonly boss?: MobKind }

/** Side of the squares the island is divided into; each holds at most one camp. */
const CELL = 32
/** Camps keep this far from the edge of their square, so neighbours never share a spot. */
const MARGIN = 5
/** No camp this close to the dock, where characters arrive and return to. */
export const SAFE_DOCK = 46
/** Up to this far from the dock only mobs live that leave a passer-by alone, so a new character finds its feet. */
export const CALM_DOCK = 110
/** Blocks from the dock at which camps reach the highest level of their species. */
const LEVEL_REACH = 640
/** No camp this close to a building of the island. */
const SETTLEMENT_REACH = 12
const CAMP_SHARE = .85
const ELITE_SHARE = .1
const ATTEMPTS = 6
/** Most members a camp has; mob ids reserve this many per camp. */
export const CAMP_SIZE = 8
/** Side of the territories an island is divided into; each holds the lair of at most one boss. */
const TERRITORY = 512
const LAIR_STEP = 14
/** A lair needs ground this level within a few blocks, so a huge body has room. */
const LAIR_SLOPE = 3
/** Land a territory needs before a boss settles in it, in spots of the search grid. */
const LAIR_LAND = 12
/** Ordinary camps keep this far from a lair, so nobody stumbles into the boss while hunting. */
const LAIR_CLEAR = 26
/** A lair lies at least this far from the dock; within the dock's territory, farther is better up to `LAIR_FAR`. */
const LAIR_DOCK = 100
const LAIR_FAR = 320
/** Blocks around a resident within which the mobs live that it sends players after. */
export const HUNT_REACH = 220
/** Blocks around a resident within which it has heard of a boss. */
export const BOUNTY_REACH = 640

/**
 * The camps of an island, decided by its seed and its natural terrain alone: every detail of a camp is known before
 * any of its columns is loaded. Camps avoid the sea, the dock and the island's buildings; near the dock only mobs live
 * that do not attack on sight, and the farther a camp lies from it, the stronger its mobs. Every territory of the
 * island has the lair of one boss. Camps are planned square by square on demand, so the largest islands cost no more
 * than the surroundings of their players.
 */
export class MobCamps {
  private readonly seed: number
  private readonly columns: number
  private readonly rows: number
  private readonly territoryColumns: number
  private readonly territoryRows: number
  private readonly cells = new Map<number, MobCamp | null>()
  private readonly lairs = new Map<number, MobCamp | null>()
  private readonly dock: Vec3
  private readonly levelReach: number
  private readonly calm: number

  constructor(private readonly terrain: Terrain, seed: string, dock: Vec3 = terrain.dock.position) {
    this.seed = seedHash(`${seed}:mobs`)
    this.dock = dock
    this.columns = Math.ceil(terrain.width / CELL)
    this.rows = Math.ceil(terrain.depth / CELL)
    this.territoryColumns = Math.ceil(terrain.width / TERRITORY)
    this.territoryRows = Math.ceil(terrain.depth / TERRITORY)
    const reach = Math.max(terrain.width, terrain.depth) * .55
    this.levelReach = Math.min(LEVEL_REACH, reach)
    this.calm = Math.min(CALM_DOCK, reach / 2)
  }

  /** Camps whose anchor lies within `radius` blocks of (`x`, `z`), lairs among them. */
  near(x: number, z: number, radius: number): MobCamp[] {
    if (this.terrain.moon) return []
    const { minX, minZ } = this.terrain
    const found: MobCamp[] = []
    const first = (value: number, min: number) => Math.max(0, Math.floor((value - radius - min) / CELL))
    const last = (value: number, min: number, count: number) => Math.min(count - 1, Math.floor((value + radius - min) / CELL))
    for (let row = first(z, minZ); row <= last(z, minZ, this.rows); row++) {
      for (let column = first(x, minX); column <= last(x, minX, this.columns); column++) {
        const camp = this.cell(column, row)
        if (camp && Math.hypot(camp.anchor[0] - x, camp.anchor[2] - z) <= radius) found.push(camp)
      }
    }
    return [...found, ...this.lairsNear(x, z, radius)]
  }

  /** Lairs within `radius` blocks of (`x`, `z`), nearest first. */
  lairsNear(x: number, z: number, radius: number): MobCamp[] {
    if (this.terrain.moon) return []
    const { minX, minZ } = this.terrain
    const distance = ({ anchor }: MobCamp) => Math.hypot(anchor[0] - x, anchor[2] - z)
    const found: MobCamp[] = []
    const first = (value: number, min: number) => Math.max(0, Math.floor((value - radius - min) / TERRITORY))
    const last = (value: number, min: number, count: number) => Math.min(count - 1, Math.floor((value + radius - min) / TERRITORY))
    for (let row = first(z, minZ); row <= last(z, minZ, this.territoryRows); row++) {
      for (let column = first(x, minX); column <= last(x, minX, this.territoryColumns); column++) {
        const lair = this.lair(column, row)
        if (lair && distance(lair) <= radius) found.push(lair)
      }
    }
    return found.sort((a, b) => distance(a) - distance(b))
  }

  /**
   * Which species players find around (`x`, `z`): those with a camp within `reach` blocks, and the boss of the nearest
   * lair within `bossReach`.
   */
  wildlifeNear(x: number, z: number, reach = HUNT_REACH, bossReach = BOUNTY_REACH): Wildlife {
    const { elite } = islandFauna(this.terrain.biome)
    const kinds = new Set(this.near(x, z, reach).filter(camp => !camp.lair).map(camp => camp.kind))
    return { common: [...kinds].filter(kind => kind !== elite), elite: kinds.has(elite) ? elite : undefined,
      boss: this.lairsNear(x, z, bossReach)[0]?.kind }
  }

  private land(x: number, z: number) {
    const height = this.terrain.surface(x, z)
    return height > WATERLINE ? height : undefined
  }

  private settled(x: number, z: number, reach = SETTLEMENT_REACH) {
    return [...this.terrain.nearbySurfacePrefabs(x, z, reach)].some(prefab =>
      x >= prefab.minX - reach && x <= prefab.maxX + reach && z >= prefab.minZ - reach && z <= prefab.maxZ + reach)
  }

  private fromDock(x: number, z: number) { return Math.hypot(x - this.dock[0], z - this.dock[2]) }

  /** Level of a camp of species `kind` at (`x`, `z`): the species' lowest near the dock, its highest far from it. */
  private levelAt(kind: MobKind, x: number, z: number) {
    const [low, high] = species(kind).levels
    const share = Math.min(1, Math.max(0, (this.fromDock(x, z) - SAFE_DOCK) / Math.max(1, this.levelReach - SAFE_DOCK)))
    return Math.round(low + (high - low) * share)
  }

  private cell(column: number, row: number): MobCamp | undefined {
    const id = row * this.columns + column
    let camp = this.cells.get(id)
    if (camp === undefined) {
      camp = this.plan(column, row, id) ?? null
      this.cells.set(id, camp)
    }
    return camp ?? undefined
  }

  private plan(column: number, row: number, id: number): MobCamp | undefined {
    const draw = (index: number) => hashAt(column, index, row, this.seed)
    if (draw(0) >= CAMP_SHARE) return
    const { common, elite } = islandFauna(this.terrain.biome)
    const left = this.terrain.minX + column * CELL, back = this.terrain.minZ + row * CELL
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const x = Math.floor(left + MARGIN + draw(10 + attempt * 2) * (CELL - 2 * MARGIN))
      const z = Math.floor(back + MARGIN + draw(11 + attempt * 2) * (CELL - 2 * MARGIN))
      const fromDock = this.fromDock(x, z)
      if (this.terrain.edgeDistance(x, z) < MARGIN || fromDock < SAFE_DOCK) continue
      const height = this.land(x, z)
      if (height === undefined || this.settled(x, z) || this.lairsNear(x, z, LAIR_CLEAR).length) continue
      const calm = fromDock < this.calm
      const kinds = calm ? common.filter(kind => species(kind).behaviour.temper !== 'hostile') : common
      const kind = !calm && draw(1) < ELITE_SHARE ? elite : kinds[Math.floor(draw(2) * kinds.length)]
      if (!kind) return
      const [fewest, most] = species(kind).pack
      const count = Math.min(CAMP_SIZE, fewest + Math.floor(draw(3) * (most - fewest + 1)))
      return { id, kind, count, level: this.levelAt(kind, x, z), anchor: [x + .5, height + 1, z + .5] }
    }
  }

  private lair(column: number, row: number): MobCamp | undefined {
    const index = row * this.territoryColumns + column
    let lair = this.lairs.get(index)
    if (lair === undefined) {
      lair = this.findLair(column, row, this.columns * this.rows + index) ?? null
      this.lairs.set(index, lair)
    }
    return lair ?? undefined
  }

  /** The lair of a territory: level open ground away from the dock and from buildings, on high ground where there is some. */
  private findLair(column: number, row: number, id: number): MobCamp | undefined {
    const { minX, maxX, minZ, maxZ } = this.terrain
    const { boss } = islandFauna(this.terrain.biome)
    const left = minX + column * TERRITORY, back = minZ + row * TERRITORY
    const tooClose = Math.min(LAIR_DOCK, this.levelReach * .6)
    const spots: { x: number; z: number; height: number; score: number }[] = []
    let land = 0
    for (let z = back + LAIR_STEP / 2; z < Math.min(back + TERRITORY, maxZ - LAIR_STEP); z += LAIR_STEP) {
      for (let x = left + LAIR_STEP / 2; x < Math.min(left + TERRITORY, maxX - LAIR_STEP); x += LAIR_STEP) {
        const height = this.land(x, z)
        if (height === undefined) continue
        land++
        const distance = this.fromDock(x, z)
        if (distance < tooClose) continue
        spots.push({ x, z, height, score: Math.min(distance, LAIR_FAR) + .5 * (height - WATERLINE) + 8 * hashAt(x, 97, z, this.seed) })
      }
    }
    if (land < LAIR_LAND) return
    spots.sort((a, b) => b.score - a.score)
    for (const { x, z, height } of spots.slice(0, 48)) {
      const level = [[4, 0], [-4, 0], [0, 4], [0, -4]].every(([dx, dz]) => {
        const near = this.land(x + dx, z + dz)
        return near !== undefined && Math.abs(near - height) <= LAIR_SLOPE
      })
      if (!level || this.terrain.edgeDistance(x, z) < MARGIN * 2 || this.settled(x, z, SETTLEMENT_REACH * 2)) continue
      return { id, kind: boss, count: 1, level: species(boss).levels[0], anchor: [x + .5, height + 1, z + .5], lair: true }
    }
  }
}
