import { DoubleSide, MeshBasicNodeMaterial } from 'three/webgpu'
import type { DirectionalLight } from 'three/webgpu'
import {
  attribute, cameraViewMatrix, mix, normalMap, normalWorldGeometry, renderGroup,
  texture, uniform, uv, vec3, vec4,
} from 'three/tsl'
import type { DirectionalShadows } from 'slop3.js/three/directional-shadows'
import type { Atmosphere } from '../environment'
import type { BlockTextureAtlas } from '../block-texture-atlas'
import type { TerrainLighting } from '../terrain-lighting'
import { grassMaterial } from './grass'
import { WebGpuLighting } from './lighting'
import type { WebGpuReflection } from './reflection'
import { reliefUv } from './relief'
import { skyMaterial } from './sky'
import type { WebGpuSurface } from './surface'
import { dataTexture, renderFloat } from 'slop3.js/three/render-uniforms'
import { buildWater } from './water'

type LandscapeAtlas = Pick<BlockTextureAtlas, 'color' | 'normal' | 'light'>

/** Share the world's daylight and sky colours across the landscape materials. */
export class WebGpuLandscape {
  private readonly sun
  private readonly daylight
  readonly lighting
  private readonly createLand
  private classic?: MeshBasicNodeMaterial
  private mapped?: MeshBasicNodeMaterial
  private detailed?: MeshBasicNodeMaterial
  readonly water = new MeshBasicNodeMaterial({
    lights: false, transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true,
  })
  readonly sky
  readonly grass

  constructor(atlas: LandscapeAtlas, air: Atmosphere, sun: DirectionalLight, shadows: DirectionalShadows,
    reflection: WebGpuReflection, terrain: TerrainLighting, private readonly surface: WebGpuSurface) {
    this.lighting = new WebGpuLighting(terrain)
    this.sun = uniform(air.worldSunDirection.value).setGroup(renderGroup)
    this.daylight = renderFloat(() => air.daylight.value)
    this.createLand = this.buildLand.bind(this, atlas, sun, shadows)
    this.sky = skyMaterial(air, surface.world.underwater)
    buildWater(this.water, reflection, air, this.lighting, surface.world.water, surface.coast)
    this.grass = grassMaterial(surface, shadows)
  }

  /** The native path only needs water, grass and sky. Leave the terrain graphs unbuilt there. */
  get land() { return this.classic ??= this.createLand('classic') }
  get mappedLand() { return this.mapped ??= this.createLand('mapped') }
  get detailedLand() { return this.detailed ??= this.createLand('detailed') }

  /** Keep a compact normal-mapped shader for profiles without optional surface effects. */
  get pbr() { return this.surface.extended ? this.detailedLand : this.mappedLand }

  /**
   * The normal atlas stores XY slope, roughness and relief depth. Keep parallax in the texture
   * expressions to preserve MSAA sampling at steep angles.
   */
  private buildLand(atlas: LandscapeAtlas, sun: DirectionalLight, shadows: DirectionalShadows, kind: 'classic' | 'mapped' | 'detailed') {
    const material = new MeshBasicNodeMaterial({ lights: false, vertexColors: true, alphaTest: .5 })
    const exposure = attribute<'float'>('skylight', 'float')
    const coords = kind === 'detailed' ? reliefUv(dataTexture(atlas.normal), this.surface.parallax) : uv()
    const packed = kind !== 'classic' ? texture(atlas.normal, coords) : undefined
    const { layer: coat, micro: detail, visibility, emission: glow } =
      this.surface.sample(coords, exposure, kind !== 'mapped', packed?.b)
    let normal = normalWorldGeometry
    if (packed) {
      const slope = packed.rg.mul(2).sub(1).add(detail.yz)
      const height = slope.dot(slope).oneMinus().max(0).sqrt()
      const mapped = normalMap(vec3(slope, height).mul(.5).add(.5))
      normal = mix(vec3(mapped).transformDirection(cameraViewMatrix), normal, coat.x.mul(.8)).normalize()
    }
    const ambient = mix(vec3(.08, .11, .19), vec3(.31, .35, .41), this.daylight)
    const sunlight = uniform(sun.color).setGroup(renderGroup).mul(renderFloat(() => sun.intensity)).div(Math.PI)
    const direct = normal.dot(this.sun).max(0).mul(shadows.visibility).mul(visibility)
    const light = ambient.add(sunlight.mul(direct)).mul(exposure).add(.045)
    const local = this.lighting.land(exposure, normal)
    const paint = texture(atlas.color, coords)
    const dry = detail.x.add(1).sub(coat.y.mul(.32)).sub(coat.z.mul(.14))
    const diffuse = mix(this.surface.ground(paint.rgb, exposure).mul(dry), vec3(.76, .84, .9), coat.x)
    const emission = texture(atlas.light, coords).rgb.mul(this.lighting.emission(exposure)).mul(glow)
    const color = diffuse.mul(light.add(local).add(this.surface.fireflyLight)).add(emission)
    const roughness = packed && kind === 'detailed'
      ? mix(mix(detail.w, .21, coat.y.mul(.56).add(coat.z.mul(.34))), .96, coat.x) : undefined
    const result = this.surface.finish(color, coat, exposure, normal, roughness)
    material.colorNode = vec4(result, paint.a)
    return material
  }

  dispose() {
    this.classic?.dispose()
    this.mapped?.dispose()
    this.detailed?.dispose()
    this.water.dispose()
    this.sky.dispose()
    this.grass.dispose()
  }
}
