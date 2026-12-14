import type { Camera, Color, Vector3 } from 'three'
import type { DirectionalShadows } from 'slop3.js/three/directional-shadows'
import { TerrainFrame, type FrameVector } from '../native-terrain/frame'
import { TERRAIN_WIND_GAIN } from '../terrain-light-field'
import type { WebGpuLighting } from './lighting'
import type { WebGpuSurface } from './surface'
import type { WorldResources } from './view'

/** Snapshot the same game uniforms as the other world materials without generating a shader graph. */
export class NativeFrame extends TerrainFrame {
  private color(key: FrameVector, c: Color, w: number) {
    this.block.set(key, c.r, c.g, c.b, w)
  }

  private vector(key: FrameVector, v: Vector3, w: number) {
    this.block.set(key, v.x, v.y, v.z, w)
  }

  update(camera: Camera, world: WorldResources, shadows: DirectionalShadows, surface: WebGpuSurface, lights: WebGpuLighting) {
    this.camera(camera.projectionMatrix.elements, camera.matrixWorldInverse.elements)
    if (camera === shadows.camera) return
    this.block.matrix('shadow', shadows.matrix.elements)
    const { atmosphere: air, sun, fog, underwater: water, terrainLighting, distant, snow, precipitation } = world
    const { shadow } = sun
    const field = terrainLighting.uniforms
    this.vector('eye', camera.position, world.voyageVisibility.value)
    this.vector('sun', air.worldSunDirection.value, air.daylight.value)
    this.color('sunColor', sun.color, sun.intensity)
    this.block.set('shade', shadows.enabled ? shadow.intensity : 0, shadow.bias,
      shadow.radius * .5 / shadow.mapSize.x, shadow.radius * .5 / shadow.mapSize.y)
    this.block.set('lamps', lights.lightCount, lights.carriedCount, lights.falloff, field.terrainWindStrength.value * TERRAIN_WIND_GAIN)
    this.color('torch', terrainLighting.carried.uniforms.carriedTorchColor.value, field.terrainDaylight.value)
    this.vector('fieldOrigin', field.terrainLightOrigin.value, Number(field.terrainLightActive.value))
    this.vector('fieldSize', field.terrainLightSize.value, Number(field.terrainLightOutdoors.value))
    this.color('horizon', air.horizon.value, shadow.normalBias)
    this.color('sky', air.topColor.value, air.clock.value)
    this.color('mist', air.mistColor.value, air.weatherMist.value)
    this.block.set('haze', air.localHaze.value, air.seaMist.value, air.seaHorizon.value, fog.viewerExposure.value)
    this.block.set('fog', fog.fogDistances.value.x, fog.fogDistances.value.y, fog.lowlandDrift.value.x, fog.lowlandDrift.value.y)
    this.block.set('weather', fog.aerialWeatherDetail.value, fog.precipitationHaze.value, fog.lowlandMist.value, Number(fog.fogUnderwater.value))
    this.block.set('underwater', water.surface.value, water.sunlight.value, Number(water.active.value), world.rift.value)
    this.color('waterHaze', water.haze, Number(distant.rockPalette.alpineRockActive.value))
    const { ground } = distant
    const { islandOrigin, islandSize, lodSpacing } = ground.uniforms
    const detailed = world.isDetailed()
    this.material = !detailed ? 'classic' : surface.extended ? 'detailed' : 'mapped'
    this.vector('ground', distant.detailEye, ground.radius)
    this.block.set('island', islandOrigin.value.x, islandOrigin.value.y, islandSize.value.x, islandSize.value.y)
    this.block.set('effects', lodSpacing.value, world.detail.resolution, surface.parallax.value, 0)
    const { rainOrigin } = snow.exposure
    this.block.set('coating', rainOrigin.value.x, rainOrigin.value.y, air.rainfall.value, world.wetness.value)
    const { fireflyOrigin, fireflyClock, fireflyGlowStrength } = precipitation.fireflies.uniforms
    this.block.set('fireflies', fireflyOrigin.value.x, fireflyOrigin.value.y, fireflyClock.value, fireflyGlowStrength.value)
    const u = world.groundMist.uniforms
    const { groundMistOrigin: origin, groundMistDrift: drift } = u
    this.block.set('mistArea', origin.value.x, origin.value.y, drift.value.x, drift.value.y)
    this.color('mistColor', u.groundMistColor.value, u.groundMistAmount.value)
    this.block.set('mistSteps', u.groundMistSteps.value, u.volumeFogSteps.value, u.volumeFogExposure.value, snow.cover.value)
    this.vector('volumeSun', u.volumeLightDirection.value, u.volumeSunStrength.value)
    this.color('volumeColor', u.volumeSunColor.value, Number(detailed && !!surface.skyTexture))
    const rays = ground.rayShadows
    const { rayMapSpacing, rayMapOrigin, rayMapSize } = rays.heightMap
    this.block.set('rays', rays.strength, rays.peak, rayMapSpacing.value, Number(shadows.enabled))
    this.block.set('rayArea', rayMapOrigin.value.x, rayMapOrigin.value.y, rayMapSize.value.x, rayMapSize.value.y)
  }
}
