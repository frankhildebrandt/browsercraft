import { buoyancy } from 'slop3.js/animation/buoyancy'
import { WindFrame } from 'slop3.js/animation/wind-frame'
import { swellFadeGlsl } from 'slop3.js/webgl/ocean-grid'
import { seaPhasesGlsl, seaSlopeGlsl } from 'slop3.js/webgl/ocean-waves'
import { swellVisibility as visibility } from 'slop3.js/webgpu/ocean-grid'
import type { WeatherFrame } from '../world/weather'

type Point = readonly [number, number]
export interface SeaFrame { offset: Point; blend: number }

export interface SeaState {
  direction: Point
  phase: Point
  windOffset: Point
  offshoreWindOffset?: Point
  swell: number
  chop: number
  foam: number
  storm: number
}

const TAU = Math.PI * 2
const MAIN_WAVE = .41, CROSS_WAVE = .67, CROSS_HEIGHT = .48
const ALONG = .8, ACROSS = .6
const MAX_WIND_TURN = .12
const NO_OFFSET: Point = [0, 0]
export const SEA_GRID_RADIUS = 52
export const SEA_WAVE_HEIGHT = 1.1
const NEAR_FADE = [1.6, 4.5] as const
const FAR_FADE = [33, 49] as const

/** Keep the WebGPU grid and wave phases aligned with boatWaterMotion and the WebGL surface. */
export const seaWaves = {
  mainFrequency: MAIN_WAVE, crossFrequency: CROSS_WAVE, crossHeight: CROSS_HEIGHT, crossDirection: [ALONG, ACROSS],
} as const
export const seaFade = { near: NEAR_FADE, far: FAR_FADE }

const clamp = (n: number) => Math.max(0, Math.min(1, n))

/** Wind drives the swell and heavy rain adds short, breaking waves. */
export function seaState({ east, south, wind, rain, storms }: WeatherFrame, time: number): SeaState {
  const strength = Math.hypot(east, south)
  const direction: Point = strength > .003 ? [east / strength, south / strength] : [1, 0]
  const exposure = clamp((wind - .17) / .77)
  const downpour = clamp((rain - .35) / .45)
  const storm = clamp(Math.max(storms, downpour * .65))
  const chop = clamp(exposure * .87 + downpour * .36 + storms * .18)
  return {
    direction, phase: [time * .99 % TAU, time * 1.56 % TAU], windOffset: NO_OFFSET,
    swell: chop * SEA_WAVE_HEIGHT, chop, foam: clamp((chop - .26) / .74) ** 1.1, storm,
  }
}

export class SeaMotion {
  private readonly wind = new WindFrame(MAX_WIND_TURN)

  sample(weather: WeatherFrame, time: number, eye: Point, frame?: SeaFrame): SeaState {
    const sea = seaState(weather, time)
    const offshore: Point | undefined = frame?.blend ? [frame.offset[0] - eye[0], frame.offset[1] - eye[1]] : undefined
    return { ...sea, ...this.wind.sample(sea.direction, time, eye, offshore) }
  }
}

const seaField = `
  uniform vec2 seaDirection;
  uniform vec2 seaPhase;
  uniform vec2 seaWindOffset;
  uniform vec2 offshoreWindOffset;
  uniform float seaSwell;
  uniform vec2 seaFrameOffset;
  uniform float seaFrameBlend;

  ${seaPhasesGlsl}
  const vec2 seaFrequency = vec2(${MAIN_WAVE}, ${CROSS_WAVE});
  const float crossHeight = ${CROSS_HEIGHT};

  vec4 seaPhases(vec2 position, vec2 offset) {
    vec2 heading = s3SeaHeading(position, seaDirection, offset);
    return s3SeaPhases(heading, seaDirection, seaPhase, seaFrequency, vec2(${ALONG}, ${ACROSS}));
  }
`

export const seaDisplacement = `
  ${seaField}
  ${swellFadeGlsl}
  float seaHeight(vec2 position) {
    float crest = s3SeaCrest(seaPhases(position, seaWindOffset).xy, vec2(1.0), crossHeight);
    if (seaFrameBlend > 0.0) {
      float openSea = s3SeaCrest(seaPhases(seaFrameOffset - position, offshoreWindOffset).xy, vec2(1.0), crossHeight);
      crest = mix(crest, openSea, seaFrameBlend);
    }
    float range = distance(position, cameraPosition.xz);
    float weight = s3SwellFade(range, vec4(${NEAR_FADE[0]}, ${NEAR_FADE[1]}, ${FAR_FADE[0]}.0, ${FAR_FADE[1]}.0));
    return crest * seaSwell * weight;
  }
`

export const seaSwellShader = `
  ${seaField}
  uniform float seaChop;
  uniform float seaFoaminess;
  uniform float seaStorm;

  ${seaSlopeGlsl}

  vec3 seaWave(vec2 position, vec2 offset) {
    return s3Swell(seaPhases(position, offset), seaDirection, seaFrequency, crossHeight, seaSwell);
  }
`

export const boatWaterMotion = buoyancy(seaWaves)
export const swellVisibility = (distance: number) => visibility(distance, seaFade)
