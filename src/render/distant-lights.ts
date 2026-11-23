import { AdditiveBlending, BufferAttribute, BufferGeometry, DynamicDrawUsage, Points, ShaderMaterial } from 'three'
import type { Fires, FireSource } from '../game/fire'
import { hashAt } from '../world/noise'
import type { World } from '../world/world'
import { lightPosition } from './local-lights'
import { aerialFogShader, makeFogUniforms } from './aerial-fog'

const MAX_LIGHT_POINTS = 16_384

/** Keep isolated lights and combine exceptionally dense clusters into brighter points. */
function groupLights(sources: readonly FireSource[]) {
  if (sources.length <= MAX_LIGHT_POINTS) return sources.map(source => ({ source, count: 1 }))
  for (let size = 2; ; size *= 2) {
    const groups = new Map<string, { source: FireSource; count: number }>()
    for (const source of sources) {
      const [x, y, z] = source.cell
      const key = `${Math.floor(x / size)},${Math.floor(y / size)},${Math.floor(z / size)}`
      const entry = groups.get(key)
      if (entry) {
        entry.count++
        if (y > entry.source.cell[1]) entry.source = source
      } else groups.set(key, { source, count: 1 })
    }
    if (groups.size <= MAX_LIGHT_POINTS) return groups.values()
  }
}

export class DistantLights {
  private readonly geometry = new BufferGeometry()
  private readonly positions = new BufferAttribute(new Float32Array(MAX_LIGHT_POINTS * 3), 3).setUsage(DynamicDrawUsage)
  private readonly sparkle = new BufferAttribute(new Float32Array(MAX_LIGHT_POINTS * 3), 3).setUsage(DynamicDrawUsage)
  private readonly colors = new BufferAttribute(new Float32Array(MAX_LIGHT_POINTS * 3), 3).setUsage(DynamicDrawUsage)
  private readonly cores = new BufferAttribute(new Float32Array(MAX_LIGHT_POINTS * 3), 3).setUsage(DynamicDrawUsage)
  private world?: World
  private fire?: Fires
  private blocksRevision = -1
  private fireRevision = -1

  readonly object = new Points(this.geometry, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { clock: { value: 0 }, pixelScale: { value: 540 }, daylight: { value: 1 }, islandVisibility: { value: 1 } },
    vertexShader: `
      ${aerialFogShader}
      uniform float clock;
      uniform float daylight;
      uniform float pixelScale;
      uniform float islandVisibility;
      attribute vec3 sparkle;
      attribute vec3 glowColor;
      attribute vec3 glowCore;
      varying float strength;
      varying vec3 base;
      varying vec3 bright;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        float depth = -view.z;
        base = glowColor;
        bright = glowCore;
        float flicker = sparkle.x > 0.5 ? 0.94 + 0.06 * sin(clock * 6.0 + sparkle.y * 32.0) : 1.0;
        vec3 offset = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
        float transmission = 1.0 - aerialFogOpacity(cameraPosition, offset);
        float visibility = smoothstep(8.0, 22.0, length(offset)) * transmission * transmission;
        strength = visibility * flicker * mix(1.0, 0.58, daylight) * sparkle.z * islandVisibility;
        gl_Position = strength > 0.006 ? projectionMatrix * view : vec4(2.0, 2.0, 2.0, 1.0);
        float minimum = clamp(pixelScale * 0.0065, 3.5, 6.0);
        gl_PointSize = clamp(max(minimum, pixelScale * 0.62 / max(1.0, depth)) * sqrt(sparkle.z), 2.0, 20.0);
      }
    `,
    fragmentShader: `
      varying float strength;
      varying vec3 base;
      varying vec3 bright;
      void main() {
        float radius = length(gl_PointCoord * 2.0 - 1.0);
        if (radius >= 1.0) discard;
        float core = 1.0 - smoothstep(0.06, 0.55, radius);
        float halo = 1.0 - smoothstep(0.05, 1.0, radius);
        gl_FragColor = vec4(mix(base, bright, core), strength * (0.26 * halo * halo + 0.74 * core));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))

  constructor(fog = makeFogUniforms()) {
    Object.assign(this.object.material.uniforms, fog)
    this.geometry.setAttribute('position', this.positions)
    this.geometry.setAttribute('sparkle', this.sparkle)
    this.geometry.setAttribute('glowColor', this.colors)
    this.geometry.setAttribute('glowCore', this.cores)
    this.object.frustumCulled = false
    this.object.renderOrder = 1
    this.clear()
  }

  clear() {
    this.world = this.fire = undefined
    this.geometry.setDrawRange(0, 0)
    this.object.visible = false
  }

  /** Rebuild the shared point buffers only when light sources change. */
  update(world: World, fire: Fires) {
    if (this.world === world && this.fire === fire && this.blocksRevision === world.lightRevision &&
      this.fireRevision === fire.lightRevision) return
    this.world = world
    this.fire = fire
    this.blocksRevision = world.lightRevision
    this.fireRevision = fire.lightRevision

    let count = 0
    for (const { source, count: group } of
      groupLights([...world.islandLightBlocks(), ...fire.flames(true)])) {
      const { cell: [x, y, z], light } = source
      this.positions.setXYZ(count, ...lightPosition(source))
      this.sparkle.setXYZ(count, Number(Boolean(light.flicker)), hashAt(x, y, z, 921), Math.min(2.4, 1 + Math.log2(group) * .23))
      this.colors.setXYZ(count, ...light.distant.color)
      this.cores.setXYZ(count, ...light.distant.core)
      count++
    }
    this.geometry.setDrawRange(0, count)
    if (count) {
      for (const attribute of [this.positions, this.sparkle, this.colors, this.cores]) {
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0, count * 3)
        attribute.needsUpdate = true
      }
    }
  }

  animate(clock: number, pixelScale: number, daylight: number, islandVisibility: number) {
    this.object.visible = islandVisibility > 0 && this.geometry.drawRange.count > 0
    const uniforms = this.object.material.uniforms
    uniforms.clock.value = clock
    uniforms.pixelScale.value = pixelScale
    uniforms.daylight.value = daylight
    uniforms.islandVisibility.value = islandVisibility
  }
}
