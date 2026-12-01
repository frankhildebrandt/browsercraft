import { BufferAttribute, BufferGeometry, DynamicDrawUsage, PointLight, Points, ShaderMaterial } from 'three'
import type { PerspectiveCamera, Vector3 } from 'three'
import type { FireSource } from '../game/fire'
import { hashAt } from '../world/noise'
import type { BlockReader, Vec3 } from '../world/grid'
import { LightSlots, litRank } from './light-slots'
import { LightVisibility } from './light-visibility'
import { LIGHT_CAPACITY, daylightDimming, isFlame, lightPosition, pickLocalLights } from './local-lights'
import { aerialFogShader, makeFogUniforms } from './aerial-fog'
import { FLARE_COLOR, FLARE_POWER, FLARE_REACH, flareLevel } from './blast-flare'

const VISIBLE_PARTICLE_SOURCES = 36
const FIRE_DETAIL_DISTANCE = 34

/** Point-light slots shown for a light budget: always the full budget, so the shader variant never changes. */
const lightSlots = (lightLimit: number) => Math.max(0, Math.min(LIGHT_CAPACITY, lightLimit))

/** A light source in the point-light budget, with a stable key and its own flicker phase. */
type Lamp = FireSource & { key: string; location: Vec3; phase: number }
const lampKey = ({ cell, kind }: FireSource) => `${cell.join(',')}:${kind}`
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
  private viewRefresh = false
  private lastCenter: Vec3 = [NaN, NaN, NaN]
  private horizon = 0
  private layoutDirty = true
  private lightLimit = 8
  private spreadLights = true
  private occluders?: BlockReader
  readonly lights = Array.from({ length: LIGHT_CAPACITY }, () => new PointLight(0xffffff, 0, 0, 1.45))
  /** Point-light slots with their lamps and fades; `weights` lets the terrain shader hand over to the light field. */
  readonly slots = new LightSlots<Lamp>(LIGHT_CAPACITY)
  private lastAnimation?: number
  private flash?: { location: Vec3; start?: number }
  private laidOut = false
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

  /**
   * Show `lightLimit` point-light slots from now on, lit or not. three.js compiles one shader variant per point-light
   * count, so a fixed count compiles once with the graphics settings instead of stalling whenever lamps come and go.
   * Unlit slots cost almost nothing, since the shaders skip lights without contribution.
   */
  reserve(lightLimit: number) {
    const slots = lightSlots(lightLimit)
    for (const [index, light] of this.lights.entries()) light.visible = index < slots
    this.layoutDirty = true
  }

  /** Flash the light of a blast at `location`; it briefly borrows the last point-light slot of the budget. */
  flare(location: Vec3) {
    this.flash = { location }
  }

  update(sources: readonly FireSource[]) {
    this.sources = sources
    this.layoutDirty = true
  }

  /** Recheck a moving camera at the normal light refresh cadence. */
  refreshView() { this.viewRefresh = true }

  illuminationAt(eye: Vector3) {
    let strength = 0
    for (const light of this.lights) {
      if (!light.visible) continue
      const distance = light.position.distanceToSquared(eye)
      if (distance < light.distance ** 2) strength += .55 * light.intensity / Math.max(4, distance)
    }
    return strength
  }

  private layout(focus: Vec3, horizon: number, lightLimit: number, snap: boolean) {
    // Budget lights by distance from the player. Screen clipping belongs to the GPU.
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
    const lamps = candidates.filter(source => source.lightsTerrain)
      .map(source => ({ ...source, key: lampKey(source), phase: hashAt(...source.cell, 347) * Math.PI * 2 }))
      .map(lamp => ({ lamp, rank: litRank(this.slots, lamp.key, lamp.distance) }))
      .sort((a, b) => a.rank - b.rank).map(({ lamp }) => lamp)
    const selected = pickLocalLights(lamps, Math.min(LIGHT_CAPACITY, lightLimit),
      ({ cell, location, light }) => !visibility || visibility.illuminates(cell, location, light.reach), this.spreadLights)
    const slots = lightSlots(lightLimit)
    this.slots.assign(selected, slots, snap)
    for (const [index, light] of this.lights.entries()) light.visible = index < slots
  }

  /** Lay out flames and point lights and animate their flicker; `daylight` (0–1) dims the lamps against the sun. */
  animate(now: number, pixelScale: number, camera: PerspectiveCamera, fogFar: number,
    lightLimit: number, occluders?: BlockReader, focus: Vec3 = camera.position.toArray(), wind = 0, daylight = 0) {
    const elapsed = this.lastAnimation === undefined ? 0 : Math.max(0, now - this.lastAnimation)
    this.lastAnimation = now
    const changed = this.layoutDirty || this.lightLimit !== lightLimit || this.occluders !== occluders
    if (changed || this.viewRefresh) {
      const tangent = Math.tan(camera.fov * Math.PI / 360)
      const horizon = Math.min(fogFar, camera.far) * Math.hypot(1, tangent, tangent * camera.aspect)
      const center = occluders ? focus.map(Math.floor) as Vec3 : focus
      const moved = center.some((value, axis) => value !== this.lastCenter[axis])
      if (changed || moved || horizon !== this.horizon) {
        this.lastCenter = [...center]
        this.horizon = horizon
        // A new budget, like the very first layout, takes effect at once; lamps coming and going within one fade.
        const snap = this.lightLimit !== lightLimit || !this.laidOut
        this.layoutDirty = false
        this.laidOut = true
        this.lightLimit = lightLimit
        this.occluders = occluders
        this.layout(focus, horizon, lightLimit, snap)
      }
      this.viewRefresh = false
    }
    this.slots.fade(elapsed)
    this.clock.value = now
    this.pixelScale.value = pixelScale
    for (const [index, light] of this.lights.entries()) this.shine(light, this.slots.at(index), now, wind, daylight)
    this.shineFlare(now)
  }

  /** Override the last visible light slot with the fading flash of a blast, handing its terrain weight to it. */
  private shineFlare(now: number) {
    const flash = this.flash
    if (!flash) return
    flash.start ??= now
    const level = flareLevel(now - flash.start)
    if (!level) {
      this.flash = undefined
      return
    }
    let index = this.lights.length - 1
    while (index >= 0 && !this.lights[index].visible) index--
    if (index < 0) return
    const light = this.lights[index]
    light.position.set(...flash.location)
    light.color.setHex(FLARE_COLOR)
    light.distance = FLARE_REACH
    light.intensity = FLARE_POWER * level
    this.slots.weights[index] = 1
  }

  /** Place, color and flicker one point light for its lamp, scaled by the lamp's fade; a dark slot lights nothing. */
  private shine(light: PointLight, slot: { source: Lamp; weight: number } | undefined, now: number, wind: number,
    daylight: number) {
    if (!slot) {
      light.intensity = light.distance = 0
      return
    }
    const { source: { light: profile, location, phase }, weight } = slot
    light.position.set(...location)
    light.distance = profile.reach
    light.color.setHex(profile.color)
    const flicker = profile.flicker ? 1 + Math.sin(now * 14 + phase) * .16 + Math.sin(now * 7.3 + phase) * .11 : 1
    light.intensity = profile.power * flicker * (1 + wind * (profile.windGain ?? 0)) * daylightDimming(daylight) * weight
  }
}
