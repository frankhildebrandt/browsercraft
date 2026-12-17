import { Airflow } from 'slop3.js/physics/airflow'
import { ThermalField, type ThermalGround as Ground } from 'slop3.js/physics/thermals'
import { Block } from '../world/block-ids'
import { splitExpeditionSeed } from '../world/expedition-density'
import { HEIGHT, MIN_Y, type Vec3 } from '../world/grid'
import { DAY_LENGTH } from '../world/night-sky'
import { seedHash } from '../world/noise'
import { WATERLINE } from '../world/ocean'
import type { Terrain } from '../world/terrain'
import type { WeatherFrame } from '../world/weather'
import { cloudStreets, streetLift, type CloudStreet } from 'slop3.js/physics/cloud-streets'
import { stillAir, type FlightAir } from './glider'
import type { IslandMoment } from './island-clock'
import { smooth } from 'slop3.js/animation/interpolation'

type AirTerrain = Pick<Terrain, 'minX' | 'maxX' | 'minZ' | 'maxZ' | 'surface' | 'waterlineAt' | 'naturalSurfaceBlock'>
const TERRAIN_STEP = 24
const WIND_SPEED = 6
const coldGround = new Set<number>([Block.Ice, Block.Snow, Block.Mud, Block.Peat, Block.JungleSoil])
const hotGround = new Set<number>([Block.Sand, Block.DuneSand, Block.Granite, Block.Stone, Block.Limestone, Block.Basalt,
  Block.DryGrass, Block.RedSand, Block.Sandstone, Block.Asphalt])

function heatingAt(time: number, weather: WeatherFrame) {
  const sunlight = smooth((Math.sin(time * Math.PI * 2 / DAY_LENGTH) - .06) / .65)
  return sunlight * (1 - weather.cloud * .43) * (1 - Math.max(weather.rain, weather.snow) * .95) * (1 - weather.wetness * .4)
}

/** Sample deterministic airflow without generating or requesting voxel columns. */
export class IslandFlightAir {
  private readonly seed: number
  private readonly flow = new Airflow(TERRAIN_STEP, WIND_SPEED, (x, z) => {
    const { height, water } = this.probe(x, z)
    return Math.max(height, water)
  })
  private readonly thermals: ThermalField
  private readonly ground = new Map<number, Ground>()
  private readonly streetTile: number
  private streetCache?: { x: number; z: number; scene: IslandMoment; weather: WeatherFrame; rows: CloudStreet[] }

  constructor(private readonly terrain: AirTerrain, seed: string) {
    this.seed = seedHash(splitExpeditionSeed(seed).base + ':flight-air')
    this.thermals = new ThermalField(this.seed, MIN_Y, HEIGHT - 12, (x, z) => this.probe(x, z))
    this.streetTile = Math.max(144, Math.min(512, (terrain.maxX - terrain.minX + 1) * .9, (terrain.maxZ - terrain.minZ + 1) * .9))
  }

  streets(position: Vec3, scene: IslandMoment, weather: WeatherFrame) {
    const x = Math.round(position[0] / this.streetTile), z = Math.round(position[2] / this.streetTile)
    const cached = this.streetCache
    if (cached?.x === x && cached.z === z && cached.scene === scene && cached.weather === weather) return cached.rows
    const rows = cloudStreets(position, this.seed, weather, heatingAt(scene.time, weather), this.streetTile, HEIGHT - 16, (x, z) => {
      const { height, water } = this.probe(x, z)
      return height > water + 2 ? height : undefined
    })
    this.streetCache = { x, z, scene, weather, rows }
    return rows
  }

  sample(position: Vec3, scene: IslandMoment, weather: WeatherFrame): FlightAir {
    const height = this.flow.clearance(position)
    if (height < -8) return stillAir
    const thermal = this.thermals.lift(position, scene.weatherTime, weather, heatingAt(scene.time, weather))
    const street = this.streets(position, scene, weather).reduce((lift, band) => Math.max(lift, streetLift(band, position)), 0)
    return this.flow.sample(position, scene.weatherTime, weather, height, thermal, street)
  }

  private probe(x: number, z: number): Ground {
    const { terrain } = this
    if (x < terrain.minX || z < terrain.minZ || x > terrain.maxX || z > terrain.maxZ) {
      return { height: WATERLINE - 1, water: WATERLINE, heat: 0 }
    }
    const key = x + z * 65_536
    let ground = this.ground.get(key)
    if (!ground) {
      const height = terrain.surface(x, z)
      const water = terrain.waterlineAt(x, z)
      const block = terrain.naturalSurfaceBlock(x, z, height)
      ground = { height, water, heat: coldGround.has(block) ? .63 : hotGround.has(block) ? 1.14 : 1 }
      if (this.ground.size >= 2048) this.ground.clear()
      this.ground.set(key, ground)
    }
    return ground
  }
}
