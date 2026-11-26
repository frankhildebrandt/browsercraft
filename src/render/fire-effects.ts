import { BufferAttribute, BufferGeometry, DynamicDrawUsage, PointLight, Points, ShaderMaterial } from 'three'
import type { PerspectiveCamera, Vector3 } from 'three'
import type { FireSource } from '../game/fire'
import type { LightEmission } from '../blocks/light'
import { hashAt } from '../world/noise'
import type { BlockReader, Vec3 } from '../world/grid'
import { LightVisibility } from './light-visibility'
import { lightSlots } from './light-variants'
import { daylightDimming, isFlame, lightPosition, pickLocalLights } from './local-lights'
import { aerialFogShader, makeFogUniforms } from './aerial-fog'

const VISIBLE_PARTICLE_SOURCES = 36
const FIRE_DETAIL_DISTANCE = 34
/** Point lights allocated up front; the graphics settings decide how many of them light surfaces. */
const LIGHT_CAPACITY = 32
const PARTICLES_PER_FIRE = 17
const MAX_PARTICLES = VISIBLE_PARTICLE_SOURCES * PARTICLES_PER_FIRE

export class FireEffects {
  private readonly geometry = new BufferGeometry()
  private readonly positions = new BufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3).setUsage(DynamicDrawUsage)
  private readonly shapes = new BufferAttribute(new Float32Array(MAX_PARTICLES * 4), 4).setUsage(DynamicDrawUsage)
  private readonly moteColors = new BufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3).setUsage(DynamicDrawUsage)
  private readonly clock = { value: 0 }
  private readonly pixelScale = { value: 540 }
  private sources: readonly FireSource[] = []
  private layoutDirty = true
  private lightLimit = 8
  private spreadLights = true
  /** Turn a wanted point-light slot count into one whose shaders are compiled; see `LightVariants`. */
  slotsFor: (wanted: number) => number = wanted => wanted
  private occluders?: BlockReader
  readonly lights = Array.from({ length: LIGHT_CAPACITY }, () => new PointLight(0xffffff, 0, 0, 1.45))
  private readonly activeLights: LightEmission[] = []
  readonly object = new Points(this.geometry, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock: this.clock, pixelScale: this.pixelScale },
    vertexShader: `
      ${aerialFogShader}
      uniform float clock;
      uniform float pixelScale;
      attribute vec4 shape;
      attribute vec3 moteColor;
      varying vec3 tint;
      varying float life;
      varying float variant;
      varying float seed;
      varying float fogTransmission;
      void main() {
        seed = shape.x;
        tint = moteColor;
        variant = shape.z;
        float smoke = float(variant == 1.0);
        float ember = float(variant == 2.0);
        float drift = float(variant == 3.0);
        float mist = float(variant == 4.0);
        float trail = float(variant == 5.0);
        life = fract(clock * mix(0.92 + seed * 0.46, 0.36, smoke) + seed);
        float torch = float(shape.w > 1.5);
        float scale = mix(1.0, 0.37, torch);
        float radius = mix(0.49, 0.28, min(1.0, shape.w)) * (1.0 - life * 0.72);
        vec2 sway = vec2(cos(shape.y), sin(shape.y)) * radius
          + (smoke * life * life + ember * life * 0.39) * vec2(0.53, 0.34);
        sway.x += life * sin(clock * 2.8 + seed * 12.0) * 0.13;
        float lift = life * (0.97 + smoke * 1.46 + ember * 0.94);
        if (drift > 0.0) {
          life = fract(clock * (0.24 + seed * 0.14) + seed);
          float angle = shape.y + life * 1.7;
          sway = vec2(cos(angle), sin(angle)) * (0.18 + life * 0.85);
          lift = 0.17 + life * 1.65;
        }
        if (mist > 0.0) {
          life = fract(clock * (0.25 + seed * 0.1) + seed);
          sway = vec2(cos(shape.y), sin(shape.y)) * (0.08 + life * (0.5 + seed * 0.44));
          lift = 0.12 + life * (1.45 + seed * 0.32);
        }
        if (trail > 0.0) {
          life = fract(clock * 0.43 + seed);
          vec2 heading = vec2(cos(shape.y), sin(shape.y));
          vec2 side = vec2(-heading.y, heading.x);
          sway = heading * (0.19 + life * 4.4) + side * (seed - 0.5) * (0.25 + life * 0.49);
          lift = 0.12 + sin(life * 3.14159) * (0.24 + seed * 0.28);
        }
        vec4 world = modelMatrix * vec4(position + vec3(sway.x, lift, sway.y) * scale, 1.0);
        vec4 view = viewMatrix * world;
        float size = (0.54 + seed * 0.21) * (1.0 - 0.64 * life);
        size = mix(size, 0.48 + 0.98 * life, smoke);
        size = mix(size, 0.055, ember);
        size = mix(size, 0.045 + seed * 0.045, drift);
        size = mix(size, 0.35 + life * 0.94, mist);
        size = mix(size, 0.12 + seed * 0.12, trail);
        fogTransmission = 1.0 - aerialFogOpacity(cameraPosition, world.xyz - cameraPosition);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(pixelScale * size * scale / max(0.12, -view.z), 1.0, 130.0);
      }
    `,
    fragmentShader: `
      varying vec3 tint;
      varying float life;
      varying float variant;
      varying float seed;
      varying float fogTransmission;
      void main() {
        vec2 uv = (gl_PointCoord - 0.5) * 2.0;
        uv.x *= 1.28;
        float edge = 1.0 - smoothstep(0.04, 1.0, length(uv));
        if (edge <= 0.01) discard;
        float decay = 1.0 - smoothstep(0.23, 1.0, life);
        float glow = edge * edge;
        vec3 color = mix(vec3(2.7, 1.33, 0.25), vec3(1.1, 0.13, 0.017), min(1.0, life * 1.3 + (1.0 - glow) * 0.28));
        float alpha = glow * decay * 0.87;
        if (variant == 1.0) {
          color = vec3(0.14, 0.123, 0.111) * (0.68 + seed * 0.62);
          alpha = edge * (0.2 + life * 0.24) * (1.0 - life) * 0.7;
        } else if (variant == 2.0) {
          color = vec3(2.8, 1.1, 0.25);
          alpha = edge * decay;
        } else if (variant == 3.0) {
          color = tint;
          alpha = glow * smoothstep(0.0, 0.14, life) * decay;
        } else if (variant == 4.0) {
          color = tint;
          alpha = edge * smoothstep(0.0, 0.25, life) * decay * (0.29 + seed * 0.12);
        } else if (variant == 5.0) {
          color = tint;
          alpha = glow * smoothstep(0.0, 0.08, life) * decay;
        }
        gl_FragColor = vec4(color, alpha * fogTransmission);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))

  constructor(fog = makeFogUniforms()) {
    Object.assign(this.object.material.uniforms, fog)
    this.geometry.setAttribute('position', this.positions)
    this.geometry.setAttribute('shape', this.shapes)
    this.geometry.setAttribute('moteColor', this.moteColors)
    this.geometry.setDrawRange(0, 0)
    this.object.frustumCulled = false
    this.object.visible = false
    this.object.renderOrder = 1
    for (const light of this.lights) light.visible = false
  }

  /** Spread point lights over areas (classic), or keep them nearest while the light field lights the open. */
  spreadOverAreas(spread: boolean) {
    if (spread === this.spreadLights) return
    this.spreadLights = spread
    this.layoutDirty = true
  }

  /** Number of point-light slots the scene currently shows; three.js compiles one shader variant per count. */
  get shownSlots() {
    return this.lights.filter(light => light.visible).length
  }

  /** Show `slots` point-light slots while `compile` runs, then restore the scene's own lights. */
  withSlots<T>(slots: number, compile: () => T) {
    const shown = this.lights.map(light => light.visible)
    for (const [index, light] of this.lights.entries()) light.visible = index < slots
    try {
      return compile()
    } finally {
      for (const [index, light] of this.lights.entries()) light.visible = shown[index]
    }
  }

  /** Lay the lights out again, e.g. once another slot count has finished compiling. */
  relayout() {
    this.layoutDirty = true
  }

  update(sources: readonly FireSource[]) {
    this.sources = sources
    this.layoutDirty = true
  }

  illuminationAt(eye: Vector3) {
    let strength = 0
    for (const light of this.lights) {
      if (!light.visible) continue
      const distance = light.position.distanceToSquared(eye)
      if (distance < light.distance ** 2) strength += .55 * light.intensity / Math.max(4, distance)
    }
    return strength
  }

  private layout(camera: PerspectiveCamera, focus: Vec3, fogFar: number, lightLimit: number) {
    // Budget lights by distance from the player. Screen clipping belongs to the GPU.
    const tangent = Math.tan(camera.fov * Math.PI / 360)
    const horizon = Math.min(fogFar, camera.far) * Math.hypot(1, tangent, tangent * camera.aspect)
    const visibility = this.occluders && new LightVisibility(this.occluders, focus)
    const [x, y, z] = visibility?.center ?? focus
    const candidates = []
    for (const source of this.sources) {
      const location = lightPosition(source)
      const distance = (location[0] - x) ** 2 + (location[1] - y) ** 2 + (location[2] - z) ** 2
      const lightsTerrain = distance < (horizon + source.light.reach) ** 2
      const particles = (isFlame(source.kind) || Boolean(source.light.particles)) && distance < FIRE_DETAIL_DISTANCE ** 2
      if (lightsTerrain || particles) candidates.push({ ...source, location, distance, lightsTerrain, particles })
    }
    candidates.sort((a, b) => a.distance - b.distance)

    const sources = candidates.filter(source => source.particles).slice(0, VISIBLE_PARTICLE_SOURCES)
    let cursor = 0
    for (let index = sources.length - 1; index >= 0; index--) {
      const { cell: [x, y, z], kind: sourceKind, flame, light } = sources[index]
      const torch = sourceKind === 'torch'
      const campfire = sourceKind === 'campfire'
      const drift = light.particles
      const trail = drift?.motion === 'trail' ? drift : undefined
      const driftKind = trail ? 5 : drift?.motion === 'mist' ? 4 : 3
      const count = trail ? 15 : drift ? 8 : torch ? 7 : PARTICLES_PER_FIRE
      for (let particle = count - 1; particle >= 0; particle--) {
        const kind = drift ? driftKind : torch ? (particle >= 5 ? 2 : 0) : particle >= 14 ? 1 : particle >= 11 ? 2 : 0
        const seed = hashAt(x, y * 31 + particle, z, 921)
        const angle = trail?.heading ?? hashAt(x, y * 31 + particle, z, 631) * Math.PI * 2
        const height = drift ? light.height : torch ? .71 : campfire ? .20 : .74
        this.positions.setXYZ(cursor, x + (flame?.[0] ?? .5), y + (flame?.[1] ?? height) + (kind === 1 ? .59 : 0),
          z + (flame?.[2] ?? .5))
        this.shapes.setXYZW(cursor, seed, angle, kind, torch ? 2 : Number(campfire))
        if (drift) this.moteColors.setXYZ(cursor, ...drift.color)
        cursor++
      }
    }
    this.geometry.setDrawRange(0, cursor)
    this.positions.needsUpdate = this.shapes.needsUpdate = this.moteColors.needsUpdate = cursor > 0
    this.object.visible = cursor > 0
    const selected = pickLocalLights(candidates.filter(source => source.lightsTerrain), Math.min(LIGHT_CAPACITY, lightLimit),
      ({ cell, location, light }) => !visibility || visibility.illuminates(cell, location, light.reach), this.spreadLights)
    const slots = this.slotsFor(lightSlots(selected.length))
    selected.length = Math.min(selected.length, slots)
    this.activeLights.length = selected.length
    for (const [index, light] of this.lights.entries()) {
      const source = selected[index]
      light.visible = index < slots
      if (source) {
        const { light: profile, location } = source
        this.activeLights[index] = profile
        light.position.set(...location)
        light.distance = profile.reach
        light.color.setHex(profile.color)
      } else {
        light.intensity = 0
        light.distance = 0
      }
    }
  }

  /** Lay out flames and point lights and animate their flicker; `daylight` (0–1) dims the lamps against the sun. */
  animate(now: number, pixelScale: number, camera: PerspectiveCamera, fogFar: number,
    lightLimit: number, occluders?: BlockReader, focus: Vec3 = camera.position.toArray(), wind = 0, daylight = 0) {
    if (this.layoutDirty || this.lightLimit !== lightLimit || this.occluders !== occluders) {
      this.layoutDirty = false
      this.lightLimit = lightLimit
      this.occluders = occluders
      this.layout(camera, focus, fogFar, lightLimit)
    }
    this.clock.value = now
    this.pixelScale.value = pixelScale
    for (const [index, profile] of this.activeLights.entries()) {
      const flicker = profile.flicker ? 1 + Math.sin(now * 14 + index) * .16 + Math.sin(now * 7.3) * .11 : 1
      this.lights[index].intensity = profile.power * flicker * (1 + wind * (profile.windGain ?? 0)) * daylightDimming(daylight)
    }
  }
}
