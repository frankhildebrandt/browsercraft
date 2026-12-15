import { scatterPatches } from 'slop3.js/voxel/scatter'
import { Vector2 } from 'three'
import type { Material } from 'three'
import { swarmCellsGlsl, fireflyPulseGlsl, fireflyMotionGlsl } from 'slop3.js/webgl/firefly-motion'
import { fireflyGlowGlsl, fireflyLightGlsl } from 'slop3.js/webgl/firefly-light'
import { hashAt } from '../world/noise'
import type { MistFloor } from './mist-floor'

const PATCH_SIZE = 7
const lanes = [12, 37, 53] as const
const GRID = 8
const MEMBERS = 12
export const FIREFLY_CAPACITY = GRID ** 2 * MEMBERS
export const FIREFLY_RANGE = 16

const swarm = /* glsl */ `
  uniform float fireflyClock;
  ${swarmCellsGlsl}
  ${fireflyPulseGlsl}
`

export const fireflyMotion = swarm + fireflyMotionGlsl

const fireflyLighting = /* glsl */ `
  ${swarm}
  ${fireflyGlowGlsl}
  ${fireflyLightGlsl}
  uniform vec2 fireflyOrigin;
  uniform float fireflyGlowStrength;

  vec3 sampleFireflyLighting(sampler2D habitat, vec3 position, vec3 normal) {
    return s3FireflyLight(habitat, position, normal, cameraPosition, vec2(${FIREFLY_RANGE}.0, 11.5),
      fireflyOrigin, ${GRID}, ${PATCH_SIZE}.0, fireflyClock, fireflyGlowStrength);
  }
`

/** Share one seeded patch layout between the particles and local illumination. */
export class FireflyClusters {
  readonly uniforms = {
    fireflyOrigin: { value: new Vector2() },
    fireflyClock: { value: 0 },
    fireflyGlowStrength: { value: 0 },
  }
  private populated = false

  constructor(private readonly floor: MistFloor) {}

  rebuild(x: number, z: number, seed: number) {
    const { size, data } = this.floor
    const patches = scatterPatches({ size, data, x, z }, {
      grid: GRID, spacing: PATCH_SIZE, jitter: .42, lift: .72, offsets,
      random: (cx, cz, lane) => hashAt(cx, lanes[lane], cz, seed),
      chance: habitat => habitat === 1 ? .87 : habitat === .25 ? .13 : 0,
    })
    this.uniforms.fireflyOrigin.value.set(patches.x, patches.z)
    this.populated = patches.active > 0
  }

  animate(clock: number, strength: number) {
    this.uniforms.fireflyClock.value = clock
    this.uniforms.fireflyGlowStrength.value = this.populated ? strength : 0
  }

  /** Apply the glow to a material that already samples the shared mist floor. */
  apply(material: Material) {
    const previous = material.onBeforeCompile
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      Object.assign(shader.uniforms, this.uniforms)
      const varying = 'varying vec3 fireflySurface;\n'
      shader.vertexShader = varying + shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        fireflySurface = (modelMatrix * vec4(transformed, 1.0)).xyz;
      `)
      shader.fragmentShader = varying + fireflyLighting +
        shader.fragmentShader.replace('#include <lights_fragment_end>', `
          #include <lights_fragment_end>
          reflectedLight.indirectDiffuse += diffuseColor.rgb
            * sampleFireflyLighting(groundMistFloor, fireflySurface, inverseTransformDirection(normal, viewMatrix));
        `)
    }
  }
}

const offsets = [[0, 0], [-1.65, 0], [1.65, 0], [0, -1.65], [0, 1.65], [-1.2, -1.2],
  [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]] as const

export const fireflyParticles = (size: number) => `
  if (ambient && fireflies) {
    int patchIndex = gl_InstanceID % ${GRID ** 2};
    int member = gl_InstanceID / ${GRID ** 2};
    ivec2 cell = ivec2(patchIndex % ${GRID}, patchIndex / ${GRID});
    vec4 swarm = s3SwarmCell(fireflyHabitat, cell, ${GRID});
    if (swarm.w == 0.0 || member >= (swarm.w > .6 ? 10 : 4)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    world.xz = s3FireflyOrbit(swarm, offset, clock);
    vec2 habitatUV = (floor(world.xz) - origin + .5) / ${size}.0;
    vec2 ground = texture2D(fireflyHabitat, habitatUV).rg;
    float top = texture2D(roof, habitatUV).r;
    world.y = s3FireflyHeight(offset, ground, top, clock);
    relative = world - cameraPosition;
    ceiling = ground.x;
    life = s3FireflyLife(offset, ground.g, world.y - swarm.y, s3FireflyPulse(swarm.xz, fireflyClock), clock);
    if (any(lessThan(habitatUV, vec2(0.0))) || any(greaterThanEqual(habitatUV, vec2(1.0)))) life = 0.0;
  }
`
