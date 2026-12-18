import type { Vec3 } from '../world/grid'
import type { IslandEnvironment } from '../world/island-admin'
import type { World } from '../world/world'
import { IslandWeather } from '../world/weather'
import { Fires } from './fire'
import { advanceIslandMoment } from './island-clock'
import type { IslandMoment } from './island-clock'
import { IslandFlightAir } from './flight-air'
import { Explosives } from './tnt/explosives'

export const SIMULATION_STEP = 1 / 60
type Environment = IslandMoment & IslandEnvironment

/** An authoritative island advances once per tick, regardless of its number of players. */
export class IslandSimulation {
  readonly weather: IslandWeather
  readonly explosives: Explosives
  moment: IslandMoment
  private airflow?: IslandFlightAir
  get flightAir() { return this.airflow ??= new IslandFlightAir(this.world.terrain, this.world.seed) }

  constructor(readonly world: World, readonly fire: Fires = new Fires(world), environment: Partial<Environment> = {}) {
    this.moment = { time: environment.time ?? 78, weatherTime: environment.weatherTime ?? 0,
      windTravel: environment.windTravel ? [...environment.windTravel] : [0, 0] }
    this.weather = new IslandWeather(world.seed, world.terrain.worldBiome)
    this.explosives = new Explosives(world, fire, () => this.moment.weatherTime)
    this.applyAtmosphere(environment)
  }

  get environment(): Environment {
    return { ...this.moment, windTravel: [...this.moment.windTravel],
      weatherOverride: this.weather.override, skyOverride: this.weather.skyOverride, effectOverride: this.weather.effectOverride }
  }

  applyAtmosphere(settings: Partial<IslandEnvironment>) {
    this.moment.time = settings.time ?? this.moment.time
    if (settings.weatherOverride !== undefined) this.weather.setOverride(settings.weatherOverride)
    if (settings.skyOverride !== undefined) this.weather.skyOverride = settings.skyOverride
    if (settings.effectOverride !== undefined) this.weather.effectOverride = settings.effectOverride
  }

  /** Advance the clock and world together, burning charges included. The change flags describe world and fire mutations. */
  advance(dt: number, occupied: (cell: Vec3) => boolean, drift?: (from: Vec3, to: Vec3, id: number) => void) {
    this.moment = advanceIslandMoment(this.moment, dt, this.weather)
    let fireMoved = false
    const blocksMoved = this.world.gravity.advance(dt, occupied, (from, to) => {
      if (this.fire.relocate(from, to)) fireMoved = true
      if (drift && (from[0] !== to[0] || from[2] !== to[2])) drift(from, to, this.world.baseAt(...to))
    })
    const lavaChanged = this.world.lava.advance(dt, occupied)
    const waterMoved = this.world.water.advance(dt)
    const burnt = this.fire.advance(dt) || fireMoved
    const flames = this.fire.lightRevision
    const blasted = this.explosives.advance(dt)
    const fireChanged = burnt || this.fire.lightRevision !== flames
    const treeGrew = this.world.growth.advance(dt, occupied)
    return { changed: blocksMoved || waterMoved || lavaChanged || fireChanged || treeGrew || blasted, fireChanged }
  }
}
