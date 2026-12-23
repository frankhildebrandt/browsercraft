import { FireMotes } from 'slop3.js/geometry/fire-motes'
import { EmitterList } from 'slop3.js/lighting/emitters'
import { fireColorGlsl, fireParticleGlsl } from 'slop3.js/webgl/fire-particles'
import { LightSlots, litRank } from 'slop3.js/lighting/slots'
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, PointLight, Points, ShaderMaterial } from 'three'
import type { PerspectiveCamera, Vector3 } from 'three'
import type { FireSource } from '../game/fire'
import { hashAt } from '../world/noise'
import type { BlockReader, Vec3 } from '../world/grid'
import { LightVisibility } from './light-visibility'
import { LIGHT_CAPACITY, daylightDimming, isFlame, lightPosition, pickLocalLights } from './local-lights'
import { aerialFogShader, makeFogUniforms } from './aerial-fog'
import { blastFlash, flareLevel } from './blast-flare'
import type { Flash } from './blast-flare'

const VISIBLE_PARTICLE_SOURCES = 36
const FIRE_DETAIL_DISTANCE = 34

/** Point-light slots shown for a light budget: always the full budget, so the shader variant never changes. */
const lightSlots = (lightLimit: number) => Math.max(0, Math.min(LIGHT_CAPACITY, lightLimit))

/** A light source in the point-light budget, with a stable key and its own flicker phase. */
type Lamp = FireSource & { key: string; location: Vec3; phase: number; reach: number; particles: boolean }
const lampKey = ({ cell, kind }: FireSource) => `${cell.join(',')}:${kind}`

function lamp(source: FireSource): Lamp {
  return {
    ...source, key: lampKey(source), location: lightPosition(source), phase: hashAt(...source.cell, 347) * Math.PI * 2,
    reach: source.light.reach, particles: isFlame(source.kind) || Boolean(source.light.particles),
  }
}

export class FireEffects {
  private readonly geometry = new BufferGeometry()
  private readonly emitters = new EmitterList<Lamp>(FIRE_DETAIL_DISTANCE, VISIBLE_PARTICLE_SOURCES)
  private readonly motes = new FireMotes(VISIBLE_PARTICLE_SOURCES, hashAt)
  private readonly positions = new BufferAttribute(this.motes.positions, 3).setUsage(DynamicDrawUsage)
  private readonly shapes = new BufferAttribute(this.motes.shapes, 4).setUsage(DynamicDrawUsage)
  private readonly moteColors = new BufferAttribute(this.motes.colors, 3).setUsage(DynamicDrawUsage)
  private readonly clock = { value: 0 }
  private readonly pixelScale = { value: 540 }
  private sources: Lamp[] = []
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
  private flash?: { location: Vec3; start?: number } & Flash
  private laidOut = false
  readonly object = new Points(this.geometry, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock: this.clock, pixelScale: this.pixelScale },
    vertexShader: `
      ${aerialFogShader}
      ${fireParticleGlsl}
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
        float radius = mix(0.49, 0.28, min(1.0, shape.w));
        S3FireParticle particle = s3FireParticle(seed, shape.y, variant, radius, clock);
        life = particle.life;
        float scale = mix(1.0, 0.37, float(shape.w > 1.5));
        vec4 world = modelMatrix * vec4(position + particle.offset * scale, 1.0);
        vec4 view = viewMatrix * world;
        fogTransmission = 1.0 - aerialFogOpacity(cameraPosition, world.xyz - cameraPosition);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(pixelScale * particle.size * scale / max(0.12, -view.z), 1.0, 130.0);
      }
    `,
    fragmentShader: `
      ${fireColorGlsl}
      varying vec3 tint;
      varying float life;
      varying float variant;
      varying float seed;
      varying float fogTransmission;
      void main() {
        vec4 particle = s3FireColor(gl_PointCoord, life, variant, seed, tint);
        if (particle.a <= 0.0) discard;
        gl_FragColor = vec4(particle.rgb, particle.a * fogTransmission);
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

  /**
   * Flash a light at `location`, that of a blast unless told otherwise; it briefly borrows the last point-light slot
   * of the budget. A weaker flash does not outshine a stronger one that is still bright.
   */
  flare(location: Vec3, flash: Flash = blastFlash) {
    const { start, power = 0 } = this.flash ?? {}
    const level = this.flash ? power * (start === undefined ? 1 : flareLevel(this.clock.value - start)) : 0
    if (flash.power >= level) this.flash = { location, ...flash }
  }

  update(sources: readonly FireSource[]) {
    this.sources = sources.map(lamp)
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
    this.emitters.select(this.sources, visibility?.center ?? focus, horizon,
      (source, squared) => litRank(this.slots, source.key, squared))
    this.layoutMotes(this.emitters.particles)
    const selected = pickLocalLights(this.emitters.lights, Math.min(LIGHT_CAPACITY, lightLimit),
      ({ cell, location, light }) => !visibility || visibility.illuminates(cell, location, light.reach), this.spreadLights)
    const slots = lightSlots(lightLimit)
    this.slots.assign(selected, slots, snap)
    for (const [index, light] of this.lights.entries()) light.visible = index < slots
  }

  private layoutMotes(sources: readonly Lamp[]) {
    const { motes } = this
    motes.clear()
    for (let i = sources.length - 1; i >= 0; i--) {
      const { cell, kind, flame, light } = sources[i]
      const style = kind === 'torch' || kind === 'campfire' ? kind : 'fire'
      const drift = light.particles && { ...light.particles, height: light.height }
      motes.add(cell, style, flame, drift)
    }
    this.geometry.setDrawRange(0, motes.count)
    this.positions.needsUpdate = this.shapes.needsUpdate = this.moteColors.needsUpdate = motes.count > 0
    this.object.visible = motes.count > 0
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
    light.color.setHex(flash.color)
    light.distance = flash.reach
    light.intensity = flash.power * level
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
