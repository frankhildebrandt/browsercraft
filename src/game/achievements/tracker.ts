import { UNKNOWN, type Vec3 } from '../../world/grid'
import type { World } from '../../world/world'
import type { MetroStop } from '../../world/metro/network'
import { bodyClear, EYE } from '../player'
import type { PlayerController } from '../player'
import type { FlightAir } from '../glider'
import { ladderContact } from '../ladder'
import { findClimb } from 'slop3.js/physics/ledge'
import { blockKind } from './block-kinds'
import { BlockSight } from './block-sight'
import type { Counter } from './catalog'
import { canDiscover, canSeeCave } from './discovery'
import { GlideProgress } from './glide-progress'
import { AchievementProgress, type AchievementView, type MetroAchievements, type Unlock } from './journal'
import { surveyedSummit } from './summits'

type Movement = { walk: number; climb: number; swim: number }
const stationKey = (stop: MetroStop) => stop.interchange !== undefined ? `interchange:${stop.interchange}`
  : stop.hub && stop.transfer ? 'dock' : `stop:${stop.id}`

/** Shares discovery, milestones and unlock rules between local play and server rooms. */
export class AchievementTracker {
  private sentGlobal = 0
  private sentIsland = 0
  private elapsed = 0
  private survey = 0
  private before?: Vec3
  private readonly biome
  private readonly glide = new GlideProgress()
  private metroStatus?: MetroAchievements
  private readonly sight: BlockSight

  constructor(private readonly world: World, readonly global: AchievementProgress, readonly island: AchievementProgress,
    private readonly update: (view: AchievementView, unlocked: Unlock[]) => void) {
    this.biome = world.terrain.worldBiome
    this.sight = new BlockSight(world.read, id => this.saw(id))
  }

  private get summitHeight() { return Math.max(this.island.value('summit'), surveyedSummit(this.world.terrain)) }

  private get metro() {
    if (!this.metroStatus) {
      const stops = this.world.terrain.metro?.network.stops ?? []
      this.metroStatus = { stations: new Set(stops.map(stationKey)).size, surface: stops.some(stop => stop.surface) }
    }
    return this.metroStatus
  }

  get view(): AchievementView {
    return { global: this.global.snapshot(), island: this.island.snapshot(), biome: this.biome, summitHeight: this.summitHeight, metro: this.metro }
  }

  add(metric: Counter, amount = 1) {
    if (!Number.isFinite(amount) || amount <= 0) return
    this.global.add(metric, amount)
    this.island.add(metric, amount)
  }

  /** Raise a record such as the longest chain reaction to `amount` in both journals if it beats the old one. */
  best(metric: Counter, amount: number) {
    this.global.max(metric, amount)
    this.island.max(metric, amount)
  }

  /** Count the kind of a voxel as seen in the player's global journal. */
  saw(id: number) {
    const kind = blockKind(id)
    if (kind !== undefined) this.global.recordBlock('blocksSeen', kind)
  }

  /** Count a mined voxel as seen and, for survival mining, as a mined kind. */
  mined(id: number, survival: boolean) {
    this.saw(id)
    const kind = blockKind(id)
    if (survival && kind !== undefined) this.global.recordBlock('blocksMined', kind)
  }

  rebase() {
    this.before = undefined
    this.glide.reset()
  }

  metroStop(stop: MetroStop, revision: number, trip = false) {
    const key = stationKey(stop)
    this.global.discover(`metro:${this.world.id}:${revision}:${key}`, 'metroStops')
    this.island.discover(`metro:${key}`, 'metroStops')
    if (trip) this.add('metroTrips')
    if (stop.surface) this.add('metroSurface')
    this.publish()
  }

  metroTravel(distance: number, dt: number) {
    this.add('metroDistance', distance)
    this.advancePublication(dt)
  }

  step(player: PlayerController, dt: number, flight: boolean, observed = false, airAt?: (at: Vec3) => FlightAir) {
    const at: Vec3 = [...player.pose.position]
    const supported = observed ? !bodyClear([at[0], at[1] - .12, at[2]], this.world.read) : player.grounded
    const swimming = observed ? this.world.submerged(at[0], at[1] + .1, at[2]) : player.swimming
    if (airAt && !supported && !swimming && bodyClear(at, this.world.read)) {
      const progress = this.glide.step(at, dt, airAt)
      if (progress) {
        this.add('glide', progress.glide)
        this.island.max('longGlide', progress.longGlide)
        this.add('thermals', progress.thermals)
        this.add('cloudGlide', progress.cloudGlide)
        this.add('ridgeGlide', progress.ridgeGlide)
      }
    } else this.glide.reset()
    const floor: Vec3 = [Math.floor(at[0]), Math.floor(at[1]), Math.floor(at[2])]
    if (!this.world.inBounds(...floor) || this.world.read(...floor) === UNKNOWN) {
      this.before = undefined
      if (airAt) this.advancePublication(dt)
      return
    }
    this.sight.step(player.pose, dt)
    const moved = flight ? undefined : observed ? this.observedMovement(at, player.pose.yaw, dt, supported, swimming) : player.travel
    this.before = at
    if (moved) for (const [metric, amount] of Object.entries(moved)) this.add(metric as keyof Movement, amount)
    this.survey -= dt
    if (this.survey <= 0 && (!observed || bodyClear(at, this.world.read))) {
      this.survey = .7
      this.visit(at, !flight && (supported || swimming || (moved?.climb ?? 0) > 0), !flight && supported && !swimming)
    }
    this.advancePublication(dt)
  }

  private observedMovement(at: Vec3, yaw: number, dt: number, supported: boolean, swimming: boolean): Movement | undefined {
    if (!this.before) return
    const [x, y, z] = at, [px, py, pz] = this.before
    const dx = x - px, dz = z - pz, rise = y - py
    const horizontal = Math.hypot(dx, dz)
    if (horizontal > Math.max(1.2, dt * 13) || Math.abs(rise) > 2.1 || !bodyClear(at, this.world.read)) return
    const distance = Math.min(horizontal, dt * (swimming ? 4.6 : 8.5))
    const climbing = !swimming && rise > 0 && (ladderContact(at, this.world.read) !== undefined ||
      (!supported && Boolean(findClimb(this.before, py, -Math.sin(yaw), -Math.cos(yaw), pos => bodyClear(pos, this.world.read)))))
    return { walk: supported && !swimming && !climbing ? distance : 0, swim: swimming ? distance : 0,
      climb: climbing ? Math.min(rise, dt * 4.5) : 0 }
  }

  private visit([x, y, z]: Vec3, onTerrain: boolean, onFoot: boolean) {
    this.global.discover(`biome:${this.biome}`, 'biomes')
    if (onTerrain) this.island.max('depth', Math.floor(-y))
    if (onFoot && y >= 99.95 && y + .05 > this.island.value('summit')) {
      const ground = this.world.terrain.surface(Math.floor(x), Math.floor(z)) + 1
      if (y >= ground - .05 && y <= ground + 1.05) {
        this.island.max('summit', Math.min(Math.floor(y + .05), ground))
      }
    }
    const eye: Vec3 = [x, y + EYE, z]
    for (const site of this.world.nearbyPrefabs(x, z, 10)) {
      const key = `site:${this.biome}:${site.design.id}`
      if (!canDiscover(this.world, eye, site)) continue
      this.global.discover(key, 'landmarks')
      this.island.discover(`${key}:${site.x},${site.y},${site.z}`, 'landmarks')
    }
    for (const entrance of this.world.caveEntrances) {
      if (!canSeeCave(this.world, eye, entrance.opening)) continue
      this.global.discover(`cave:${this.world.seed}:${entrance.opening.join(',')}`, 'caves')
      this.island.discover(`cave:${entrance.opening.join(',')}`, 'caves')
    }
  }

  private advancePublication(dt: number) {
    this.elapsed += dt
    if (this.elapsed >= 1.5) this.publish()
  }

  publish() {
    this.elapsed = 0
    const global = this.global.check('global')
    const island = this.island.check('island', this.biome, undefined, this.summitHeight, this.metro)
    const unlocks = [...global, ...island]
    if (this.sentGlobal === this.global.revision && this.sentIsland === this.island.revision && !unlocks.length) return
    this.sentGlobal = this.global.revision
    this.sentIsland = this.island.revision
    this.update(this.view, unlocks)
  }
}
