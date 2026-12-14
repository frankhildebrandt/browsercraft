import { MeshBasicNodeMaterial } from 'three/webgpu'
import type { DirectionalLight, MeshStandardMaterial, Node, PointLight } from 'three/webgpu'
import {
  Fn, If, Loop, attribute, buffer, cameraPosition, faceDirection, float, int, mix, normalWorldGeometry, positionWorld,
  renderGroup, sharedUniformGroup, smoothstep, texture, texture3D, uniform, uv, vec3, vec4,
} from 'three/tsl'
import { CARRIED_TORCH_REACH, MAX_CARRIED_TORCHES } from '../carried-torch-light'
import type { Atmosphere } from '../environment'
import { DAYLIGHT_DIMMING, LIGHT_CAPACITY } from '../local-lights'
import { TERRAIN_WIND_GAIN } from '../terrain-light-field'
import { OUTDOOR_GAIN, type TerrainLighting } from '../terrain-lighting'
import { renderFloat } from './uniforms'

const LIGHT_VECTORS = LIGHT_CAPACITY * 2 + MAX_CARRIED_TORCHES

/** Use the same terrain field, fading lights and carried torches as WebGL, including in the mirror. */
export class WebGpuLighting {
  private readonly group = sharedUniformGroup('lamps')
  private readonly previous = new Float32Array(LIGHT_VECTORS * 4)
  private readonly lamps = buffer(new Float32Array(LIGHT_VECTORS * 4), 'vec4', LIGHT_VECTORS).setGroup(this.group)
  private readonly count = uniform(0).setGroup(renderGroup)
  private readonly decay = uniform(0).setGroup(renderGroup)
  private readonly torchCount = uniform(0).setGroup(renderGroup)
  private readonly torchColor
  private readonly field
  private readonly origin
  private readonly size
  private readonly active = uniform(false).setGroup(renderGroup)
  private readonly outdoors = uniform(false).setGroup(renderGroup)
  private readonly wind = uniform(0).setGroup(renderGroup)
  private readonly daylight = uniform(0).setGroup(renderGroup)

  constructor(private readonly terrain: TerrainLighting) {
    const { terrainLightField, terrainLightOrigin, terrainLightSize } = terrain.uniforms
    this.field = texture3D(terrainLightField.value, null, float(0))
    this.origin = uniform(terrainLightOrigin.value).setGroup(renderGroup)
    this.size = uniform(terrainLightSize.value).setGroup(renderGroup)
    this.torchColor = uniform(terrain.carried.uniforms.carriedTorchColor.value).setGroup(renderGroup)
  }

  get packed() { return this.lamps.value }
  get version() { return this.group.version }
  get lightCount() { return this.count.value }
  get carriedCount() { return this.torchCount.value }
  get falloff() { return this.decay.value }

  /** Pack two vec4 per shining lamp (position/reach, radiance/fade), followed by one per carried torch. */
  update(lights: readonly PointLight[]) {
    const settings = this.terrain.uniforms
    this.field.value = settings.terrainLightField.value
    this.active.value = settings.terrainLightActive.value
    this.outdoors.value = settings.terrainLightOutdoors.value
    this.wind.value = settings.terrainWindStrength.value * TERRAIN_WIND_GAIN
    this.daylight.value = settings.terrainDaylight.value
    const data = this.lamps.value
    let count = 0
    for (let i = 0; i < lights.length && count < LIGHT_CAPACITY; i++) {
      const light = lights[i]
      if (!light.visible || light.intensity <= 0 || light.distance <= 0) continue
      const index = count++ * 8
      light.position.toArray(data, index)
      data[index + 3] = light.distance
      const intensity = light.intensity / Math.PI
      data[index + 4] = light.color.r * intensity
      data[index + 5] = light.color.g * intensity
      data[index + 6] = light.color.b * intensity
      data[index + 7] = settings.terrainPointWeights.value[i]
      this.decay.value = light.decay
    }
    this.count.value = count
    const { carriedTorches, carriedTorchCount } = this.terrain.carried.uniforms
    this.torchCount.value = carriedTorchCount.value
    let used = count * 8
    for (let i = 0; i < carriedTorchCount.value; i++) {
      carriedTorches.value[i].toArray(data, used)
      used += 4
    }
    this.publish(used)
  }

  /** Each material may have missed earlier frames, so publish the whole buffer when an active float changes. */
  private publish(used: number) {
    const data = this.lamps.value
    for (let i = 0; i < used; i++) {
      if (data[i] === this.previous[i]) continue
      this.previous.set(data)
      this.group.needsUpdate = true
      return
    }
  }

  /** Match Three's distance attenuation and fade the outdoor field out near a direct lamp. */
  private direct(normal: Node<'vec3'>) {
    const light = vec3(0).toVar()
    const cover = float(0).toVar()
    Loop({ start: 0, end: int(this.count) }, ({ i }) => {
      const source = vec4(this.lamps.element(i.mul(2)))
      const offset = source.xyz.sub(positionWorld)
      const squared = offset.dot(offset)
      If(squared.lessThan(source.w.mul(source.w)), () => {
        const lamp = vec4(this.lamps.element(i.mul(2).add(1)))
        const distance = squared.sqrt().max(.001)
        const fraction = distance.div(source.w)
        const facing = normal.dot(offset).max(0).div(distance)
        const cutoff = fraction.pow(4).oneMinus()
        const strength = cutoff.mul(cutoff).mul(facing).div(distance.pow(this.decay).max(.01))
        light.addAssign(lamp.rgb.mul(strength))
        cover.assign(cover.max(smoothstep(.5, 1, fraction).oneMinus().mul(lamp.w)))
      })
    })
    return { light, cover }
  }

  private carried(position: Node<'vec3'>) {
    const power = float(0).toVar()
    Loop({ start: 0, end: int(this.torchCount) }, ({ i }) => {
      const torch = vec4(this.lamps.element(int(this.count).mul(2).add(i)))
      const delta = torch.xyz.sub(position)
      const squared = delta.dot(delta)
      const edge = smoothstep(0, CARRIED_TORCH_REACH ** 2, squared).oneMinus()
      power.addAssign(edge.mul(edge).mul(torch.w).div(squared.mul(.16).add(1)))
    })
    return this.torchColor.mul(power)
  }

  private dimming(exposure: Node<'float'>) {
    return smoothstep(.30, .90, exposure).mul(this.daylight).mul(DAYLIGHT_DIMMING).oneMinus()
  }

  emission(exposure: Node<'float'>) {
    return mix(1, this.dimming(exposure), .55).mul(1.1)
  }

  /** A cave's dark texels must occlude point lights even when the sampled field is black. */
  land(exposure: Node<'float'>, normal: Node<'vec3'>) {
    return Fn(() => {
      const { light, cover } = this.direct(normal.toVar())
      const position = positionWorld.add(normalWorldGeometry.mul(.5)).toVar()
      const indirect = this.carried(position).toVar()
      If(this.active.and(exposure.lessThan(.30).or(this.outdoors)), () => {
        const cell = position.sub(this.origin)
        const edge = cell.min(this.size.sub(cell))
        const inside = smoothstep(1, 5, edge.x.min(edge.y).min(edge.z))
        const cave = inside.mul(smoothstep(.025, .30, exposure).oneMinus())
        const open = this.outdoors.select(inside.mul(cover.oneMinus()).mul(OUTDOOR_GAIN), 0)
        light.mulAssign(cave.oneMinus())
        indirect.addAssign(this.sample(cell).mul(cave.max(open)).mul(6))
      })
      return light.add(indirect.mul(this.dimming(exposure)).div(Math.PI))
    })()
  }

  private sample(cell: Node<'vec3'>) {
    const sample = this.field.sample(cell.div(this.size))
    return sample.rgb.mul(sample.a.mul(this.wind).add(1))
  }

  /** Preserve the pane's painted alpha and tint while lighting both faces from the shared field. */
  glass(source: MeshStandardMaterial, air: Atmosphere, sun: DirectionalLight) {
    const { vertexColors, transparent, side, opacity, depthWrite } = source
    const pane = new MeshBasicNodeMaterial({ vertexColors, transparent, side, opacity, depthWrite, lights: false })
    const paint = source.map ? texture(source.map, uv()) : vec4(1)
    const exposure = attribute<'float'>('skylight', 'float')
    const normal = normalWorldGeometry.mul(float(faceDirection))
    const direction = uniform(air.worldSunDirection.value).setGroup(renderGroup)
    const eye = cameraPosition.sub(positionWorld).normalize()
    const reflected = direction.negate().reflect(normal)
    const shine = reflected.dot(eye).max(0).pow(2 / Math.max(.01, source.roughness ** 2)).mul(.16)
    const sunLight = uniform(sun.color).setGroup(renderGroup).mul(renderFloat(() => sun.intensity)).div(Math.PI)
    const ambient = uniform(air.horizon.value).setGroup(renderGroup).mul(.45)
    const direct = sunLight.mul(normal.dot(direction).max(0).add(shine))
    const light = ambient.add(direct).mul(exposure).add(this.land(exposure, normal))
    pane.colorNode = vec4(paint.rgb.mul(light), paint.a)
    return pane
  }

  /** Collect light scattered from three depths below an upward-facing water surface. */
  water() {
    return Fn(() => {
      const scatter = vec3(0).toVar()
      If(this.active.and(normalWorldGeometry.y.greaterThan(.5)), () => {
        const surface = positionWorld.sub(this.origin)
        for (const [depth, weight] of [[.75, 1], [3.75, .66], [7.75, .48]]) {
          const cell = surface.sub(vec3(0, depth, 0))
          const edge = cell.min(this.size.sub(cell))
          If(edge.x.min(edge.y).min(edge.z).greaterThanEqual(.5), () => {
            scatter.addAssign(this.sample(cell).mul(weight))
          })
        }
      })
      return scatter.mul(mix(1.04, .30, this.daylight))
    })()
  }
}
