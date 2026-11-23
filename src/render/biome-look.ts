import { Color } from 'three'
import { atmosphereForBiome, fogLookForBiome } from '../world/biome-atmosphere'
import type { BiomeAtmosphere } from '../world/biome-atmosphere'
import type { IslandBiome } from '../world/biomes'

/** Share one set of shaders across biomes by updating the island's palette uniforms. */
export class BiomeLook {
  private profile?: BiomeAtmosphere
  private readonly zenith = new Color()
  private readonly horizon = new Color()
  private readonly light = new Color()
  private readonly shore = new Color()
  private readonly mist = new Color()
  private readonly litMist = new Color()
  private biome?: IslandBiome
  private mistDensity = 1
  private mistLayer = .7
  private presence = 0
  private strength = 0

  update(biome: IslandBiome | undefined, land: number) {
    const profile = biome ? atmosphereForBiome(biome) : undefined
    if (profile && profile !== this.profile) {
      const [zenith, horizon, light, shore] = profile.palette
      this.zenith.setHex(zenith)
      this.horizon.setHex(horizon)
      this.light.setHex(light)
      this.shore.setHex(shore)
    }
    this.profile = profile
    this.strength = (profile?.palette[4] ?? 0) * land
    this.presence = biome ? land : 0
    if (biome !== this.biome) {
      this.biome = biome
      const [density, layer, tint] = fogLookForBiome(biome)
      this.mistDensity = density
      this.mistLayer = layer
      this.mist.setHex(tint)
    }
  }

  fogDensity(weather: number, altitude: number) {
    const elevated = Math.max(0, Math.min(1, (altitude - 40) / 330))
    return weather * (1 - (1 - this.mistDensity) * this.presence) * (1 - elevated * .20 * this.presence)
  }

  fogTint(color: Color, daylight: number, amount: number) {
    this.litMist.copy(this.mist).multiplyScalar(.10 + daylight * .90)
    color.lerp(this.litMist, this.presence * amount * .32)
  }

  groundMist() { return this.mistLayer * this.presence }

  sky(top: Color, horizon: Color, daylight: number, fog: number) {
    top.lerp(this.zenith, this.strength * daylight * (.40 + fog * .32))
    horizon.lerp(this.horizon, this.strength * (.12 + daylight * (.58 + fog * .20)))
  }

  lighting(sun: Color, ambient: Color, daylight: number) {
    sun.lerp(this.light, daylight * this.strength * .66)
    ambient.lerp(this.horizon, this.strength * (.08 + daylight * .30))
  }

  coast(color: Color) { return color.setRGB(.12, .33, .26).lerp(this.shore, this.strength * .65) }
}
