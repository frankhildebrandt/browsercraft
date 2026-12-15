import { Drift } from 'slop3.js/animation/drift'
import { particleQuads } from 'slop3.js/three/particle-quads'
import { SampleWindow } from 'slop3.js/render/sample-window'
import { WeatherGrid } from 'slop3.js/terrain/weather-grid'
import { weatherWrapGlsl, precipitationMotionGlsl, precipitationShapeGlsl } from 'slop3.js/webgl/weather-particles'
import { Color, DataTexture, FloatType, Mesh, RedFormat, ShaderMaterial, Vector2 } from 'three'
import type { Vector3 } from 'three'
import { OVERLAY_LAYER, WATER_PLANE } from './reflection'
import { hashAt, seedHash } from '../world/noise'
import { isLava } from '../world/lava-level'
import type { WeatherFrame } from '../world/weather'
import type { World } from '../world/world'
import { ambientParticles } from './ambient-particles'
import { FireflyClusters, FIREFLY_CAPACITY, FIREFLY_RANGE, fireflyMotion, fireflyParticles } from './firefly-clusters'
import { MistFloor } from './mist-floor'
import { rainSplash } from './rain-splash'
import { densestWeather } from './weather-quality'
import type { WeatherProfile } from './weather-quality'
import { wonderStrength } from '../world/weather-patterns'

export const PRECIPITATION_GRID = 40
const HALF = PRECIPITATION_GRID / 2
const RADIUS = FIREFLY_RANGE
const particleKinds = { rain: 0, snow: 1, ash: 2, ember: 3, ambient: 4, splash: 5 } as const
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
  uniform float particleDetail;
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
  varying vec2 grain;
  uniform sampler2D fireflyHabitat;
  uniform bool fireflies;
  ${fireflyMotion}
  ${weatherWrapGlsl}
  ${precipitationMotionGlsl}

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
    bool splash = kind == 5.0;
    bool rain = kind == 0.0;
    vec3 span = vec3(${RADIUS * 2}.0, 23.0, ${RADIUS * 2}.0);
    float rate = s3FallRate(offset.x, snow, ash);
    if (rain && particleDetail > 0.0) rate = s3RainRate(offset.x, amount);
    vec3 motion = s3Precipitation(rate, offset, drift, wind, clock, kind, particleDetail);
    vec3 relative = s3WrapWeather(offset, span, motion, cameraPosition);
    vec3 world = cameraPosition + relative;
    vec2 uv = (floor(world.xz) - origin + .5) / ${PRECIPITATION_GRID}.0;
    float ceiling = texture2D(roof, uv).r;
    float life = 1.0;
    ${rainSplash(PRECIPITATION_GRID)}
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
    if (ambient && !fireflies) {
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
    ${fireflyParticles(PRECIPITATION_GRID)}
    vec4 p = viewMatrix * vec4(world, 1.0);
    shape = position.xy;
    grain = vec2(offset.x, clock * mix(1.6, 4.7, offset.y) + offset.z * 38.0);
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
      length = width = (fireflies ? .067 : .095) * size * ambientScale;
    }
    if (splash) {
      width = .014 * size;
      length = .031 * size;
    } else if (particleDetail > 0.0) {
      if (rain) {
        width = mix(.005, .014, offset.x) * size;
        length = (0.105 + rate * mix(.013, .019, amount)) * size;
      } else if (snow > 0.0 || ash > 0.0) {
        width *= mix(.46, 1.05, offset.y);
        length *= mix(.58, 1.13, offset.x);
      }
    }
    p.xy += axis * position.y * length + across * position.x * width;
    opacity = s3WeatherFade(relative, span.xy * .5) * smoothstep(.34, 1.8, -p.z) *
      (splash ? 1.0 : smoothstep(0.02, 0.65, world.y - ceiling)) * amount * brightness * life;
    gl_Position = projectionMatrix * p;
  }
`

const fragment = `
  uniform float kind;
  uniform vec3 ambientColor;
  uniform float ambientGlow;
  uniform float sandTint;
  uniform float particleDetail;
  varying vec2 shape;
  varying float opacity;
  varying float spark;
  varying vec2 grain;
  ${precipitationShapeGlsl}
  void main() {
    float flake = 1.0 - smoothstep(.22, 1.0, length(shape));
    if (kind == 5.0) {
      gl_FragColor = vec4(vec3(.71, .83, .91), opacity * flake * .88);
      #include <colorspace_fragment>
      return;
    }
    if (kind == 4.0) {
      float glow = 1.0 - smoothstep(.08, .87, length(shape));
      gl_FragColor = vec4(ambientColor * (1.0 + flake * ambientGlow * .85),
        opacity * (flake * .83 + glow * ambientGlow * .28));
      #include <colorspace_fragment>
      return;
    }
    vec4 shade = s3PrecipitationShape(shape, grain, kind, spark, sandTint, particleDetail);
    gl_FragColor = vec4(shade.rgb, opacity * shade.a);
    #include <colorspace_fragment>
  }
`

export class Precipitation {
  private readonly window = new SampleWindow(2, .25)
  private readonly grid = new WeatherGrid(PRECIPITATION_GRID)
  private readonly roof = new DataTexture(this.grid.ceiling, PRECIPITATION_GRID, PRECIPITATION_GRID, RedFormat, FloatType)
  private readonly hot = new DataTexture(this.grid.hot, PRECIPITATION_GRID, PRECIPITATION_GRID, RedFormat)
  private hasLava = false
  private readonly origin = new Vector2()
  private readonly mistFloor = new MistFloor(PRECIPITATION_GRID)
  readonly ground = { rainCeiling: { value: this.roof }, rainOrigin: { value: this.origin }, mistFloor: { value: this.mistFloor.texture } }
  private readonly wind = new Vector2()
  readonly fireflies = new FireflyClusters(this.mistFloor)
  private readonly layers = [this.layer('rain', 2900), this.layer('snow', 1250), this.layer('ash', 1650),
    this.layer('ember', 850), this.layer('ambient', 760), this.layer('splash', densestWeather.splashes)]
  readonly meshes = this.layers.map(layer => layer.mesh)
  private readonly drift = new Drift()

  get count() { return this.layers.reduce((total, { mesh, geometry }) => total + (mesh.visible ? geometry.instanceCount : 0), 0) }

  private layer(particle: Particle, capacity: number) {
    const kind = particleKinds[particle]
    const count = particle === 'splash' ? capacity : Math.ceil(capacity * densestWeather.particles)
    const geometry = particleQuads(count, i => hashAt(i, kind, 0, 1739))
    const uniforms = { kind: { value: kind }, amount: { value: 0 }, embers: { value: 0 }, brightness: { value: 1 },
      clock: { value: 0 }, drift: { value: new Vector2() }, wind: { value: this.wind }, particleDetail: { value: 0 },
      ambientColor: { value: new Color() }, ambientDirection: { value: 0 }, ambientGlow: { value: 0 },
      ambientLow: { value: 0 }, ambientCoast: { value: 0 }, ambientScale: { value: 1 }, sandTint: { value: 0 },
      roof: { value: this.roof }, hot: { value: this.hot }, origin: { value: this.origin },
      fireflyHabitat: { value: this.mistFloor.texture }, fireflies: { value: false },
      fireflyClock: this.fireflies.uniforms.fireflyClock }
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
    profile: WeatherProfile, submerged: boolean, world?: World, groundMist = false, volcanic = false) {
    const outsideWater = Boolean(world && !submerged)
    const style = ambientParticles[weather.effect.id]
    const ambientAmount = style && (weather.effect.id !== 'embers' || weather.effect.forced)
      ? weather.effect.strength : 0
    const fireflies = weather.effect.id === 'fireflies' && ambientAmount > .015
    const volumetric = groundMist && profile.volumeSteps > 0
    const active = outsideWater && Math.max(weather.rain, weather.snow, weather.ash) > .015
    const needed = active || wonderStrength(weather) > .015 || volcanic || ambientAmount > .015 ||
      Math.max(weather.wetness, weather.snowCover) > .015 || groundMist
    if (world && outsideWater && needed) {
      const mode = Number(volcanic) | Number(groundMist) << 1 | Number(fireflies) << 2 | Number(volumetric) << 3
      const area = this.window.advance(world, Math.floor(eye.x) - HALF, Math.floor(eye.z) - HALF, localTime, mode,
        world.voxelRevision, volcanic ? eye.y : 0)
      if (area) {
        const floor = groundMist || fireflies
        this.hasLava = this.grid.scan(area, (x, z) => world.precipitationCeiling(x, z),
          volcanic ? (x, z, roof) => Math.abs(roof - eye.y) < 14 && isLava(world.voxelAt(x, roof - 1, z)) : undefined,
          floor ? {
            data: this.mistFloor.data,
            write: (i, x, z, roof) => this.mistFloor.write(i, world, x, z, roof, fireflies, volumetric),
          } : undefined)
        this.origin.set(area.x, area.z)
        if (fireflies) this.fireflies.rebuild(area.x, area.z, seedHash(world.seed))
        this.roof.needsUpdate = true
        if (volcanic) this.hot.needsUpdate = true
        if (floor) this.mistFloor.texture.needsUpdate = true
      }
    }
    this.fireflies.animate(localTime, outsideWater && fireflies ? ambientAmount : 0)
    this.wind.set(weather.east, weather.south)
    this.drift.update(localTime, weather.east, weather.south)
    const enhanced = profile.detail > 0
    this.layers.forEach(({ particle, mesh, geometry, uniforms, capacity }) => {
      const ember = particle === 'ember'
      const ambient = particle === 'ambient'
      const splash = particle === 'splash'
      const amount = splash ? weather.rain : ambient ? ambientAmount : ember ?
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
      uniforms.fireflies.value = ambient && fireflies
      uniforms.clock.value = enhanced || uniforms.fireflies.value ? localTime : time
      uniforms.particleDetail.value = profile.detail
      uniforms.brightness.value = ember ? 1 : Math.max(ambient ? style?.glow ?? 0 : 0, .32 + daylight * .58) + weather.flash * .28
      const scale = ambient ? 1.65 : particle === 'ash' ? 8 : particle === 'snow' ? 2.5 : 5
      uniforms.drift.value.set((enhanced ? this.drift.east : east) * scale % (RADIUS * 2),
        (enhanced ? this.drift.south : south) * scale % (RADIUS * 2))
      const density = enhanced ? profile.particles : detailed ? 1 : .4
      const budget = splash ? profile.splashes : capacity * density
      geometry.instanceCount = uniforms.fireflies.value
        ? (detailed ? FIREFLY_CAPACITY : FIREFLY_CAPACITY / 2)
        : Math.round(budget * Math.sqrt(amount))
      mesh.visible = (ambient ? outsideWater : ember ? outsideWater && volcanic && this.hasLava : active) &&
        geometry.instanceCount > 0
    })
  }
}
