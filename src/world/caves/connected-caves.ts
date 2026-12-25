import { architectureDirections } from '../../blocks/geometry'
import { columnKey, SIZE, type Vec3 } from '../grid'
import { hashAt } from '../noise'
import type { Terrain } from '../terrain'
import type { CaveRoof } from 'slop3.js/voxel/caves'
import type { CaveStyle } from './cave-biomes'
import type { CaveBrush } from './cave-brush'
import { CaveCarver } from './cave-carver'
import { dressCaves } from './cave-dressing'
import { CENTER_RISE, DISTRICT, districtOf, districtsFromCenter, dryAbove, surveyHub, type CaveDepth, type CaveHub } from './cave-hub'
import type { CaveMouth } from './cave-mouth'
import { CaveNetwork, NetworkGrowth, spiralShaft } from './cave-network'
import type { OpenRift } from './open-rift'
import type { Underground } from './underground'

const HALF = DISTRICT / 2
const CACHE = 64
const depths: readonly CaveDepth[] = ['upper', 'deep']

/** Compute a value per key once and forget the least recently used one beyond the limit. */
class Recent<T> {
  private readonly entries = new Map<string, T>()

  constructor(private readonly limit: number) {}

  get(key: string, make: () => T) {
    const value = this.entries.has(key) ? this.entries.get(key)! : make()
    this.entries.delete(key)
    this.entries.set(key, value)
    if (this.entries.size > this.limit) this.entries.delete(this.entries.keys().next().value!)
    return value
  }
}

/** Cave networks of neighbouring districts, tied together by dry galleries at both depths. */
export class ConnectedCaves implements Underground {
  private readonly hubs = new Recent<CaveHub | undefined>(CACHE * 8)
  private readonly districts = new Recent<readonly CaveNetwork[]>(CACHE)
  /** Tunnels from the entrances. They keep above the liquid of the district they lead to. */
  private readonly approaches: CaveNetwork
  private readonly divingHoles: CaveNetwork[] = []

  constructor(private readonly terrain: Terrain, private readonly seed: number) {
    this.approaches = new CaveNetwork(seed + 8205)
  }

  hub(tx: number, tz: number, depth: CaveDepth = 'upper') {
    return this.hubs.get(`${depth}:${columnKey(tx, tz)}`, () => surveyHub(this.terrain, this.seed, tx, tz, depth))
  }

  hubAt(x: number, z: number) { return this.hub(districtOf(x), districtOf(z)) }

  *caverns() {
    for (const [tx, tz] of districtsFromCenter(this.terrain)) {
      const hub = this.hub(tx, tz)
      if (hub) yield hub
    }
  }

  private district(tx: number, tz: number) {
    return this.districts.get(columnKey(tx, tz), () => this.grow(tx, tz))
  }

  private grow(tx: number, tz: number) {
    const roll = (tag: number) => hashAt(tx, tag, tz, this.seed)
    const networks: CaveNetwork[] = []
    const galleries = new CaveNetwork(this.seed ^ Math.floor(roll(8600) * 2 ** 32))
    for (const depth of depths) {
      const hub = this.hub(tx, tz, depth)
      if (!hub) continue
      const seed = this.seed ^ Math.floor(roll(depth === 'deep' ? 8602 : 8601) * 2 ** 32)
      networks.push(new NetworkGrowth(hub, this.terrain, seed).network)
      for (const [dx, dz] of [[1, 0], [0, 1]] as const) {
        const neighbor = this.hub(tx + dx, tz + dz, depth)
        if (!neighbor || hub.drowned !== neighbor.drowned) continue
        if (hub.drowned) networks.push(this.gallery(hub, neighbor, [tx, tz], [dx, dz], new CaveNetwork(seed, hub.liquid)))
        else this.gallery(hub, neighbor, [tx, tz], [dx, dz], galleries)
      }
    }
    const upper = this.hub(tx, tz), deep = this.hub(tx, tz, 'deep')
    if (upper && deep && !upper.liquid) spiralShaft(galleries, upper.center, deep.center, this.seed)
    return [...networks, galleries]
  }

  /** Cross the partition between two districts at a height that suits the liquids on both sides. */
  private gallery(a: CaveHub, b: CaveHub, [tx, tz]: readonly [number, number], [dx, dz]: readonly [number, number], into: CaveNetwork) {
    const middle = (axis: 0 | 2) => Math.round((a.center[axis] + b.center[axis]) / 2)
    const x = dx ? tx * DISTRICT + HALF : middle(0), z = dz ? tz * DISTRICT + HALF : middle(2)
    const level = (a.center[1] + b.center[1]) / 2
    const y = a.drowned ? level : Math.max(level, dryAbove(a), dryAbove(b))
    const bend = (hashAt(x, 8620, z, this.seed) - .5) * 22
    into.connect(a.center, [x, y, z], bend, 2.6)
    into.connect([x, y, z], b.center, -bend, 2.6)
    return into
  }

  /** Lead from a passage or crack down to the main cavern of the same district. */
  descend(from: Vec3, bend = 0, width = 2.7) {
    const hub = this.hubAt(from[0], from[2])
    if (!hub || hub.drowned || hub.center[1] > from[1] + CENTER_RISE) return false
    this.approaches.connect(from, hub.center, bend, width)
    return true
  }

  connectMouth(mouth: CaveMouth, style: CaveStyle) {
    const [x, y, z] = mouth.interior
    const [dx, dz] = architectureDirections[mouth.direction]
    const roll = (tag: number) => hashAt(x, tag, z, this.seed)
    const side = roll(8270) < .5 ? -5 : 5
    const chamber: Vec3 = [x + dx * 16 - dz * side, y - 9, z + dz * 16 + dx * side]
    chamber[1] = Math.min(chamber[1], this.terrain.surface(chamber[0], chamber[2]) - 18)
    this.approaches.chamber(chamber, style, 'shelf', roll(8272) < .4, true)
    this.approaches.connect(mouth.interior, chamber, side / 3, 3)
    this.descend(chamber, side * 2)
  }

  /** Leave a crack through its wall, a few blocks before turning towards the cavern. */
  connectRift({ foot: [x, floor, z] }: OpenRift) {
    const hub = this.hubAt(x, z)
    if (!hub) return
    const dx = hub.center[0] - x, dz = hub.center[2] - z, distance = Math.hypot(dx, dz) || 1
    const side: Vec3 = [x + dx / distance * 10, floor + 3, z + dz / distance * 10]
    if (!hub.drowned) {
      this.approaches.connect([x, floor + 3, z], side, 0, 2.7)
      this.descend(side, 7)
      return
    }
    const wet = new CaveNetwork(this.seed + x * 31 + z, hub.liquid)
    wet.connect([x, floor + 3, z], side, 0, 3)
    wet.connect(side, hub.center, 7, 3)
    this.divingHoles.push(wet)
  }

  stamp(brush: CaveBrush, cx: number, cz: number, roof: CaveRoof) {
    const tx = districtOf(cx * SIZE), tz = districtOf(cz * SIZE)
    const networks = [this.approaches, ...this.divingHoles, ...this.district(tx, tz), ...this.district(tx - 1, tz), ...this.district(tx, tz - 1)]
      .flatMap(network => {
        const column = network.at(cx, cz)
        return column ? [{ ...column, network }] : []
      })
    if (!networks.length) return
    for (const { volumes, network: { bounds, liquid } } of networks) {
      const carver = new CaveCarver(brush, bounds, liquid)
      for (const volume of volumes) volume.stamp(carver, roof)
    }
    for (const { landmarks } of networks) for (const landmark of landmarks) landmark.stamp(brush)
    dressCaves(brush, networks.flatMap(({ volumes }) => volumes), this.terrain.biome, this.seed, roof)
  }
}
