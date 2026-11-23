import type { Vec3 } from '../world/grid'
import type { IslandEnvironment } from '../world/island-admin'
import type { World } from '../world/world'
import { IslandWeather } from '../world/weather'
import { Fires } from './fire'
import { advanceIslandMoment } from './island-clock'
import type { IslandMoment } from './island-clock'

export const SIMULATION_STEP = 1 / 60
type Environment = IslandMoment & IslandEnvironment

/** An authoritative island advances once per tick, regardless of its number of players. */
export class IslandSimulation {
  readonly weather: IslandWeather
  moment: IslandMoment

  constructor(readonly world: World, readonly fire: Fires = new Fires(world), environment: Partial<Environment> = {}) {
    this.moment = { time: environment.time ?? 78, weatherTime: environment.weatherTime ?? 0,
      windTravel: environment.windTravel ? [...environment.windTravel] : [0, 0] }
    this.weather = new IslandWeather(world.seed, world.terrain.biome)
    this.weather.setOverride(environment.weatherOverride ?? null)
    this.weather.skyOverride = environment.skyOverride ?? null
  }

  get environment(): Environment {
    return { ...this.moment, windTravel: [...this.moment.windTravel],
      weatherOverride: this.weather.override, skyOverride: this.weather.skyOverride }
  }

  /** Advance the clock and world together. The change flags describe world and fire mutations. */
  advance(dt: number, occupied: (cell: Vec3) => boolean, drift?: (from: Vec3, to: Vec3, id: number) => void) {
    this.moment = advanceIslandMoment(this.moment, dt, this.weather)
    let fireMoved = false
    const blocksMoved = this.world.gravity.advance(dt, occupied, (from, to) => {
      if (this.fire.relocate(from, to)) fireMoved = true
      if (drift && (from[0] !== to[0] || from[2] !== to[2])) drift(from, to, this.world.baseAt(...to))
    })
    const waterMoved = this.world.water.advance(dt)
    const fireChanged = this.fire.advance(dt) || fireMoved
    const treeGrew = this.world.growth.advance(dt, occupied)
    return { changed: blocksMoved || waterMoved || fireChanged || treeGrew, fireChanged }
  }
}
