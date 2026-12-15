import { ShaderMaterial } from 'three'
import type { Material, NodeMaterial } from 'three/webgpu'
import type { DirectionalShadows } from 'slop3.js/three/directional-shadows'
import type { AerialFogUniforms } from '../aerial-fog'
import type { Atmosphere } from '../environment'
import type { UnderwaterView } from '../underwater'
import type { GroundMist } from '../ground-mist'
import type { Precipitation } from '../precipitation'
import type { VolumetricClouds } from '../volumetric-clouds'
import type { WeatherWonders } from '../weather-wonders'
import { aerialFog } from './weather/aerial'
import { cloudMaterial } from './weather/clouds'
import { groundMistNode } from './weather/mist'
import { particleMaterial } from './weather/particles'

export interface WeatherResources {
  atmosphere: Atmosphere
  underwater: UnderwaterView
  fog: AerialFogUniforms
  clouds: VolumetricClouds
  groundMist: GroundMist
  precipitation: Precipitation
  wonders: WeatherWonders
}

/** The simulation owns visibility, instance counts, roof maps and wind. Only the shaders differ between renderers. */
export class WebGpuWeather {
  private readonly materials = new Map<Material, NodeMaterial>()
  readonly skyMist
  private readonly mist
  private readonly voxelMist
  private readonly cloudShader

  constructor(world: WeatherResources, shadows: DirectionalShadows) {
    this.cloudShader = world.clouds.sample.material.vertexShader
    const { groundMist, fog, atmosphere, underwater } = world
    this.skyMist = groundMistNode(groundMist, shadows)
    this.mist = groundMistNode(groundMist, shadows, aerialFog(fog, atmosphere, underwater, false))
    this.voxelMist = groundMistNode(groundMist, shadows, aerialFog(fog, atmosphere, underwater, true))
    for (const { material } of world.precipitation.meshes) this.materials.set(material, particleMaterial(material, false))
    for (const { material } of world.wonders.meshes) this.materials.set(material, particleMaterial(material, true))
  }

  applyMist(voxel: boolean, ...materials: NodeMaterial[]) {
    for (const material of materials) {
      material.fog = false
      material.outputNode = voxel ? this.voxelMist : this.mist
    }
  }

  /** Cloud streets are created on demand as the player approaches them. */
  material(source: Material) {
    const cached = this.materials.get(source)
    if (cached || !(source instanceof ShaderMaterial)) return cached
    if (source.vertexShader !== this.cloudShader) return
    const cloud = cloudMaterial(source)
    this.materials.set(source, cloud)
    return cloud
  }

  dispose() {
    for (const material of this.materials.values()) material.dispose()
    this.materials.clear()
  }
}
