import { DataTexture, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RedFormat,
  ShaderMaterial, Float32BufferAttribute, Vector2 } from 'three'
import type { Vector3 } from 'three'
import { OVERLAY_LAYER } from './reflection'
import { hashAt } from '../world/noise'
import type { WeatherFrame } from '../world/weather'
import type { World } from '../world/world'

export const PRECIPITATION_GRID = 40
const HALF = PRECIPITATION_GRID / 2
const RADIUS = 16

const vertex = `
  attribute vec3 offset;
  uniform float clock;
  uniform float snow;
  uniform float amount;
  uniform vec2 wind;
  uniform vec2 drift;
  uniform float brightness;
  uniform sampler2D roof;
  uniform vec2 origin;
  varying vec2 shape;
  varying float opacity;

  void main() {
    float rate = mix(13.0, 1.35, snow) * mix(.76, 1.22, offset.x);
    vec3 span = vec3(${RADIUS * 2}.0, 23.0, ${RADIUS * 2}.0);
    vec3 motion = vec3(drift.x, -clock * rate, drift.y);
    motion.xz += snow * vec2(sin(clock * 1.65 + offset.x * 80.0), cos(clock * 1.27 + offset.z * 70.0)) * .42;
    vec3 relative = mod(offset * span + motion - cameraPosition + span * .5, span) - span * .5;
    vec3 world = cameraPosition + relative;
    vec2 uv = (floor(world.xz) - origin + .5) / ${PRECIPITATION_GRID}.0;
    float ceiling = texture2D(roof, uv).r;
    vec4 p = viewMatrix * vec4(world, 1.0);
    shape = position.xy;
    if (world.y < ceiling || p.z > -.34) {
      opacity = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec2 axis = (viewMatrix * vec4(wind.x * 5.0, -rate, wind.y * 5.0, 0.0)).xy;
    axis = normalize(axis + vec2(0.00001, -0.00001));
    vec2 across = vec2(-axis.y, axis.x);
    float size = mix(.72, 1.23, offset.z);
    float width = mix(.018, .074, snow) * size;
    float length = mix(.37 + amount * .21, .071, snow) * size;
    p.xy += axis * position.y * length + across * position.x * width;
    float edge = max(max(abs(relative.x) / ${RADIUS}.0, abs(relative.z) / ${RADIUS}.0), abs(relative.y) / 11.5);
    opacity = (1.0 - smoothstep(.57, 1.0, edge)) * smoothstep(.34, 1.8, -p.z) *
      smoothstep(0.02, 0.65, world.y - ceiling) * amount * brightness;
    gl_Position = projectionMatrix * p;
  }
`

const fragment = `
  uniform float snow;
  varying vec2 shape;
  varying float opacity;
  void main() {
    float streak = (1.0 - smoothstep(.13, 1.0, abs(shape.x))) * (1.0 - smoothstep(.45, 1.0, abs(shape.y)));
    float flake = 1.0 - smoothstep(.22, 1.0, length(shape));
    vec3 color = mix(vec3(.68, .82, .91), vec3(.91, .96, 1.0), snow);
    gl_FragColor = vec4(color, opacity * mix(streak * .46, flake * .92, snow));
    #include <colorspace_fragment>
  }
`

export class Precipitation {
  private readonly ceiling = new Float32Array(PRECIPITATION_GRID ** 2)
  private readonly roof = new DataTexture(this.ceiling, PRECIPITATION_GRID, PRECIPITATION_GRID, RedFormat, FloatType)
  private readonly origin = new Vector2()
  readonly ground = { rainCeiling: { value: this.roof }, rainOrigin: { value: this.origin } }
  private readonly wind = new Vector2()
  private readonly layers = [this.layer(false, 2900), this.layer(true, 1250)]
  readonly meshes = this.layers.map(layer => layer.mesh)
  private previousWorld?: World
  private refreshed = -Infinity

  private layer(snow: boolean, capacity: number) {
    const seeds = new Float32Array(capacity * 3)
    for (let i = 0; i < seeds.length; i++) seeds[i] = hashAt(i, Number(snow), 0, 1739)
    const geometry = new InstancedBufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    geometry.setAttribute('offset', new InstancedBufferAttribute(seeds, 3))
    geometry.setIndex([0, 2, 1, 0, 3, 2])
    geometry.instanceCount = 0
    const uniforms = { snow: { value: Number(snow) }, amount: { value: 0 }, brightness: { value: 1 },
      clock: { value: 0 }, drift: { value: new Vector2() }, wind: { value: this.wind },
      roof: { value: this.roof }, origin: { value: this.origin } }
    const material = new ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment,
      depthWrite: false, transparent: true, toneMapped: false })
    const mesh = new Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.renderOrder = 1
    mesh.layers.set(OVERLAY_LAYER)
    return { geometry, mesh, uniforms, capacity }
  }

  update(eye: Vector3, time: number, localTime: number, east: number, south: number, weather: WeatherFrame, daylight: number, detailed: boolean,
    submerged: boolean, world?: World, groundMist = false) {
    const active = Boolean(world && !submerged && Math.max(weather.rain, weather.snow) > .015)
    const x = Math.floor(eye.x) - HALF, z = Math.floor(eye.z) - HALF
    if (world && !submerged && (active || Math.max(weather.wetness, weather.snowCover) > .015 || groundMist) &&
      (world !== this.previousWorld || localTime - this.refreshed > .25 ||
        Math.abs(x - this.origin.x) > 2 || Math.abs(z - this.origin.y) > 2)) {
      for (let row = 0; row < PRECIPITATION_GRID; row++) {
        for (let col = 0; col < PRECIPITATION_GRID; col++) {
          this.ceiling[col + row * PRECIPITATION_GRID] = world.precipitationCeiling(x + col, z + row)
        }
      }
      this.origin.set(x, z)
      this.previousWorld = world
      this.refreshed = localTime
      this.roof.needsUpdate = true
    }
    this.wind.set(weather.east, weather.south)
    this.layers.forEach(({ mesh, geometry, uniforms, capacity }, index) => {
      const amount = index ? weather.snow : weather.rain
      uniforms.amount.value = amount
      uniforms.clock.value = time
      uniforms.brightness.value = .32 + daylight * .58 + weather.flash * .28
      const scale = index ? 2.5 : 5
      uniforms.drift.value.set(east * scale % (RADIUS * 2), south * scale % (RADIUS * 2))
      geometry.instanceCount = Math.round(capacity * (detailed ? 1 : .4) * Math.sqrt(amount))
      mesh.visible = active && geometry.instanceCount > 0
    })
  }
}
