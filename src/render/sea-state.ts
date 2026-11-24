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
  private previous?: { time: number; direction: Point }
  private offset = NO_OFFSET
  private offshoreOffset?: Point

  /** Follow the wind without sweeping wave crests across the view as the heading changes. */
  sample(weather: WeatherFrame, time: number, eye: Point, frame?: SeaFrame): SeaState {
    const sea = seaState(weather, time)
    this.offshoreOffset = frame?.blend ? this.offshoreOffset ?? this.offset : undefined
    const previous = this.previous
    if (previous) {
      const [east, south] = previous.direction
      const [targetEast, targetSouth] = sea.direction
      const angle = Math.atan2(east * targetSouth - south * targetEast, east * targetEast + south * targetSouth)
      const limit = MAX_WIND_TURN * Math.max(0, time - previous.time)
      const heading = Math.atan2(south, east) + Math.max(-limit, Math.min(limit, angle))
      sea.direction = [Math.cos(heading), Math.sin(heading)]
      const dx = east - sea.direction[0], dz = south - sea.direction[1]
      this.offset = shiftWindOffset(this.offset, dx, dz, eye[0], eye[1])
      if (frame && this.offshoreOffset) {
        this.offshoreOffset = shiftWindOffset(this.offshoreOffset, dx, dz, frame.offset[0] - eye[0], frame.offset[1] - eye[1])
      }
    }
    this.previous = { time, direction: sea.direction }
    return { ...sea, windOffset: this.offset, offshoreWindOffset: this.offshoreOffset }
  }
}

function shiftWindOffset([along, across]: Point, dx: number, dz: number, x: number, z: number): Point {
  return [along + dx * x + dz * z, across - dz * x + dx * z]
}

const seaField = `
  uniform vec2 seaDirection;
  uniform vec2 seaPhase;
  uniform vec2 seaWindOffset;
  uniform vec2 offshoreWindOffset;
  uniform float seaSwell;
  uniform vec2 seaFrameOffset;
  uniform float seaFrameBlend;

  vec2 windCoordinates(vec2 position, vec2 offset) {
    vec2 side = vec2(-seaDirection.y, seaDirection.x);
    return vec2(dot(position, seaDirection), dot(position, side)) + offset;
  }

  vec4 seaPhases(vec2 position, vec2 offset) {
    vec2 crossWind = seaDirection * ${ALONG} + vec2(-seaDirection.y, seaDirection.x) * ${ACROSS};
    vec2 heading = windCoordinates(position, offset);
    float a = heading.x * ${MAIN_WAVE} - seaPhase.x;
    float b = dot(heading, vec2(${ALONG}, ${ACROSS})) * ${CROSS_WAVE} - seaPhase.y;
    return vec4(a, b, crossWind);
  }

  float seaCrest(vec2 phase, vec2 coverage) {
    return dot(vec2(sin(phase.x), ${CROSS_HEIGHT} * sin(phase.y)), coverage) / ${1 + CROSS_HEIGHT};
  }
`

export const seaDisplacement = `
  ${seaField}
  float seaHeight(vec2 position) {
    float crest = seaCrest(seaPhases(position, seaWindOffset).xy, vec2(1.0));
    if (seaFrameBlend > 0.0) {
      float openSea = seaCrest(seaPhases(seaFrameOffset - position, offshoreWindOffset).xy, vec2(1.0));
      crest = mix(crest, openSea, seaFrameBlend);
    }
    float range = distance(position, cameraPosition.xz);
    float weight = smoothstep(${NEAR_FADE[0]}, ${NEAR_FADE[1]}, range) *
      (1.0 - smoothstep(${FAR_FADE[0]}.0, ${FAR_FADE[1]}.0, range));
    return crest * seaSwell * weight;
  }
`

export const seaSwellShader = `
  ${seaField}
  uniform float seaChop;
  uniform float seaFoaminess;
  uniform float seaStorm;

  vec3 seaWave(vec2 position, vec2 offset) {
    vec4 phase = seaPhases(position, offset);
    vec2 coverage = 1.0 - smoothstep(vec2(0.65), vec2(2.8), fwidth(phase.xy));
    vec2 slope = seaDirection * (cos(phase.x) * ${MAIN_WAVE} * coverage.x)
      + phase.zw * (cos(phase.y) * ${CROSS_WAVE * CROSS_HEIGHT} * coverage.y);
    return vec3(slope * (seaSwell / ${1 + CROSS_HEIGHT}), seaCrest(phase.xy, coverage));
  }
`

function swellAt(x: number, z: number, sea: SeaState, [alongOffset, acrossOffset]: Point) {
  const [east, south] = sea.direction
  const crossX = east * ALONG - south * ACROSS, crossZ = east * ACROSS + south * ALONG
  const a = (east * x + south * z + alongOffset) * MAIN_WAVE - sea.phase[0]
  const b = (crossX * x + crossZ * z + alongOffset * ALONG + acrossOffset * ACROSS) * CROSS_WAVE - sea.phase[1]
  const amplitude = sea.swell / (1 + CROSS_HEIGHT)
  const along = Math.cos(a) * MAIN_WAVE * amplitude
  const across = Math.cos(b) * CROSS_WAVE * CROSS_HEIGHT * amplitude
  return {
    height: (Math.sin(a) + CROSS_HEIGHT * Math.sin(b)) * amplitude,
    x: east * along + crossX * across,
    z: south * along + crossZ * across,
  }
}

export function boatWaterMotion(x: number, z: number, sea: SeaState, frame?: SeaFrame) {
  const near = swellAt(x, z, sea, sea.windOffset)
  if (!frame?.blend) return near
  const far = swellAt(frame.offset[0] - x, frame.offset[1] - z, sea, sea.offshoreWindOffset ?? sea.windOffset)
  const a = 1 - frame.blend, b = frame.blend
  return { height: near.height * a + far.height * b, x: near.x * a - far.x * b, z: near.z * a - far.z * b }
}

const fade = ([low, high]: Point, distance: number) => {
  const t = clamp((distance - low) / (high - low))
  return t * t * (3 - 2 * t)
}

export function swellVisibility(distance: number) {
  return fade(NEAR_FADE, distance) * (1 - fade(FAR_FADE, distance))
}
