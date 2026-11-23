import { Color, DataTexture, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RedFormat,
  ShaderMaterial, Float32BufferAttribute, Vector2 } from 'three'
import type { Vector3 } from 'three'
import { OVERLAY_LAYER, WATER_PLANE } from './reflection'
import { hashAt } from '../world/noise'
import { isLava } from '../world/lava-level'
import type { WeatherFrame } from '../world/weather'
import type { World } from '../world/world'
import { ambientParticles } from './ambient-particles'
import { MistFloor } from './mist-floor'

export const PRECIPITATION_GRID = 40
const HALF = PRECIPITATION_GRID / 2
const RADIUS = 16
const particleKinds = { rain: 0, snow: 1, ash: 2, ember: 3, ambient: 4 } as const
type Particle = keyof typeof particleKinds

const vertex = `
  attribute vec3 offset;
  uniform float clock;
  uniform float kind;
  uniform float amount;
  uniform float embers;
  uniform vec2 wind;
  uniform vec2 drift;
  uniform float brightness;
  uniform float ambientDirection;
  uniform float ambientLow;
  uniform float ambientCoast;
  uniform float ambientScale;
  uniform sampler2D roof;
  uniform sampler2D hot;
  uniform vec2 origin;
  varying vec2 shape;
  varying float opacity;
  varying float spark;

  float coastNear(vec2 uv) {
    const float stepUV = 4.0 / ${PRECIPITATION_GRID}.0;
    vec4 heights = vec4(texture2D(roof, uv + vec2(stepUV, 0.0)).r,
      texture2D(roof, uv - vec2(stepUV, 0.0)).r, texture2D(roof, uv + vec2(0.0, stepUV)).r,
      texture2D(roof, uv - vec2(0.0, stepUV)).r);
    vec4 coast = smoothstep(${(WATER_PLANE + 1.2).toFixed(2)}, ${(WATER_PLANE + 3.2).toFixed(2)}, heights)
      * (1.0 - smoothstep(${(WATER_PLANE + 22).toFixed(2)}, ${(WATER_PLANE + 40).toFixed(2)}, heights));
    return max(max(coast.x, coast.y), max(coast.z, coast.w));
  }

  void main() {
    float snow = float(kind == 1.0);
    float ash = float(kind == 2.0);
    bool ember = kind == 3.0;
    bool ambient = kind == 4.0;
    float rate = mix(mix(13.0, 1.35, snow), 1.75, ash) * mix(.76, 1.22, offset.x);
    vec3 span = vec3(${RADIUS * 2}.0, 23.0, ${RADIUS * 2}.0);
    vec3 motion = vec3(drift.x, -clock * rate, drift.y);
    motion.xz += (snow * .42 + ash * .85) * vec2(sin(clock * 1.65 + offset.x * 80.0), cos(clock * 1.27 + offset.z * 70.0));
    vec3 relative = mod(offset * span + motion - cameraPosition + span * .5, span) - span * .5;
    vec3 world = cameraPosition + relative;
    vec2 uv = (floor(world.xz) - origin + .5) / ${PRECIPITATION_GRID}.0;
    float ceiling = texture2D(roof, uv).r;
    float life = 1.0;
    spark = ember ? 1.0 : ash * step(1.0 - embers * .30, offset.z);
    if (ember) {
      vec2 root = cameraPosition.xz + mod(offset.xz * span.xz - cameraPosition.xz + span.xz * .5, span.xz) - span.xz * .5;
      vec2 rootUv = (floor(root) - origin + .5) / ${PRECIPITATION_GRID}.0;
      float age = fract(clock * mix(.24, .56, offset.y) + offset.y * 31.3);
      float warmth = texture2D(hot, rootUv).r;
      float base = texture2D(roof, rootUv).r;
      vec2 swirl = vec2(sin(age * 4.0 + offset.x * 33.0), cos(age * 4.0 + offset.z * 28.0));
      world = vec3(root.x, base + .08 + age * mix(1.8, 5.1, offset.y), root.y);
      world.xz += age * (wind * 2.5 + swirl * .71);
      relative = world - cameraPosition;
      uv = (floor(world.xz) - origin + .5) / ${PRECIPITATION_GRID}.0;
      ceiling = texture2D(roof, uv).r;
      life = warmth * smoothstep(.01, .14, age) * (1.0 - smoothstep(.55, .95, age));
    }
    if (ambient) {
      float phase = offset.y * 48.0;
      vec2 swirl = vec2(sin(clock * .83 + phase), cos(clock * .59 + phase)) * .52;
      world.xz = cameraPosition.xz + mod(offset.xz * span.xz + drift + swirl - cameraPosition.xz + span.xz * .5, span.xz) - span.xz * .5;
      uv = (floor(world.xz) - origin + .5) / ${PRECIPITATION_GRID}.0;
      ceiling = texture2D(roof, uv).r;
      float age = fract(clock * (.17 + abs(ambientDirection) * .12) + phase);
      float driftHeight = ambientDirection > 0.0 ? age : 1.0 - age;
      float lowHeight = .18 + mix(1.0, 3.7, offset.x) * driftHeight;
      world.y = mix(cameraPosition.y + (offset.y - .5) * 18.0 + sin(clock * .9 + phase) * .65, ceiling + lowHeight, ambientLow);
      if (ambientCoast > .5) {
        life *= (1.0 - smoothstep(.25, 1.55, abs(ceiling - ${WATER_PLANE.toFixed(2)}))) * coastNear(uv);
      }
      life *= smoothstep(.02, .22, age) * (1.0 - smoothstep(.68, .98, age));
      relative = world - cameraPosition;
    }
    vec4 p = viewMatrix * vec4(world, 1.0);
    shape = position.xy;
    if (world.y < ceiling || p.z > -.34 || life <= 0.0) {
      opacity = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float direction = (ember ? 2.8 : -rate);
    vec2 axis = (viewMatrix * vec4(wind.x * (5.0 + ash * 3.0), direction, wind.y * (5.0 + ash * 3.0), 0.0)).xy;
    axis = normalize(axis + vec2(0.00001, -0.00001));
    vec2 across = vec2(-axis.y, axis.x);
    float size = mix(.72, 1.23, offset.z);
    float width = (ember ? .036 : mix(mix(.018, .074, snow), .057, ash)) * size;
    float length = (ember ? .10 : mix(mix(.37 + amount * .21, .071, snow), .115, ash)) * size;
    if (ambient) {
      length = width = .095 * size * ambientScale;
    }
    p.xy += axis * position.y * length + across * position.x * width;
    float edge = max(max(abs(relative.x) / ${RADIUS}.0, abs(relative.z) / ${RADIUS}.0), abs(relative.y) / 11.5);
    opacity = (1.0 - smoothstep(.57, 1.0, edge)) * smoothstep(.34, 1.8, -p.z) *
      smoothstep(0.02, 0.65, world.y - ceiling) * amount * brightness * life;
    gl_Position = projectionMatrix * p;
  }
`

const fragment = `
  uniform float kind;
  uniform vec3 ambientColor;
  uniform float ambientGlow;
  uniform float sandTint;
  varying vec2 shape;
  varying float opacity;
  varying float spark;
  void main() {
    float streak = (1.0 - smoothstep(.13, 1.0, abs(shape.x))) * (1.0 - smoothstep(.45, 1.0, abs(shape.y)));
    float flake = 1.0 - smoothstep(.22, 1.0, length(shape));
    float snow = float(kind == 1.0);
    float ash = float(kind >= 2.0);
    vec3 color = mix(mix(vec3(.68, .82, .91), vec3(.91, .96, 1.0), snow), vec3(.43, .27, .18), ash);
    color = mix(color, vec3(.70, .47, .27), sandTint * float(kind == 2.0));
    color = mix(color, mix(vec3(1.0, .18, .04), vec3(1.0, .62, .18), flake), spark);
    if (kind == 4.0) {
      float glow = 1.0 - smoothstep(.08, .87, length(shape));
      gl_FragColor = vec4(ambientColor * (1.0 + flake * ambientGlow * .85),
        opacity * (flake * .83 + glow * ambientGlow * .28));
      #include <colorspace_fragment>
      return;
    }
    gl_FragColor = vec4(color, opacity * mix(streak * .46, flake * .92, max(snow, ash)));
    #include <colorspace_fragment>
  }
`

export class Precipitation {
  private readonly ceiling = new Float32Array(PRECIPITATION_GRID ** 2)
  private readonly roof = new DataTexture(this.ceiling, PRECIPITATION_GRID, PRECIPITATION_GRID, RedFormat, FloatType)
  private readonly hotCells = new Uint8Array(PRECIPITATION_GRID ** 2)
  private readonly hot = new DataTexture(this.hotCells, PRECIPITATION_GRID, PRECIPITATION_GRID, RedFormat)
  private hasLava = false
  private readonly origin = new Vector2()
  private readonly mistFloor = new MistFloor(PRECIPITATION_GRID)
  readonly ground = { rainCeiling: { value: this.roof }, rainOrigin: { value: this.origin }, mistFloor: { value: this.mistFloor.texture } }
  private readonly wind = new Vector2()
  private readonly layers = [this.layer('rain', 2900), this.layer('snow', 1250), this.layer('ash', 1650), this.layer('ember', 850), this.layer('ambient', 760)]
  readonly meshes = this.layers.map(layer => layer.mesh)
  private previousWorld?: World
  private scanningLava = false
  private scanningMist = false
  private refreshed = -Infinity

  private layer(particle: Particle, capacity: number) {
    const kind = particleKinds[particle]
    const seeds = new Float32Array(capacity * 3)
    for (let i = 0; i < seeds.length; i++) seeds[i] = hashAt(i, kind, 0, 1739)
    const geometry = new InstancedBufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    geometry.setAttribute('offset', new InstancedBufferAttribute(seeds, 3))
    geometry.setIndex([0, 2, 1, 0, 3, 2])
    geometry.instanceCount = 0
    const uniforms = { kind: { value: kind }, amount: { value: 0 }, embers: { value: 0 }, brightness: { value: 1 },
      clock: { value: 0 }, drift: { value: new Vector2() }, wind: { value: this.wind },
      ambientColor: { value: new Color() }, ambientDirection: { value: 0 }, ambientGlow: { value: 0 },
      ambientLow: { value: 0 }, ambientCoast: { value: 0 }, ambientScale: { value: 1 }, sandTint: { value: 0 },
      roof: { value: this.roof }, hot: { value: this.hot }, origin: { value: this.origin } }
    const material = new ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment,
      depthWrite: false, transparent: true, toneMapped: false })
    const mesh = new Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.renderOrder = 1
    mesh.layers.set(OVERLAY_LAYER)
    return { particle, geometry, mesh, uniforms, capacity }
  }

  update(eye: Vector3, time: number, localTime: number, east: number, south: number, weather: WeatherFrame, daylight: number, detailed: boolean,
    submerged: boolean, world?: World, groundMist = false, volcanic = false) {
    const outsideWater = Boolean(world && !submerged)
    const style = ambientParticles[weather.effect.id]
    const ambientAmount = style && (weather.effect.id !== 'embers' || weather.effect.forced)
      ? weather.effect.strength : 0
    const active = outsideWater && Math.max(weather.rain, weather.snow, weather.ash) > .015
    const x = Math.floor(eye.x) - HALF, z = Math.floor(eye.z) - HALF
    if (world && !submerged && (active || volcanic || ambientAmount > .015 || Math.max(weather.wetness, weather.snowCover) > .015 || groundMist) &&
      (world !== this.previousWorld || volcanic !== this.scanningLava || groundMist !== this.scanningMist || localTime - this.refreshed > .25 ||
        Math.abs(x - this.origin.x) > 2 || Math.abs(z - this.origin.y) > 2)) {
      this.hasLava = false
      for (let row = 0; row < PRECIPITATION_GRID; row++) {
        for (let col = 0; col < PRECIPITATION_GRID; col++) {
          const index = col + row * PRECIPITATION_GRID
          const roof = world.precipitationCeiling(x + col, z + row)
          this.ceiling[index] = roof
          if (groundMist) this.mistFloor.write(index, world, x + col, z + row, roof)
          if (!volcanic) continue
          const lava = Math.abs(roof - eye.y) < 14 && isLava(world.voxelAt(x + col, roof - 1, z + row))
          this.hotCells[index] = lava ? 255 : 0
          this.hasLava ||= lava
        }
      }
      this.origin.set(x, z)
      this.previousWorld = world
      this.scanningLava = volcanic
      this.scanningMist = groundMist
      this.refreshed = localTime
      this.roof.needsUpdate = true
      if (volcanic) this.hot.needsUpdate = true
      if (groundMist) this.mistFloor.texture.needsUpdate = true
    }
    this.wind.set(weather.east, weather.south)
    this.layers.forEach(({ particle, mesh, geometry, uniforms, capacity }) => {
      const ember = particle === 'ember'
      const ambient = particle === 'ambient'
      const amount = ambient ? ambientAmount : ember ?
        Math.max(.45 * weather.effect.strength, weather.embers) : weather[particle]
      if (ambient && style) {
        uniforms.ambientColor.value.setHex(style.color)
        uniforms.ambientDirection.value = style.direction
        uniforms.ambientGlow.value = style.glow
        uniforms.ambientLow.value = style.low
        uniforms.ambientCoast.value = style.coast
        uniforms.ambientScale.value = style.scale
      }
      uniforms.sandTint.value = weather.sand
      uniforms.amount.value = amount
      uniforms.embers.value = weather.embers
      uniforms.clock.value = time
      uniforms.brightness.value = ember ? 1 : Math.max(ambient ? style?.glow ?? 0 : 0, .32 + daylight * .58) + weather.flash * .28
      const scale = ambient ? 1.65 : particle === 'ash' ? 8 : particle === 'snow' ? 2.5 : 5
      uniforms.drift.value.set(east * scale % (RADIUS * 2), south * scale % (RADIUS * 2))
      geometry.instanceCount = Math.round(capacity * (detailed ? 1 : .4) * Math.sqrt(amount))
      mesh.visible = (ambient ? outsideWater : ember ? outsideWater && volcanic && this.hasLava : active) &&
        geometry.instanceCount > 0
    })
  }
}
