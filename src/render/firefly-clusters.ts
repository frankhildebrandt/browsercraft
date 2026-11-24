import { Vector2 } from 'three'
import type { Material } from 'three'
import { hashAt } from '../world/noise'
import type { MistFloor } from './mist-floor'

const PATCH_SIZE = 7
const GRID = 8
const MEMBERS = 12
export const FIREFLY_CAPACITY = GRID ** 2 * MEMBERS
export const FIREFLY_RANGE = 16

export const fireflyPatchSampling = (size: number) => `
  uniform vec2 fireflyOrigin;
  uniform float fireflyClock;

  vec4 fireflyPatch(sampler2D habitat, vec2 cell) {
    vec2 tile = cell - fireflyOrigin;
    if (any(lessThan(tile, vec2(0.0))) || any(greaterThanEqual(tile, vec2(${GRID}.0)))) return vec4(0.0);
    int index = (int(tile.y) * ${GRID} + int(tile.x)) * 2;
    vec2 xy = texelFetch(habitat, ivec2(index % ${size}, index / ${size}), 0).ba;
    int nextIndex = index + 1;
    vec2 zw = texelFetch(habitat, ivec2(nextIndex % ${size}, nextIndex / ${size}), 0).ba;
    return vec4(xy, zw);
  }

  float fireflyPulse(vec2 root) {
    return .62 + .18 * sin(fireflyClock * 2.36 + dot(root, vec2(.63, .94)))
      + .20 * sin(fireflyClock * 3.81 + dot(root, vec2(.82, -.51)));
  }

  float fireflyFade(vec3 point) {
    vec3 delta = abs(point - cameraPosition);
    float edge = max(max(delta.x, delta.z) / ${FIREFLY_RANGE}.0, delta.y / 11.5);
    return 1.0 - smoothstep(.57, 1.0, edge);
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
    const { size, data: terrain } = this.floor
    const startX = Math.floor(x / PATCH_SIZE), startZ = Math.floor(z / PATCH_SIZE)
    const habitatIndex = (px: number, pz: number) => {
      const ix = Math.floor(px) - x, iz = Math.floor(pz) - z
      return ix < 0 || iz < 0 || ix >= size || iz >= size ? -1 : (ix + iz * size) * 4
    }
    this.uniforms.fireflyOrigin.value.set(startX, startZ)
    this.populated = false
    for (let row = 0; row < GRID; row++) {
      for (let col = 0; col < GRID; col++) {
        const cx = startX + col, cz = startZ + row
        const rootX = (cx + .29 + .42 * hashAt(cx, 12, cz, seed)) * PATCH_SIZE
        const rootZ = (cz + .29 + .42 * hashAt(cx, 37, cz, seed)) * PATCH_SIZE
        let bestX = rootX, bestZ = rootZ, floor = 0, habitat = 0
        for (const [dx, dz] of offsets) {
          const px = rootX + dx, pz = rootZ + dz
          const index = habitatIndex(px, pz)
          if (index < 0) continue
          const quality = terrain[index + 1]
          if (quality <= habitat) continue
          bestX = px
          bestZ = pz
          floor = terrain[index]
          habitat = quality
          if (habitat === 1) break
        }
        const chance = habitat === 1 ? .87 : habitat === .25 ? .13 : 0
        const active = hashAt(cx, 53, cz, seed) < chance
        // Keep channels R and G available for ground height and habitat.
        const index = (row * GRID + col) * 8
        terrain[index + 2] = bestX
        terrain[index + 3] = floor + .72
        terrain[index + 6] = bestZ
        terrain[index + 7] = active ? habitat : 0
        this.populated ||= active
      }
    }
  }

  animate(clock: number, strength: number) {
    this.uniforms.fireflyClock.value = clock
    this.uniforms.fireflyGlowStrength.value = this.populated ? strength : 0
  }

  apply(material: Material, sharesMistTexture = true) {
    const previous = material.onBeforeCompile
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      Object.assign(shader.uniforms, this.uniforms)
      if (!sharesMistTexture) shader.uniforms.groundMistFloor = { value: this.floor.texture }
      const varying = 'varying vec3 fireflySurface;\n'
      shader.vertexShader = varying + shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        fireflySurface = (modelMatrix * vec4(transformed, 1.0)).xyz;
      `)
      const sampler = sharesMistTexture ? '' : 'uniform sampler2D groundMistFloor;\n'
      shader.fragmentShader = varying + sampler + fireflyPatchSampling(this.floor.size) + fireflyLighting +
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
    vec2 cell = fireflyOrigin + vec2(float(patchIndex % ${GRID}), float(patchIndex / ${GRID}));
    vec4 swarm = fireflyPatch(fireflyHabitat, cell);
    if (swarm.w == 0.0 || member >= (swarm.w > .6 ? 10 : 4)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float canopy = step(.6, swarm.w);
    float angle = offset.y * 301.7 + clock * (.34 + offset.x * .43);
    float radius = (.22 + sqrt(offset.z) * 1.19) * mix(.68, 1.0, canopy);
    world.xz = swarm.xz + vec2(cos(angle), sin(angle)) * radius;
    vec2 habitatUV = (floor(world.xz) - origin + .5) / ${size}.0;
    vec2 ground = texture2D(fireflyHabitat, habitatUV).rg;
    float top = texture2D(roof, habitatUV).r;
    float height = .38 + .92 * offset.x + .20 * sin(clock * 1.3 + offset.y * 57.0);
    world.y = ground.x + (ground.g > .6 ? min(height, max(.25, top - ground.x - .45)) : height);
    relative = world - cameraPosition;
    ceiling = ground.x;
    float pulse = .5 + .5 * sin(clock * mix(1.45, 3.7, offset.z) + offset.y * 53.4);
    life = step(.2, ground.g) * step(abs(world.y - swarm.y), 2.0)
      * (.35 + .65 * pulse * pulse) * (.64 + .36 * fireflyPulse(swarm.xz));
    if (any(lessThan(habitatUV, vec2(0.0))) || any(greaterThanEqual(habitatUV, vec2(1.0)))) life = 0.0;
  }
`

const fireflyLighting = `
  uniform float fireflyGlowStrength;

  float fireflyLight(sampler2D habitat, vec2 cell, vec3 position, vec3 normal) {
    vec4 swarm = fireflyPatch(habitat, cell);
    if (swarm.w <= 0.0) return 0.0;
    vec3 delta = swarm.xyz - position;
    float radius = mix(1.65, 2.85, step(.6, swarm.w));
    float distanceSq = dot(delta, delta);
    float falloff = max(0.0, 1.0 - distanceSq / (radius * radius));
    float facing = max(0.0, dot(delta, normal)) * inversesqrt(max(.10, distanceSq));
    return swarm.w * falloff * falloff * facing * fireflyPulse(swarm.xz) * fireflyFade(swarm.xyz);
  }

  vec3 sampleFireflyLighting(sampler2D habitat, vec3 position, vec3 normal) {
    if (fireflyGlowStrength <= 0.0 || fireflyFade(position) <= 0.0) return vec3(0.0);
    vec2 grid = position.xz / ${PATCH_SIZE}.0;
    vec2 cell = floor(grid);
    // The radius fits within half a patch, so only the nearest edge on each axis can contribute.
    vec2 side = step(.5, fract(grid)) * 2.0 - 1.0;
    float glow = fireflyLight(habitat, cell, position, normal)
      + fireflyLight(habitat, cell + vec2(side.x, 0.0), position, normal)
      + fireflyLight(habitat, cell + vec2(0.0, side.y), position, normal)
      + fireflyLight(habitat, cell + side, position, normal);
    return vec3(.58, 1.0, .14) * glow * fireflyGlowStrength * .42;
  }
`
