import { isChest, blocks } from '../blocks/catalog'
import { Block } from '../world/block-ids'
import { isCreativeItem } from '../items/catalog'
import { GENERATOR_VERSION, MIN_Y, SIZE, SURFACE_HEIGHT, UNKNOWN } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { VoxelDeltas } from '../world/voxel-delta'
import { REACH } from '../world/raycast'
import { World } from '../world/world'
import { discoverIslandDimensions } from '../world/island-size'
import type { IslandWidth } from '../world/island-size'
import type { IslandOutline } from '../world/island-outlines'
import type { WorldBiome } from '../world/biomes'
import type { PatternId, WeatherFrame, WindTravel } from '../world/weather'
import { HAZE_REACH, harbourHaze, underHarbourHaze } from '../world/liner-weather'
import type { SkyPreset } from '../world/night-sky'
import type { EffectId } from '../world/island-effects'
import { IslandSimulation } from './island-simulation'
import { stationFor } from './crafting'
import { Fires } from './fire'
import type { FireRecord } from './fire'
import type { ChestRecord, ChestView } from './chest-storage'
import { fillChestSlot, moveChestStack } from './chest-storage'
import { HOTBAR_SIZE, Inventory } from './inventory'
import { isHandTorch } from './hand-torch'
import type { Slots } from './inventory'
import { PlayerCharacter } from './player-character'
import type { OffshoreState } from './offshore'
import { recoveryShare } from './food/satiation'
import { PlayerController, bodyClear, bodyInLava } from './player'
import { LeafPickups } from './leaf-pickups'
import type { Pose } from './player'
import { AchievementProgress, type AchievementData } from './achievements/journal'
import type { AchievementTracker } from './achievements/tracker'

export type Mode = 'free' | 'collect'
export const modeName = (mode: Mode) => mode === 'free' ? 'Freies Bauen' : 'Erkunden und Sammeln'
export const DEFAULT_BAR = [Block.Meadow, Block.Boards, Block.Stone, Block.Sand, Block.Log, Block.Leaves, Block.Slabs, Block.Glow]
export type Tutorial = 0 | 1 | 2 | 3 | 4 | 5

export interface SessionData {
  id: string
  name: string
  seed: string
  mode: Mode
  pose: Pose
  inventory: Slots
  bar: number[]
  selected: number
  time: number
  weatherTime?: number
  weatherOverride?: PatternId | null
  skyOverride?: SkyPreset | null
  effectOverride?: EffectId | null
  windTravel?: WindTravel
  tutorial: Tutorial
  deltas: VoxelDeltas
  offshore?: OffshoreState
  satiation?: number
  fires?: FireRecord[]
  chests?: ChestRecord[]
  achievements?: AchievementData
  generator?: number
  width?: IslandWidth
  depth?: IslandWidth
  shape?: IslandOutline
  biome?: WorldBiome
}

/** The island start point: on the dock, looking inland or, on alpine islands, up toward the landmark peak. */
export function startPose(world: World, rocket = Boolean(world.terrain.moon)): Pose {
  if (rocket) {
    const station = world.dock.station
    if (!station) throw new Error('Am Ziel ist keine Raketenstation vorhanden.')
    return station.arrival()
  }
  const position = world.dock.position
  return { position: [...position], ...world.terrain.lookFrom(position) ?? { yaw: 0, pitch: -.12 } }
}

export class Session {
  islandAchievements: AchievementProgress
  achievementTracker?: AchievementTracker
  readonly island: IslandSimulation
  get world() { return this.island.world }
  get fire() { return this.island.fire }
  get weather() { return this.island.weather }
  /** The island weather as it is where the player stands: a berthed liner lays her coal smoke over the quay. */
  localWeather(weatherTime = this.weatherTime, time = this.time): WeatherFrame {
    const { position } = this.player.pose
    const berths = this.world.nearbyPrefabs(position[0], position[2], HAZE_REACH)
    return underHarbourHaze(this.weather.sample(weatherTime, time), harbourHaze(berths, position))
  }
  get time() { return this.island.moment.time }
  set time(value: number) { this.island.moment.time = value }
  get weatherTime() { return this.island.moment.weatherTime }
  set weatherTime(value: number) { this.island.moment.weatherTime = value }
  get windTravel() { return this.island.moment.windTravel }
  set windTravel(value: WindTravel) { this.island.moment.windTravel = value }
  readonly player: PlayerController
  readonly character: PlayerCharacter
  get inventory() { return this.character.inventory }
  get offshore() { return this.character.offshore }
  readonly bar: number[]
  tutorial: Tutorial
  station: Vec3 | null = null
  furnaceHeat = 0
  chest: Vec3 | null = null
  remoteChest: ChestView | null = null
  private distance = 0
  private creativeOverride = false
  private heldTorch?: number
  private regularSlot: number
  private creativeSlot = 0
  readonly leafPickups = new LeafPickups(this)

  constructor(
    readonly id: string, readonly name: string, readonly seed: string, readonly mode: Mode, saved?: SessionData,
    realm?: IslandSimulation | { world: World; fire: Fires },
  ) {
    const dimensions = saved ?? (realm ? undefined : discoverIslandDimensions(seed, GENERATOR_VERSION))
    const world = realm?.world ?? new World(id, seed, saved?.deltas, saved?.generator,
      true, saved?.chests, dimensions?.width, saved?.shape, saved?.biome, dimensions?.depth)
    this.island = realm instanceof IslandSimulation ? realm :
      new IslandSimulation(world, realm?.fire ?? new Fires(world, saved?.fires), saved)
    this.player = new PlayerController(saved ? structuredClone(saved.pose) : startPose(this.world), this.world.read, this.world.submerged,
      this.world.terrain.gravity, this.world.terrain.airless)
    this.character = new PlayerCharacter(saved?.inventory, saved?.offshore, saved?.satiation)
    this.islandAchievements = new AchievementProgress(saved?.achievements)
    this.bar = saved?.bar.slice() ?? DEFAULT_BAR.slice()
    this.regularSlot = saved?.selected ?? 0
    this.tutorial = saved?.tutorial ?? 0
  }

  get inLava() { return bodyInLava(this.player.pose.position, this.world.read) }

  get temporaryCreative() { return this.creativeOverride }
  get creative() { return this.mode === 'free' || this.temporaryCreative }
  get selected() { return this.temporaryCreative ? this.creativeSlot : this.regularSlot }
  get savedSelection() { return this.regularSlot }

  setTemporaryCreative(enabled: boolean): boolean {
    if (this.mode !== 'collect' || this.temporaryCreative === enabled) return false
    this.creativeOverride = enabled
    if (!enabled) this.player.flying = false
    this.station = null
    this.closeChest()
    return true
  }

  /** Factor on the recovery of health on the island; a fight stops it. */
  recovery = 1

  /**
   * Advance hunger, hazards, regeneration and starvation of a survival character; `exerting` doubles the hunger.
   * Returns whether health, sea exposure or the shown satiation changed.
   */
  stepHazards(dt: number, exerting = false): boolean {
    if (this.creative) return false
    const [x, y, z] = this.player.pose.position
    const outside = !this.world.contains(x, z)
    const { satiation, offshore } = this.character
    const hungerChanged = satiation.advance(dt, exerting)
    const healthChanged = offshore.advance(dt, outside, outside && this.world.submerged(x, y + .05, z), !outside && this.inLava,
      recoveryShare(satiation.value) * this.recovery)
    const starved = offshore.starve(satiation.starvation(dt))
    return hungerChanged || healthChanged || starved
  }

  /** Whether the character has the strength to sprint; free building and creative never tire. */
  get canSprint() { return this.creative || this.character.satiation.canSprint }

  get selectedId() {
    return (this.creative ? this.bar[this.selected] : this.inventory.slots[this.selected]?.id) ?? Block.Air
  }

  canHoldTorch(id: number | undefined): id is number {
    return isHandTorch(id) && (this.creative || this.inventory.slots.some(stack => stack?.id === id && stack.count > 0))
  }

  get offhandTorch() {
    if (!this.canHoldTorch(this.heldTorch)) this.heldTorch = undefined
    return this.heldTorch
  }

  toggleTorch() {
    if (this.offhandTorch) this.heldTorch = undefined
    else if (this.canHoldTorch(this.selectedId)) this.heldTorch = this.selectedId
    else this.heldTorch = this.creative ? Block.Torch : this.inventory.slots.find(stack => isHandTorch(stack?.id))?.id
  }

  get activeStation() {
    const cell = this.station
    if (!cell) return
    const station = stationFor(this.world.read(...cell))
    if (!station) return
    return this.canReach(cell) ? station : undefined
  }

  get activeChest() {
    const cell = this.chest
    return cell && isChest(this.world.read(...cell)) && this.canReach(cell) && !this.fire.has(cell) ? cell : null
  }

  get chestView(): ChestView | null {
    if (this.remoteChest) return this.remoteChest
    const cell = this.activeChest
    return cell ? { cell, slots: this.world.chests.read(cell).slots } : null
  }

  moveChest(from: number, to: number) {
    const cell = this.activeChest
    if (!cell) return false
    const chest = this.world.chests.read(cell)
    const pack = new Inventory(this.inventory.slots)
    if (!moveChestStack(chest, pack, from, to, this.creative) || !this.world.chests.write(cell, chest)) return false
    this.inventory.slots = pack.slots
    return true
  }

  fillChest(slot: number, id: number | null) {
    const cell = this.activeChest
    if (!cell || !this.creative) return false
    const chest = this.world.chests.read(cell)
    return fillChestSlot(chest, slot, id) && this.world.chests.write(cell, chest)
  }

  closeChest() {
    this.chest = null
    this.remoteChest = null
  }

  private canReach(cell: Vec3) {
    const distance = Math.hypot(...this.player.eye.map((value, axis) => value - Math.max(cell[axis], Math.min(cell[axis] + 1, value))))
    return distance <= REACH + 1e-5
  }

  select(index: number) {
    const slot = (index + HOTBAR_SIZE) % HOTBAR_SIZE
    if (this.temporaryCreative) this.creativeSlot = slot
    else this.regularSlot = slot
  }

  moved(distance: number): boolean {
    if (this.temporaryCreative || this.tutorial !== 0) return false
    this.distance += distance
    return this.distance >= 1.6 && this.advance(0)
  }

  advance(step: Tutorial): boolean {
    if (this.temporaryCreative || this.tutorial !== step) return false
    this.tutorial = Math.min(5, step + 1) as Tutorial
    return true
  }

  assign(index: number, id: number): boolean {
    if (!this.creative || !isCreativeItem(id) || index < 0 || index >= HOTBAR_SIZE) return false
    this.bar[index] = id
    this.select(index)
    return true
  }

  /** Find a supported, dry and unobstructed return position in loaded columns. */
  findReturn(): Pose | null {
    for (let radius = 0; radius < SIZE; radius++) {
      for (let z = -radius; z <= radius; z++) {
        for (let x = -radius; x <= radius; x++) {
          if (Math.max(Math.abs(x), Math.abs(z)) !== radius) continue
          const position = this.returnColumn(x, z)
          if (position) return { ...startPose(this.world), position }
        }
      }
    }
    return null
  }

  private returnColumn(x: number, z: number): Vec3 | null {
    if (this.world.baseAt(x, 0, z) === UNKNOWN) return null
    const originY = this.world.terrain.surface(x, z) + 1
    for (let offset = 0; offset < SURFACE_HEIGHT; offset++) {
      for (const y of offset ? [originY + offset, originY - offset] : [originY]) {
        if (y <= MIN_Y || !this.world.inBounds(x, y + 1, z)) continue
        if (this.world.read(x, y, z) !== Block.Air || this.world.read(x, y + 1, z) !== Block.Air) continue
        if (!blocks[this.world.read(x, y - 1, z)]?.solid) continue
        const position: Vec3 = [x + .5, y, z + .5]
        if (bodyClear(position, this.world.read)) return position
      }
    }
    return null
  }

  snapshot(): SessionData {
    return {
      id: this.id, name: this.name, seed: this.seed, mode: this.mode, pose: structuredClone(this.player.pose),
      ...this.character.snapshot(), bar: this.bar.slice(), selected: this.savedSelection,
      ...this.island.environment, tutorial: this.tutorial, deltas: this.world.snapshot(),
      fires: this.fire.snapshot(),
      chests: this.world.chests.snapshot(),
      achievements: this.islandAchievements.snapshot(),
      generator: this.world.terrain.version,
      width: this.world.width, depth: this.world.depth,
      shape: this.world.terrain.shape,
      biome: this.world.terrain.biomeOverride,
    }
  }
}

