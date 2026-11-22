import { BufferAttribute, BufferGeometry, DynamicDrawUsage, PointLight, Points, ShaderMaterial } from 'three'
import type { FireSource } from '../game/fire'
import { hashAt } from '../world/noise'

const VISIBLE_FIRES = 36
const PARTICLES_PER_FIRE = 17
const MAX_PARTICLES = VISIBLE_FIRES * PARTICLES_PER_FIRE

export class FireEffects {
  private readonly geometry = new BufferGeometry()
  private readonly positions = new BufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3).setUsage(DynamicDrawUsage)
  private readonly shapes = new BufferAttribute(new Float32Array(MAX_PARTICLES * 4), 4).setUsage(DynamicDrawUsage)
  private readonly clock = { value: 0 }
  private readonly pixelScale = { value: 540 }
  readonly light = new PointLight(0xff933e, 0, 9, 2)
  readonly object = new Points(this.geometry, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock: this.clock, pixelScale: this.pixelScale },
    vertexShader: `
      uniform float clock;
      uniform float pixelScale;
      attribute vec4 shape;
      varying float life;
      varying float variant;
      varying float seed;
      void main() {
        seed = shape.x;
        variant = shape.z;
        float smoke = float(variant == 1.0);
        float ember = float(variant == 2.0);
        life = fract(clock * mix(0.92 + seed * 0.46, 0.36, smoke) + seed);
        float radius = mix(0.49, 0.28, shape.w) * (1.0 - life * 0.72);
        vec2 sway = vec2(cos(shape.y), sin(shape.y)) * radius
          + (smoke * life * life + ember * life * 0.39) * vec2(0.53, 0.34);
        sway.x += life * sin(clock * 2.8 + seed * 12.0) * 0.13;
        float lift = life * (0.97 + smoke * 1.46 + ember * 0.94);
        vec4 view = modelViewMatrix * vec4(position + vec3(sway.x, lift, sway.y), 1.0);
        float size = (0.54 + seed * 0.21) * (1.0 - 0.64 * life);
        size = mix(size, 0.48 + 0.98 * life, smoke);
        size = mix(size, 0.055, ember);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(pixelScale * size / max(0.12, -view.z), 1.0, 130.0);
      }
    `,
    fragmentShader: `
      varying float life;
      varying float variant;
      varying float seed;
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
  }

  update(sources: readonly FireSource[]) {
    const count = Math.min(VISIBLE_FIRES, sources.length)
    let cursor = 0
    for (let index = count - 1; index >= 0; index--) {
      const { cell: [x, y, z], campfire } = sources[index]
      for (let particle = PARTICLES_PER_FIRE - 1; particle >= 0; particle--) {
        const kind = particle >= 14 ? 1 : particle >= 11 ? 2 : 0
        const seed = hashAt(x, y * 31 + particle, z, 921)
        const angle = hashAt(x, y * 31 + particle, z, 631) * Math.PI * 2
        const height = campfire ? .20 : .74
        this.positions.setXYZ(cursor, x + .5, y + height + (kind === 1 ? .59 : 0), z + .5)
        this.shapes.setXYZW(cursor, seed, angle, kind, Number(campfire))
        cursor++
      }
    }
    this.geometry.setDrawRange(0, cursor)
    this.positions.needsUpdate = this.shapes.needsUpdate = count > 0
    this.object.visible = count > 0
    if (count > 0) {
      const { cell: [x, y, z], campfire } = sources[0]
      this.light.position.set(x + .5, y + (campfire ? .53 : 1.38), z + .5)
    } else this.light.intensity = 0
  }

  animate(now: number, pixelScale: number) {
    this.clock.value = now
    this.pixelScale.value = pixelScale
    if (this.object.visible) this.light.intensity = 10.5 + Math.sin(now * 14) * 1.7 + Math.sin(now * 7.3) * 1.2
  }
}
