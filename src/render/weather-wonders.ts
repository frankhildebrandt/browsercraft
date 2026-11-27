import { AdditiveBlending, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NormalBlending,
  ShaderMaterial, Vector2 } from 'three'
import type { Texture } from 'three'
import { hashAt } from '../world/noise'
import type { WeatherFrame } from '../world/weather'
import { FIREFLY_RANGE } from './firefly-clusters'
import { OVERLAY_LAYER } from './reflection'
import { densestWeather } from './weather-quality'
import type { WeatherProfile } from './weather-quality'
import { wonderFragment, wonderKinds, wonderVertex } from './weather-wonders-shader'
import type { Wonder } from './weather-wonders-shader'

/** Instances per phenomenon at the normal weather profile. */
const capacities: Record<Wonder, number> = { hail: 1300, petals: 950, glimmer: 1500, sparkle: 2200 }
/** Glowing phenomena add light; solid ones cover what lies behind them. */
const glowing: ReadonlySet<Wonder> = new Set(['glimmer', 'sparkle'])
/** How far a phenomenon drifts with the wind compared with the wind field itself. */
const windDrift: Record<Wonder, number> = { hail: 3, petals: 7, glimmer: 4, sparkle: 1.2 }
const SPAN = FIREFLY_RANGE * 2

interface Ground { rainCeiling: { value: Texture }; rainOrigin: { value: Vector2 } }

/**
 * Hail that bounces off the ground, tumbling blossom petals, iridescent glimmer rain and twinkling diamond dust.
 * Each phenomenon is one instanced quad layer around the camera that shares the precipitation roof texture.
 */
export class WeatherWonders {
  private readonly layers
  readonly meshes
  private readonly wind = new Vector2()
  private previousTime?: number
  private driftEast = 0
  private driftSouth = 0

  constructor(ground: Ground) {
    this.layers = (Object.keys(wonderKinds) as Wonder[]).map(wonder => this.layer(wonder, ground))
    this.meshes = this.layers.map(layer => layer.mesh)
  }

  get count() { return this.layers.reduce((total, { mesh, geometry }) => total + (mesh.visible ? geometry.instanceCount : 0), 0) }

  private layer(wonder: Wonder, ground: Ground) {
    const kind = wonderKinds[wonder]
    const seeds = new Float32Array(Math.ceil(capacities[wonder] * densestWeather.particles) * 3)
    for (let i = 0; i < seeds.length; i++) seeds[i] = hashAt(i, kind, 7, 2113)
    const geometry = new InstancedBufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    geometry.setAttribute('offset', new InstancedBufferAttribute(seeds, 3))
    geometry.setIndex([0, 2, 1, 0, 3, 2])
    geometry.instanceCount = 0
    const uniforms = { kind: { value: kind }, amount: { value: 0 }, brightness: { value: 1 }, clock: { value: 0 },
      wind: { value: this.wind }, drift: { value: new Vector2() }, ...ground }
    const material = new ShaderMaterial({ uniforms, vertexShader: wonderVertex, fragmentShader: wonderFragment,
      depthWrite: false, transparent: true, toneMapped: false, blending: glowing.has(wonder) ? AdditiveBlending : NormalBlending })
    const mesh = new Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.renderOrder = 1
    mesh.layers.set(OVERLAY_LAYER)
    return { wonder, geometry, mesh, uniforms }
  }

  /** Follow the camera, wind and strengths of the current weather; hidden under water or away from an island. */
  update(time: number, weather: WeatherFrame, daylight: number, profile: WeatherProfile, outside: boolean) {
    const dt = Math.max(0, Math.min(.1, time - (this.previousTime ?? time)))
    this.previousTime = time
    this.driftEast += weather.east * dt
    this.driftSouth += weather.south * dt
    this.wind.set(weather.east, weather.south)
    const density = Math.max(.4, profile.particles)
    for (const { wonder, geometry, mesh, uniforms } of this.layers) {
      const amount = outside ? weather[wonder] : 0
      uniforms.amount.value = amount
      uniforms.clock.value = time
      uniforms.brightness.value = .3 + daylight * .7 + weather.flash * .3
      uniforms.drift.value.set(this.driftEast * windDrift[wonder] % SPAN, this.driftSouth * windDrift[wonder] % SPAN)
      geometry.instanceCount = amount > .015 ? Math.round(capacities[wonder] * density * Math.sqrt(amount)) : 0
      mesh.visible = geometry.instanceCount > 0
    }
  }
}
