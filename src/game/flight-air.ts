import { Block } from '../world/block-ids'
import { splitExpeditionSeed } from '../world/expedition-density'
import { HEIGHT, MIN_Y, type Vec3 } from '../world/grid'
import { DAY_LENGTH } from '../world/night-sky'
import { hashAt, seedHash } from '../world/noise'
import { WATERLINE } from '../world/ocean'
import type { Terrain } from '../world/terrain'
import type { WeatherFrame } from '../world/weather'
import { cloudStreets, streetLift, type CloudStreet } from './cloud-streets'
import { stillAir, type FlightAir } from './glider'
import type { IslandMoment } from './island-clock'
import { mix, smooth } from './voyage-camera'

type AirTerrain = Pick<Terrain, 'minX' | 'maxX' | 'minZ' | 'maxZ' | 'surface' | 'waterlineAt' | 'naturalSurfaceBlock'>
interface Ground { height: number; water: number; heat: number }
const TERRAIN_STEP = 24
const THERMAL_STEP = 144
const THERMAL_TOP = HEIGHT - 12
const THERMAL_DRIFT = .42
const THERMAL_SPREAD = .05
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
  private readonly ground = new Map<number, Ground>()
  private readonly streetTile: number
  private streetCache?: { x: number; z: number; scene: IslandMoment; weather: WeatherFrame; rows: CloudStreet[] }

  constructor(private readonly terrain: AirTerrain, seed: string) {
    this.seed = seedHash(splitExpeditionSeed(seed).base + ':flight-air')
    this.streetTile = Math.max(144, Math.min(512, (terrain.maxX - terrain.minX + 1) * .9, (terrain.maxZ - terrain.minZ + 1) * .9))
  }

  streets(position: Vec3, scene: IslandMoment, weather: WeatherFrame) {
    const x = Math.round(position[0] / this.streetTile), z = Math.round(position[2] / this.streetTile)
    const cached = this.streetCache
    if (cached?.x === x && cached.z === z && cached.scene === scene && cached.weather === weather) return cached.rows
    const rows = cloudStreets(position, this.seed, weather, heatingAt(scene.time, weather), this.streetTile, (x, z) => {
      const { height, water } = this.probe(x, z)
      return height > water + 2 ? height : undefined
    })
    this.streetCache = { x, z, scene, weather, rows }
    return rows
  }

  sample(position: Vec3, scene: IslandMoment, weather: WeatherFrame): FlightAir {
    const [x, y, z] = position
    const height = y - this.relief(x, z)
    if (height < -8) return stillAir
    const wind = Math.hypot(weather.east, weather.south)
    const flightWind = WIND_SPEED * (.78 + .22 * smooth(height / 48))
    const east = weather.east * flightWind, south = weather.south * flightWind
    const gust = .22 + .95 * Math.max(weather.storms, weather.wind * .42)
    const pulse = Math.sin(scene.weatherTime * 1.38 + x * .043 + z * .027)
    const ridge = this.slopeLift(x, z, height, weather.east, weather.south, wind)
    const thermal = this.thermalLift(position, scene, weather)
    const street = this.streets(position, scene, weather).reduce((lift, band) => Math.max(lift, streetLift(band, position)), 0)
    const lift = Math.max(thermal, street, ridge)
    const lee = Math.min(0, ridge)
    const turbulence = pulse * gust * smooth(wind / .25)
    const up = lift + lee + turbulence - weather.storms * .48
    const source: FlightAir['source'] = lee < -1.2 && lift < -lee ? 'lee' : lift < .75 ? undefined
      : lift === thermal ? 'thermal' : lift === street ? 'street' : 'ridge'
    return { east: east + turbulence * .55, south: south + turbulence * .3, up, source }
  }

  private slopeLift(x: number, z: number, height: number, east: number, south: number, wind: number) {
    if (wind < .085 || height > 145) return 0
    const dx = east * 29 / wind, dz = south * 29 / wind
    const slope = (this.relief(x + dx, z + dz) - this.relief(x - dx, z - dz)) / 58
    const strength = wind * smooth((145 - height) / 100) * smooth((height + 8) / 15)
    return strength * Math.max(-4.4, Math.min(7.3, slope * 11))
  }

  private thermalLift([x, y, z]: Vec3, scene: IslandMoment, weather: WeatherFrame) {
    const heat = heatingAt(scene.time, weather)
    if (heat < .04 || y >= THERMAL_TOP) return 0
    // The source can sit several cells upwind of the pilot high above its base.
    const maxHeight = y - MIN_Y
    const maxRadius = 51 + maxHeight * THERMAL_SPREAD
    const driftX = weather.east * maxHeight * THERMAL_DRIFT, driftZ = weather.south * maxHeight * THERMAL_DRIFT
    const minX = Math.floor((x - Math.max(0, driftX) - maxRadius) / THERMAL_STEP)
    const maxX = Math.floor((x - Math.min(0, driftX) + maxRadius) / THERMAL_STEP)
    const minZ = Math.floor((z - Math.max(0, driftZ) - maxRadius) / THERMAL_STEP)
    const maxZ = Math.floor((z - Math.min(0, driftZ) + maxRadius) / THERMAL_STEP)
    let strongest = 0
    for (let tz = minZ; tz <= maxZ; tz++) for (let tx = minX; tx <= maxX; tx++) {
      const cx = Math.floor(THERMAL_STEP * (tx + .25 + .5 * hashAt(tx, 32, tz, this.seed)))
      const cz = Math.floor(THERMAL_STEP * (tz + .25 + .5 * hashAt(tx, 33, tz, this.seed)))
      const ground = this.probe(cx, cz)
      const height = y - ground.height
      const roll = hashAt(tx, 36, tz, this.seed)
      const strong = roll > .86, medium = roll > .57
      const top = strong ? THERMAL_TOP : Math.min(THERMAL_TOP, ground.height + (medium ? 440 : 183))
      if (ground.height <= ground.water + 1 || height < 1 || y >= top) continue
      const radius = 38 + 13 * hashAt(tx, 34, tz, this.seed) + height * THERMAL_SPREAD
      const drift = height * THERMAL_DRIFT
      const distance = Math.hypot(x - cx - weather.east * drift, z - cz - weather.south * drift)
      if (distance >= radius) continue
      const cycle = .85 + .15 * Math.sin(scene.weatherTime * .009 + hashAt(tx, 35, tz, this.seed) * Math.PI * 2)
      const power = strong ? 19.5 : medium ? 14.5 : 7 + roll * 5
      const core = smooth((1 - distance / radius) / .76)
      strongest = Math.max(strongest, power * cycle * heat * ground.heat * core
        * smooth(height / 14) * smooth((top - y) / (strong ? 24 : 35)))
    }
    return strongest
  }

  private relief(x: number, z: number) {
    const tx = Math.floor(x / TERRAIN_STEP), tz = Math.floor(z / TERRAIN_STEP)
    const dx = x / TERRAIN_STEP - tx, dz = z / TERRAIN_STEP - tz
    const height = (a: number, b: number) => {
      const { height, water } = this.probe(a * TERRAIN_STEP, b * TERRAIN_STEP)
      return Math.max(height, water)
    }
    return mix(mix(height(tx, tz), height(tx + 1, tz), dx), mix(height(tx, tz + 1), height(tx + 1, tz + 1), dx), dz)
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
