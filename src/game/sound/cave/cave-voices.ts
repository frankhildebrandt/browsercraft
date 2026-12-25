import { generator, normalize, pole, sweep } from 'slop3.js/audio/signal'
import { impact } from 'slop3.js/audio/textures'

export const caveVoices = ['drip', 'pebbles', 'rumble', 'bats', 'crack', 'bubble', 'moan'] as const
export type CaveVoice = typeof caveVoices[number]
export const VOICE_TAKES = 3

type Render = (sampleRate: number, seed: number) => Float32Array

function render(sampleRate: number, seconds: number, sample: (time: number) => number) {
  return Float32Array.from({ length: Math.floor(sampleRate * seconds) }, (_, i) => sample(i / sampleRate))
}

/** A drop closes a bubble below the surface, whose tone rises as it shrinks. */
const drip: Render = (sampleRate, seed) => {
  const random = generator(seed), pitch = 720 + random() * 900, second = .05 + random() * .06
  const drop = (time: number, frequency: number) => time < 0 ? 0
    : Math.sin(2 * Math.PI * frequency * time * (1 + time * 5)) * Math.exp(-time * 34) * Math.min(1, time * 900)
  return normalize(render(sampleRate, .34, time => drop(time, pitch) + .42 * drop(time - second, pitch * 1.42)), .5, sampleRate * .02)
}

/** Loose stones bounce down a wall, faster and softer with every contact. */
const pebbles: Render = (sampleRate, seed) => {
  const random = generator(seed), hits: { at: number; pitch: number; level: number }[] = []
  for (let stone = 0; stone < 3; stone++) {
    let at = random() * .35, gap = .2 + random() * .16
    for (let bounce = 0; bounce < 8; bounce++, gap *= .74) {
      hits.push({ at, pitch: 1_150 + random() * 1_900, level: .8 ** bounce * (.5 + random() * .5) })
      at += gap
    }
  }
  return normalize(render(sampleRate, 1.7, time => hits.reduce((sum, { at, pitch, level }) => time < at || time > at + .06 ? sum
    : sum + Math.sin((time - at) * pitch * 2 * Math.PI) * Math.exp((at - time) * 95) * level, 0)), .5, sampleRate * .1)
}

/** Rock settles far away. */
const rumble: Render = (sampleRate, seed) => {
  const data = impact(sampleRate, 5.5, seed, [230, 46], [41, 25])
  for (let i = 0; i < data.length; i++) data[i] *= Math.min(1, i / sampleRate / .55)
  return normalize(data, .85, sampleRate * 1.4)
}

/** Leathery wing beats passing by, with a few high calls. */
const bats: Render = (sampleRate, seed) => {
  const random = generator(seed), high = pole(900, sampleRate), beat = 13 + random() * 4
  const calls = Array.from({ length: 5 }, () => ({ at: .1 + random() * 1.3, from: 6_800 + random() * 1_600 }))
  let low = 0
  return normalize(render(sampleRate, 1.7, time => {
    const noise = random() * 2 - 1
    low += (noise - low) * high
    const wing = Math.max(0, Math.sin(time * beat * 2 * Math.PI)) ** 3
    const passing = Math.sin(Math.PI * Math.min(1, time / 1.7)) ** 1.5
    const call = calls.reduce((sum, { at, from }) => time < at || time > at + .07 ? sum
      : sum + sweep(time - at, from, from * .62, 40) * Math.sin((time - at) / .07 * Math.PI) * .2, 0)
    return (low * wing + call) * passing
  }), .4, sampleRate * .1)
}

/** Tension runs through thick ice as a falling chirp. */
const crack: Render = (sampleRate, seed) => {
  const random = generator(seed), from = 2_300 + random() * 1_500
  return normalize(render(sampleRate, .8, time => sweep(time, from, 130, 26) * Math.exp(-time * 7) +
    (random() * 2 - 1) * Math.exp(-time * 130) * .8), .48, sampleRate * .1)
}

/** A bubble bursts at the surface of a lava lake. */
const bubble: Render = (sampleRate, seed) => {
  const random = generator(seed), low = pole(420, sampleRate), pop = .16 + random() * .12
  let smooth = 0
  return normalize(render(sampleRate, .75, time => {
    smooth += (random() * 2 - 1 - smooth) * low
    const swell = sweep(time, 52, 128, 7) * Math.min(1, time * 14) * Math.exp(-Math.max(0, time - pop) * 16)
    return swell + (time > pop ? smooth * 5 * Math.exp((pop - time) * 13) : 0)
  }), .62, sampleRate * .1)
}

/** A draught finds the pitch of a distant shaft. */
const moan: Render = (sampleRate, seed) => {
  const random = generator(seed), base = 150 + random() * 90
  let position = 0, velocity = 0
  return normalize(render(sampleRate, 5, time => {
    const frequency = base * (1 + .16 * Math.sin(time * .9 + seed) + .05 * Math.sin(time * 2.3))
    const stiffness = 2 * Math.sin(Math.PI * frequency / sampleRate)
    velocity += stiffness * ((random() * 2 - 1) * .1 - position - velocity * .035)
    position += stiffness * velocity
    return position * Math.sin(Math.PI * time / 5) ** 1.6
  }), .42, sampleRate * .4)
}

const voices: Record<CaveVoice, Render> = { drip, pebbles, rumble, bats, crack, bubble, moan }

export const caveVoice = (kind: CaveVoice, sampleRate: number, take: number) =>
  voices[kind](sampleRate, 7_400 + caveVoices.indexOf(kind) * 97 + take * 13)
