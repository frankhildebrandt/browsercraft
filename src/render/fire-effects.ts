import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Frustum, Matrix4, PointLight, Points, ShaderMaterial, Sphere } from 'three'
import type { PerspectiveCamera } from 'three'
import type { FireSource } from '../game/fire'
import { hashAt } from '../world/noise'
import { lightProfile, pickLocalLights } from './local-lights'

const VISIBLE_FIRES = 36
const FIRE_DETAIL_DISTANCE = 34
const MAX_LIGHTS = 8
const PARTICLES_PER_FIRE = 17
const MAX_PARTICLES = VISIBLE_FIRES * PARTICLES_PER_FIRE

export class FireEffects {
  private readonly geometry = new BufferGeometry()
  private readonly positions = new BufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3).setUsage(DynamicDrawUsage)
  private readonly shapes = new BufferAttribute(new Float32Array(MAX_PARTICLES * 4), 4).setUsage(DynamicDrawUsage)
  private readonly clock = { value: 0 }
  private readonly pixelScale = { value: 540 }
  private readonly fogNear = { value: 43 }
  private readonly fogFar = { value: 74 }
  private readonly projection = new Matrix4()
  private readonly frustum = new Frustum()
  private readonly bounds = new Sphere()
  private sources: readonly FireSource[] = []
  private layoutDirty = true
  private detailed = true
  readonly lights = Array.from({ length: MAX_LIGHTS }, () => new PointLight(0xffffff, 0, 0, 1.45))
  private readonly activeLights: FireSource['kind'][] = []
  readonly object = new Points(this.geometry, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock: this.clock, pixelScale: this.pixelScale, fogNear: this.fogNear, fogFar: this.fogFar },
    vertexShader: `
      uniform float clock;
      uniform float pixelScale;
      attribute vec4 shape;
      varying float life;
      varying float variant;
      varying float seed;
      varying float depth;
      void main() {
        seed = shape.x;
        variant = shape.z;
        float smoke = float(variant == 1.0);
        float ember = float(variant == 2.0);
        life = fract(clock * mix(0.92 + seed * 0.46, 0.36, smoke) + seed);
        float torch = float(shape.w > 1.5);
        float scale = mix(1.0, 0.37, torch);
        float radius = mix(0.49, 0.28, min(1.0, shape.w)) * (1.0 - life * 0.72);
        vec2 sway = vec2(cos(shape.y), sin(shape.y)) * radius
          + (smoke * life * life + ember * life * 0.39) * vec2(0.53, 0.34);
        sway.x += life * sin(clock * 2.8 + seed * 12.0) * 0.13;
        float lift = life * (0.97 + smoke * 1.46 + ember * 0.94);
        vec4 view = modelViewMatrix * vec4(position + vec3(sway.x, lift, sway.y) * scale, 1.0);
        float size = (0.54 + seed * 0.21) * (1.0 - 0.64 * life);
        size = mix(size, 0.48 + 0.98 * life, smoke);
        size = mix(size, 0.055, ember);
        depth = -view.z;
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(pixelScale * size * scale / max(0.12, -view.z), 1.0, 130.0);
      }
    `,
    fragmentShader: `
      uniform float fogNear;
      uniform float fogFar;
      varying float life;
      varying float variant;
      varying float seed;
      varying float depth;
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
        }
        float mist = smoothstep(fogNear, fogFar, depth);
        alpha *= 1.0 - mist;
        gl_FragColor = vec4(color, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))

  constructor() {
    this.geometry.setAttribute('position', this.positions)
    this.geometry.setAttribute('shape', this.shapes)
    this.geometry.setDrawRange(0, 0)
    this.object.frustumCulled = false
    this.object.visible = false
    this.object.renderOrder = 1
    for (const light of this.lights) light.visible = false
  }

  update(sources: readonly FireSource[]) {
    this.sources = sources
    this.layoutDirty = true
  }

  private layout(camera: PerspectiveCamera, fogFar: number, detailed: boolean) {
    this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const view = camera.matrixWorldInverse.elements
    const candidates = this.sources.map(source => {
      const [x, y, z] = source.cell
      const height = source.height ?? lightProfile[source.kind].height
      const point = this.bounds.center.set(x + .5, y + height, z + .5)
      const depth = -(view[2] * point.x + view[6] * point.y + view[10] * point.z + view[14])
      const distance = point.distanceToSquared(camera.position)
      this.bounds.radius = lightProfile[source.kind].reach
      const lightsTerrain = depth - this.bounds.radius < fogFar && this.frustum.intersectsSphere(this.bounds)
      this.bounds.radius = 2
      const particles = source.kind !== 'glow' && distance < FIRE_DETAIL_DISTANCE ** 2 && this.frustum.intersectsSphere(this.bounds)
      return { ...source, height, distance, lightsTerrain, particles }
    }).filter(source => source.particles || source.lightsTerrain).sort((a, b) => a.distance - b.distance)

    const fires = candidates.filter(source => source.particles).slice(0, VISIBLE_FIRES)
    let cursor = 0
    for (let index = fires.length - 1; index >= 0; index--) {
      const { cell: [x, y, z], kind: sourceKind } = fires[index]
      const torch = sourceKind === 'torch'
      const campfire = sourceKind === 'campfire'
      for (let particle = (torch ? 7 : PARTICLES_PER_FIRE) - 1; particle >= 0; particle--) {
        const kind = torch ? (particle >= 5 ? 2 : 0) : particle >= 14 ? 1 : particle >= 11 ? 2 : 0
        const seed = hashAt(x, y * 31 + particle, z, 921)
        const angle = hashAt(x, y * 31 + particle, z, 631) * Math.PI * 2
        const height = torch ? .71 : campfire ? .20 : .74
        this.positions.setXYZ(cursor, x + .5, y + height + (kind === 1 ? .59 : 0), z + .5)
        this.shapes.setXYZW(cursor, seed, angle, kind, torch ? 2 : Number(campfire))
        cursor++
      }
    }
    this.geometry.setDrawRange(0, cursor)
    this.positions.needsUpdate = this.shapes.needsUpdate = cursor > 0
    this.object.visible = cursor > 0
    const selected = pickLocalLights(candidates.filter(source => source.lightsTerrain), detailed ? MAX_LIGHTS : 4)
    const slots = Math.ceil(selected.length / 4) * 4
    this.activeLights.length = selected.length
    for (const [index, light] of this.lights.entries()) {
      const source = selected[index]
      light.visible = index < slots
      if (source) {
        const { cell: [x, y, z], kind, height } = source
        const profile = lightProfile[kind]
        this.activeLights[index] = kind
        light.position.set(x + .5, y + height, z + .5)
        light.distance = profile.reach
        light.color.setHex(profile.color)
      } else {
        light.intensity = 0
      }
    }
  }

  animate(now: number, pixelScale: number, camera: PerspectiveCamera, fogNear: number, fogFar: number, detailed: boolean) {
    if (this.layoutDirty || this.detailed !== detailed) {
      this.layoutDirty = false
      this.detailed = detailed
      this.layout(camera, fogFar, detailed)
    }
    this.clock.value = now
    this.pixelScale.value = pixelScale
    this.fogNear.value = fogNear
    this.fogFar.value = Math.max(fogNear + .01, fogFar)
    for (const [index, kind] of this.activeLights.entries()) {
      const flicker = kind === 'glow' ? 1 : 1 + Math.sin(now * 14 + index) * .16 + Math.sin(now * 7.3) * .11
      this.lights[index].intensity = lightProfile[kind].power * flicker
    }
  }
}
