import { CaveVolume } from 'slop3.js/voxel/caves'
import { Block } from '../block-ids'
import type { IslandBiome } from '../biomes'
import type { Vec3 } from '../grid'
import type { TerrainHeight } from '../prefabs/island/prefab-builder'
import { caveStyle } from './cave-biomes'
import type { CaveBounds, CaveLiquid } from './cave-carver'
import { doorway, passageHeights, type CaveHub } from './cave-hub'
import { CaveLandmark } from './cave-landmark'
import { CaveSystem } from './cave-system'
import { caveDraw, caveWalk, type Draw, type WalkStep } from './cave-walk'
import { hallFeatures, type Lake } from './zones/hall-features'
import type { CaveZone } from './zones/cave-zone'
import { RockSegment } from './zones/rock-segment'

const ROOF = 12
/** Passages bend back before they would run into the partition of their district. */
const REACH = 56
/** Distance from the main cavern where chambers keep a floor of their own to stand furnishings on. */
const FURNISHED = 34
/** Halls inside a mountain are wider and higher than the caverns below the island. */
const GRAND = 1.55
const SHAFT_RADIUS = 13
const SHAFT_SLOPE = .55
/** Radius of the ramp below a shaft and the distance between both centres. */
const RAMP = 1.9
const RAMP_DEPTH = 4.9

const everywhere: CaveBounds = { minX: -Infinity, maxX: Infinity, minZ: -Infinity, maxZ: Infinity, minY: -Infinity, maxY: Infinity }

export interface CaveSurroundings { readonly biome: IslandBiome; surface: TerrainHeight }

/** Cavities sharing one liquid level, one set of bounds and one zone. */
export class CaveNetwork extends CaveSystem {
  constructor(seed: number, readonly liquid?: CaveLiquid, readonly bounds: CaveBounds = everywhere, readonly zone?: CaveZone) {
    super(seed)
  }

  hollow(volume: CaveVolume) { this.index(volume, column => column.volumes.push(volume)) }

  furnish(landmark: CaveLandmark) { this.index(landmark.chamber, column => column.landmarks.push(landmark)) }

  adorn(feature: ReturnType<typeof hallFeatures>[number]) { this.index(feature, column => column.landmarks.push(feature)) }
}

/** Grow the main cavern, its winding passages with their branches, and the clefts between them. */
export class NetworkGrowth {
  readonly network: CaveNetwork
  private readonly draw: Draw

  constructor(private readonly hub: CaveHub, private readonly ground: CaveSurroundings, private readonly seed: number) {
    this.network = new CaveNetwork(seed, hub.liquid, hub.bounds, hub.zone)
    this.draw = caveDraw(seed, 1)
    this.cavern()
    this.passages()
    this.clefts()
  }

  private get molten() { return this.hub.liquid?.block === Block.Lava }

  /** Overlap lobes with stepped floors around a basin that holds the lake, then set the features of its zone. */
  private cavern() {
    const { center, floor, depth } = this.hub
    const [x, y, z] = center
    const { draw } = this
    const scale = depth === 'mountain' ? GRAND : 1
    const height = (8 + draw() * 5) * scale, width = (11 + draw() * 5) * scale, length = (11 + draw() * 5) * scale
    this.open([x, y, z], [width, height, length], floor)
    const first = draw() * Math.PI * 2, lobes = 2 + Math.floor(draw() * 2)
    for (let i = 0; i < lobes; i++) {
      const angle = first + i / lobes * Math.PI * 2, distance = (9 + draw() * 6) * scale
      this.open([x + Math.cos(angle) * distance, y + 1, z + Math.sin(angle) * distance],
        [(7 + draw() * 5) * scale, height * (.55 + draw() * .3), (7 + draw() * 5) * scale], floor + (i + 1) % 3)
    }
    const lake = this.basin(first + Math.PI / lobes)
    const hall = { center, floor, radius: Math.min(width, length), height }
    for (const feature of hallFeatures(this.hub, hall, lake, caveDraw(this.seed, 2))) this.network.adorn(feature)
  }

  private basin(angle: number): Lake | undefined {
    const { center: [x, , z], floor, liquid, drowned } = this.hub
    if (!liquid || drowned) return
    const { draw } = this
    const middle: Vec3 = [x + Math.cos(angle) * 11, floor + 1, z + Math.sin(angle) * 11]
    const width = 9 + draw() * 4, depth = 5 + draw() * 3, length = 9 + draw() * 4
    this.open(middle, [width, depth, length])
    return liquid.level === floor - 1 ? { middle, radius: Math.min(width, length) } : undefined
  }

  private passages() {
    const { center, depth } = this.hub
    const start = this.molten ? center : doorway(this.hub)
    const { draw } = this
    const count = 5 + Math.floor(draw() * 4)
    const first = draw() * Math.PI * 2
    const mountain = Math.max(0, this.ground.surface(center[0], center[2]) - center[1] - 60)
    const climbing = depth === 'mountain' ? 0 : Math.min(2, Math.ceil(mountain / 40))
    for (let i = 0; i < count; i++) {
      const pitch = i < climbing ? .5 : (draw() - .6) * .8
      this.passage(start, first + (i + draw() * .5) / count * Math.PI * 2, pitch, 66 + draw() * 56, 2.1 + draw() * .7, 2)
    }
  }

  private passage(from: Vec3, heading: number, pitch: number, length: number, radius: number, branches: number) {
    const { draw } = this
    const steps = this.wander(from, heading, pitch, length, .5)
    for (const { at, progress } of steps) {
      const width = Math.max(1.8, radius * (.82 + .7 * Math.sin(progress * Math.PI)))
      this.open(at, [width, width + .5, width])
    }
    for (let i = 5; i < steps.length - 3 && branches; i++) {
      if (draw() > .052) continue
      const side = draw() < .5 ? -1 : 1
      this.passage(steps[i].at, steps[i].heading + side * (.85 + draw() * .7), (draw() - .5) * .7, 26 + draw() * 30, radius * .85, branches - 1)
    }
    if (draw() < .42) this.chamber(steps.at(-1)!)
  }

  private wander(from: Vec3, heading: number, pitch: number, length: number, turn: number) {
    const { center: [x, , z], depth, liquid } = this.hub
    const [lowest, highest] = passageHeights[depth]
    return caveWalk({
      from, heading, pitch, length, turn, home: [x, z], reach: REACH,
      minY: this.molten ? liquid!.level + 5 : lowest + 4,
      ceiling: (px, pz) => Math.min(highest - 4, this.ground.surface(px, pz) - ROOF),
    }, this.draw)
  }

  private chamber({ at }: WalkStep) {
    const { draw } = this
    const [x, y, z] = at.map(Math.round)
    const floor = y - 3
    const room = new CaveVolume([x, y, z], [6 + draw() * 4, 5 + draw() * 3, 6 + draw() * 4], this.seed, floor)
    this.network.hollow(room)
    const { center: [hx, , hz], drowned } = this.hub
    if (drowned || Math.hypot(x - hx, z - hz) < FURNISHED) return
    const style = this.hub.depth === 'deep' ? 'geode' : caveStyle(this.ground.biome, draw())
    this.network.furnish(new CaveLandmark(room, style, this.seed, draw() < .5))
  }

  /** Tall, narrow clefts split the rock between passages. Water or lava collects along their foot. */
  private clefts() {
    const { center, floor, liquid } = this.hub
    const { draw } = this
    const count = Math.floor(draw() * 2.4)
    for (let i = 0; i < count; i++) {
      const heading = draw() * Math.PI * 2
      const steps = this.wander([center[0], floor + 8, center[2]], heading, .05, 52 + draw() * 34, .16)
      const width = 1.7 + draw() * 1.5, height = 11 + draw() * 9
      const bottom = this.molten ? liquid!.level - 2 : floor - 12
      for (const { at: [x, , z], progress } of steps.slice(3)) {
        const taper = .55 + .45 * Math.sin(progress * Math.PI)
        this.open([x, floor + 8, z], [width * taper + .4, height * taper, width * taper + .4], bottom)
      }
    }
  }

  private open(center: Vec3, radii: Vec3, floor?: number) {
    this.network.hollow(new CaveVolume(center, radii, this.seed, floor))
  }
}

/**
 * Wind a walkable shaft from the middle of one cavern down to the edge of another. A ramp of rock carries the path
 * where it crosses open space, so the way back up starts on the lower floor.
 */
export function spiralShaft(network: CaveNetwork, upper: CaveHub, lower: CaveHub, seed: number) {
  const from = upper.center, to = doorway(lower)
  const drop = from[1] - to[1]
  const count = Math.ceil(drop / SHAFT_SLOPE / 2.2)
  const first = hashAngle(from, seed)
  let last: Vec3 | undefined
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const radius = SHAFT_RADIUS * Math.min(1, t * 12)
    const angle = first + drop * t / SHAFT_SLOPE / SHAFT_RADIUS
    const at: Vec3 = [from[0] + (to[0] - from[0]) * t + Math.cos(angle) * radius, from[1] - drop * t,
      from[2] + (to[2] - from[2]) * t + Math.sin(angle) * radius]
    network.hollow(new CaveVolume(at, [2.4, 2.9, 2.4], seed))
    const step: Vec3 = [at[0], at[1] - RAMP_DEPTH, at[2]]
    if (last) network.adorn(new RockSegment({ from: last, to: step, radii: [RAMP, RAMP], block: Block.Stone }))
    last = step
  }
  network.connect([last![0], to[1], last![2]], to, 0, 2.4)
}

const hashAngle = ([x, , z]: Vec3, seed: number) => caveDraw(seed, x + z)() * Math.PI * 2
