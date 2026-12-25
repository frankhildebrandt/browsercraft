import { CaveVolume } from 'slop3.js/voxel/caves'
import { Block } from '../block-ids'
import type { IslandBiome } from '../biomes'
import type { Vec3 } from '../grid'
import type { TerrainHeight } from '../prefabs/island/prefab-builder'
import { caveStyle } from './cave-biomes'
import type { CaveBounds, CaveLiquid } from './cave-carver'
import { lowestPassage, highestPassage, type CaveHub } from './cave-hub'
import { CaveLandmark } from './cave-landmark'
import { CaveSystem } from './cave-system'
import { caveDraw, caveWalk, type Draw, type WalkStep } from './cave-walk'

const ROOF = 12
/** Passages bend back before they would run into the partition of their district. */
const REACH = 56
/** Distance from the main cavern where chambers keep a floor of their own to stand furnishings on. */
const FURNISHED = 34
const SHAFT_RADIUS = 13
const SHAFT_SLOPE = .55

const everywhere: CaveBounds = { minX: -Infinity, maxX: Infinity, minZ: -Infinity, maxZ: Infinity, minY: -Infinity, maxY: Infinity }

export interface CaveSurroundings { readonly biome: IslandBiome; surface: TerrainHeight }

/** Cavities sharing one liquid level and one set of bounds. */
export class CaveNetwork extends CaveSystem {
  constructor(seed: number, readonly liquid?: CaveLiquid, readonly bounds: CaveBounds = everywhere) { super(seed) }

  hollow(volume: CaveVolume) { this.index(volume, column => column.volumes.push(volume)) }

  furnish(landmark: CaveLandmark) { this.index(landmark.chamber, column => column.landmarks.push(landmark)) }
}

/** Grow the main cavern, its winding passages with their branches, and the clefts between them. */
export class NetworkGrowth {
  readonly network: CaveNetwork
  private readonly draw: Draw

  constructor(private readonly hub: CaveHub, private readonly ground: CaveSurroundings, private readonly seed: number) {
    this.network = new CaveNetwork(seed, hub.liquid, hub.bounds)
    this.draw = caveDraw(seed, 1)
    this.cavern()
    this.passages()
    this.clefts()
  }

  private get molten() { return this.hub.liquid?.block === Block.Lava }

  /** Overlap lobes with stepped floors around a basin that holds the lake. */
  private cavern() {
    const { center: [x, y, z], floor, liquid, drowned } = this.hub
    const { draw } = this
    const height = 8 + draw() * 5
    this.open([x, y, z], [11 + draw() * 5, height, 11 + draw() * 5], floor)
    const first = draw() * Math.PI * 2, lobes = 2 + Math.floor(draw() * 2)
    for (let i = 0; i < lobes; i++) {
      const angle = first + i / lobes * Math.PI * 2, distance = 9 + draw() * 6
      this.open([x + Math.cos(angle) * distance, y + 1, z + Math.sin(angle) * distance],
        [7 + draw() * 5, height * (.55 + draw() * .3), 7 + draw() * 5], floor + (i + 1) % 3)
    }
    if (!liquid || drowned) return
    const angle = first + Math.PI / lobes
    this.open([x + Math.cos(angle) * 11, floor + 1, z + Math.sin(angle) * 11], [9 + draw() * 4, 5 + draw() * 3, 9 + draw() * 4])
  }

  private passages() {
    const { center } = this.hub
    const { draw } = this
    const count = 5 + Math.floor(draw() * 4)
    const first = draw() * Math.PI * 2
    const mountain = Math.max(0, this.ground.surface(center[0], center[2]) - center[1] - 60)
    const climbing = Math.min(2, Math.ceil(mountain / 40))
    for (let i = 0; i < count; i++) {
      const pitch = i < climbing ? .5 : (draw() - .6) * .8
      this.passage(center, first + (i + draw() * .5) / count * Math.PI * 2, pitch, 66 + draw() * 56, 2.1 + draw() * .7, 2)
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
    const top = highestPassage(depth)
    return caveWalk({
      from, heading, pitch, length, turn, home: [x, z], reach: REACH,
      minY: this.molten ? liquid!.level + 5 : lowestPassage(depth) + 4,
      ceiling: (px, pz) => Math.min(top - 4, this.ground.surface(px, pz) - ROOF),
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

/** Wind a walkable shaft from the upper cavern of a district down to its deep one. */
export function spiralShaft(network: CaveNetwork, from: Vec3, to: Vec3, seed: number) {
  const drop = from[1] - to[1]
  const count = Math.ceil(drop / SHAFT_SLOPE / 2.2)
  const first = hashAngle(from, seed)
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const radius = SHAFT_RADIUS * Math.min(1, t * 12, (1 - t) * 12)
    const angle = first + drop * t / SHAFT_SLOPE / SHAFT_RADIUS
    network.hollow(new CaveVolume([from[0] + (to[0] - from[0]) * t + Math.cos(angle) * radius, from[1] - drop * t,
      from[2] + (to[2] - from[2]) * t + Math.sin(angle) * radius], [2.4, 2.9, 2.4], seed))
  }
}

const hashAngle = ([x, , z]: Vec3, seed: number) => caveDraw(seed, x + z)() * Math.PI * 2
