import { DataTexture, LinearFilter, RedFormat, RepeatWrapping, Vector2 } from 'three'
import type { Color, Material } from 'three'
import { hashAt } from '../world/noise'
import { PRECIPITATION_GRID } from './precipitation'
import type { Precipitation } from './precipitation'

const TILE_PERIOD = 128
const WIND_SCALE = 2.2
const TEXTURE_SIDE = 64

export const groundMistStrength = (fog: number) => Math.max(0, Math.min(1, (fog - .18) / .64))

function tileNoise(u: number, v: number, cells: number, seed: number) {
  const x = u * cells, z = v * cells
  const ix = Math.floor(x), iz = Math.floor(z)
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const east = smooth(x - ix), south = smooth(z - iz)
  const corner = (dx: number, dz: number) => hashAt((ix + dx) % cells, 0, (iz + dz) % cells, seed)
  const row = (dz: number) => corner(0, dz) * (1 - east) + corner(1, dz) * east
  return row(0) * (1 - south) + row(1) * south
}

function makePattern() {
  const data = new Uint8Array(TEXTURE_SIDE ** 2)
  for (let z = 0; z < TEXTURE_SIDE; z++) for (let x = 0; x < TEXTURE_SIDE; x++) {
    const u = (x + .5) / TEXTURE_SIDE, v = (z + .5) / TEXTURE_SIDE
    data[x + z * TEXTURE_SIDE] = Math.round((tileNoise(u, v, 9, 485) * .71 + tileNoise(u, v, 21, 816) * .29) * 255)
  }
  const pattern = new DataTexture(data, TEXTURE_SIDE, TEXTURE_SIDE, RedFormat)
  pattern.minFilter = pattern.magFilter = LinearFilter
  pattern.wrapS = pattern.wrapT = RepeatWrapping
  pattern.needsUpdate = true
  return pattern
}

export const groundMistShader = `
  uniform sampler2D groundMistRoof;
  uniform sampler2D groundMistPattern;
  uniform vec2 groundMistOrigin;
  uniform vec2 groundMistDrift;
  uniform vec3 groundMistColor;
  uniform float groundMistAmount;
  uniform int groundMistSteps;

  float groundMistOpacity(vec3 eye, vec3 target) {
    if (groundMistAmount <= 0.01) return 0.0;
    vec3 ray = target - eye;
    float distanceToSurface = length(ray);
    float travel = min(distanceToSurface, 28.0);
    vec3 stride = ray * (travel / max(distanceToSurface, 0.001)) / float(groundMistSteps);
    float density = 0.0;
    for (int i = 0; i < 6; i++) {
      if (i >= groundMistSteps) break;
      vec3 p = eye + stride * (float(i) + 0.5);
      vec2 roofUV = (p.xz - groundMistOrigin) / ${PRECIPITATION_GRID}.0;
      float edge = max(abs(roofUV.x - 0.5), abs(roofUV.y - 0.5));
      if (edge >= 0.5) continue;
      float fromGround = p.y - texture2D(groundMistRoof, roofUV).r;
      if (fromGround <= 0.0 || fromGround >= 3.4) continue;
      vec2 drifted = p.xz - groundMistDrift + vec2(p.y * 1.35, p.y * 0.72);
      float cloudBand = texture2D(groundMistPattern, drifted / ${TILE_PERIOD}.0).r;
      float lowLayer = smoothstep(0.0, 0.16, fromGround) * (1.0 - smoothstep(0.45, 3.4, fromGround));
      density += smoothstep(0.32, 0.71, cloudBand) * lowLayer * (1.0 - smoothstep(0.32, 0.5, edge));
    }
    return 1.0 - exp(-density * travel * groundMistAmount * 0.19 / float(groundMistSteps));
  }
`

/** Sample short view rays over the shared roof map to keep mist low and outdoors. */
export class GroundMist {
  readonly uniforms

  constructor(ground: Precipitation['ground'], color: { value: Color }) {
    this.uniforms = {
      groundMistRoof: ground.rainCeiling,
      groundMistOrigin: ground.rainOrigin,
      groundMistColor: color,
      groundMistPattern: { value: makePattern() },
      groundMistDrift: { value: new Vector2() },
      groundMistAmount: { value: 0 },
      groundMistSteps: { value: 6 },
    }
  }

  update(amount: number, east: number, south: number, detailed: boolean) {
    this.uniforms.groundMistAmount.value = amount
    this.uniforms.groundMistDrift.value.set(east * WIND_SCALE % TILE_PERIOD, south * WIND_SCALE % TILE_PERIOD)
    this.uniforms.groundMistSteps.value = detailed ? 6 : 3
  }

  apply(material: Material) {
    const previous = material.onBeforeCompile
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      Object.assign(shader.uniforms, this.uniforms)
      const varying = 'varying vec3 groundMistPosition;\n'
      shader.vertexShader = varying + shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        groundMistPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
      `)
      shader.fragmentShader = varying + groundMistShader + shader.fragmentShader.replace('#include <tonemapping_fragment>', `
        gl_FragColor.rgb = mix(gl_FragColor.rgb, groundMistColor, groundMistOpacity(cameraPosition, groundMistPosition));
        #include <tonemapping_fragment>
      `)
    }
  }
}
