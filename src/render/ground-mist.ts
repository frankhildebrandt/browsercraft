import { groundMistGlsl } from 'slop3.js/webgl/ground-mist'
import { noiseTile } from 'slop3.js/materials/tile-noise'
import { DataTexture, LinearFilter, RedFormat, RepeatWrapping, Vector2 } from 'three'
import type { Color } from 'three'
import { HEIGHT } from '../world/grid'
import { OCEAN_SURFACE } from '../world/ocean'
import { PRECIPITATION_GRID } from './precipitation'
import type { Precipitation } from './precipitation'
import { VolumetricFog } from 'slop3.js/three/volume-fog'
import { volumeFogShader } from 'slop3.js/webgl/volume-fog'

const TILE_PERIOD = 128
const WIND_SCALE = 2.2
const TEXTURE_SIDE = 64

export const groundMistStrength = (fog: number) => Math.max(0, Math.min(1, (fog - .18) / .64))

function makePattern() {
  const data = noiseTile(TEXTURE_SIDE, [
    { cells: 9, seed: 485, weight: .71 },
    { cells: 21, seed: 816, weight: .29 },
  ])
  const pattern = new DataTexture(data, TEXTURE_SIDE, TEXTURE_SIDE, RedFormat)
  pattern.minFilter = pattern.magFilter = LinearFilter
  pattern.wrapS = pattern.wrapT = RepeatWrapping
  pattern.needsUpdate = true
  return pattern
}

export const groundMistShader = `
  uniform sampler2D groundMistFloor;
  uniform sampler2D groundMistPattern;
  uniform vec2 groundMistOrigin;
  uniform vec2 groundMistDrift;
  uniform vec3 groundMistColor;
  uniform float groundMistAmount;
  uniform int groundMistSteps;

  ${groundMistGlsl}
  float groundMistOpacity(vec3 eye, vec3 target) {
    return s3GroundMist(groundMistFloor, groundMistPattern, eye, target, groundMistOrigin,
      vec2(${PRECIPITATION_GRID}.0), groundMistDrift, ${TILE_PERIOD}.0, groundMistAmount, groundMistSteps);
  }
`

export const volumetricGroundMistShader = groundMistShader + volumeFogShader(PRECIPITATION_GRID, TILE_PERIOD, OCEAN_SURFACE, HEIGHT)

/** Sample short view rays over the natural floor, excluding covered cells. */
export class GroundMist {
  readonly volume = new VolumetricFog()
  readonly uniforms

  constructor(ground: Precipitation['ground'], color: { value: Color }) {
    this.uniforms = {
      ...this.volume.uniforms,
      groundMistFloor: ground.mistFloor,
      groundMistOrigin: ground.rainOrigin,
      groundMistColor: color,
      groundMistPattern: { value: makePattern() },
      groundMistDrift: { value: new Vector2() },
      groundMistAmount: { value: 0 },
      groundMistSteps: { value: 6 },
    }
  }

  update(amount: number, east: number, south: number, steps: number) {
    this.uniforms.groundMistAmount.value = amount
    this.uniforms.groundMistDrift.value.set(east * WIND_SCALE % TILE_PERIOD, south * WIND_SCALE % TILE_PERIOD)
    this.uniforms.groundMistSteps.value = steps
  }
}
