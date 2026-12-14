import type { Texture, WebGPURenderer } from 'three/webgpu'
import type { DirectionalShadows } from 'slop3.js/three/directional-shadows'
import { installNativePass } from 'slop3.js/three/native-pass'
import { SIZE } from '../../world/grid'
import { CARRIED_TORCH_REACH } from '../carried-torch-light'
import { DAYLIGHT_DIMMING } from '../local-lights'
import { lighting } from '../native-terrain/light'
import { NativeTerrain, type LandSection } from '../native-terrain/terrain'
import { UNMIRRORED_LAYER, WATER_PLANE } from '../reflection'
import { OUTDOOR_GAIN } from '../terrain-lighting'
import { groundColorWgsl, rockColorWgsl } from './ground'
import type { WebGpuLighting } from './lighting'
import { NativeFrame } from './native-frame'
import { grainWgsl, marchWgsl } from './relief'
import type { WebGpuSurface } from './surface'
import { causticsWgsl, coatingWgsl, fireGlowWgsl } from './surface-weather'
import { terrainVisibilityWgsl } from './terrain-rays'
import type { WorldResources } from './view'
import { aerialTransmissionWgsl } from './weather/aerial'
import { glowWgsl } from './weather/fireflies'
import { mistWgsl } from './weather/mist'

const helpers = [rockColorWgsl, groundColorWgsl, fireGlowWgsl, coatingWgsl, causticsWgsl, terrainVisibilityWgsl,
  marchWgsl, grainWgsl, mistWgsl, glowWgsl, aerialTransmissionWgsl, lighting(CARRIED_TORCH_REACH, OUTDOOR_GAIN, DAYLIGHT_DIMMING)]

/** Bridge the existing world passes and shared image uploads to the independent terrain renderer. */
export class NativeWorld {
  private readonly terrain
  private readonly detach
  private readonly depth
  private readonly cube

  constructor(renderer: WebGPURenderer, device: GPUDevice, world: WorldResources, shadows: DirectionalShadows,
    surface: WebGpuSurface, lights: WebGpuLighting) {
    const terrain = this.terrain = new NativeTerrain(device, helpers.join('\n'), lights.packed.length / 4)
    const frame = new NativeFrame()
    const backend = renderer.backend as unknown as { get(texture: Texture): { texture: GPUTexture } }
    const image = (texture: Texture) => {
      renderer.initTexture(texture)
      return backend.get(texture).texture
    }
    const usage = GPUTextureUsage.TEXTURE_BINDING
    this.depth = device.createTexture({ size: [1, 1], format: 'depth32float', usage })
    this.cube = device.createTexture({ size: [1, 1, 6], format: 'rgba8unorm', usage })
    const { atlas, distant, sections, groundMist, terrainLighting, snow } = world
    this.detach = installNativePass(renderer, world.scene, (pass, camera) => {
      const shadow = camera === shadows.camera
      if (!sections.length || !shadow && world.voyageVisibility.value <= 0) return
      frame.update(camera, world, shadows, surface, lights)
      const minimumHeight = camera.layers.isEnabled(UNMIRRORED_LAYER) ? -Infinity : WATER_PLANE - SIZE
      const probe = surface.skyTexture
      const images = shadow ? undefined : {
        normals: image(atlas.normal),
        emissive: image(atlas.light),
        shadowMap: shadows.enabled ? backend.get(shadows.depth).texture : this.depth,
        lightField: image(terrainLighting.uniforms.terrainLightField.value),
        palette: image(distant.rockPalette.alpineRockLookup.value),
        heights: image(surface.heights.value),
        albedo: image(surface.albedo.value),
        edges: image(surface.edge.value),
        blocks: image(distant.ground.uniforms.lodVoxelColors.value),
        roof: image(snow.exposure.rainCeiling.value),
        floorMap: image(groundMist.uniforms.groundMistFloor.value),
        pattern: image(groundMist.uniforms.groundMistPattern.value),
        detail: image(surface.detail.value),
        probe: probe ? backend.get(probe).texture : this.cube,
      }
      return terrain.draw(pass, sections, frame, {
        atlas: image(atlas.color), anisotropy: Math.max(1, Math.min(16, atlas.color.anisotropy)),
        images, lamps: lights.packed, lampVersion: lights.version,
      }, minimumHeight)
    })
  }

  remove(section: LandSection) { this.terrain.remove(section) }

  dispose() {
    this.detach()
    this.terrain.dispose()
    this.depth.destroy()
    this.cube.destroy()
  }
}
