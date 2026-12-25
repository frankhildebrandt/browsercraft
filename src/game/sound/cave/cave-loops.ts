import { generator, normalize, pole } from 'slop3.js/audio/signal'

export const caveLoops = ['cascade', 'trickle', 'simmer', 'draught'] as const
export type CaveLoop = typeof caveLoops[number]

/** Dull sounds need no full sample rate, which keeps rendering them short. */
export const LOOP_RATE = 24_000
const SECONDS = 8
const OVERLAP = 1.5

type Sampler = (sampleRate: number, random: () => number) => (time: number) => number

/** Render a little more than the loop needs and fade its end into its beginning, so the seam stays inaudible. */
function seamless(seed: number, peak: number, sampler: Sampler) {
  const sample = sampler(LOOP_RATE, generator(seed))
  const length = SECONDS * LOOP_RATE, overlap = OVERLAP * LOOP_RATE
  const raw = Float32Array.from({ length: length + overlap }, (_, i) => sample(i / LOOP_RATE))
  const loop = raw.slice(0, length)
  for (let i = 0; i < overlap; i++) {
    const share = i / overlap * Math.PI / 2
    loop[i] = raw[i] * Math.sin(share) + raw[length + i] * Math.cos(share)
  }
  return normalize(loop, peak, 0)
}

/** Broad spray over a deep body, swaying a little like falling water does. */
const cascade: Sampler = (sampleRate, random) => {
  const body = pole(330, sampleRate), spray = pole(3_400, sampleRate)
  let low = 0, wide = 0
  return time => {
    const noise = random() * 2 - 1
    low += (noise - low) * body
    wide += (noise - wide) * spray
    return low * 2.2 * (1 + .18 * Math.sin(time * 2.1)) + wide * .5 * (1 + .14 * Math.sin(time * 3.7 + 1))
  }
}

/** Many small drops running over stone into a pool. */
const trickle: Sampler = (sampleRate, random) => {
  const drops: { at: number; pitch: number; level: number }[] = []
  return time => {
    if (random() < 21 / sampleRate) drops.push({ at: time, pitch: 640 + random() ** 2 * 2_300, level: .25 + random() * .75 })
    if (drops.length && time - drops[0].at > .16) drops.shift()
    let sum = 0
    for (const { at, pitch, level } of drops) {
      const age = time - at
      sum += Math.sin(2 * Math.PI * pitch * age * (1 + age * 6)) * Math.exp(-age * 42) * Math.min(1, age * 700) * level
    }
    return sum
  }
}

/** Heavy lava turning over below a thin crust. */
const simmer: Sampler = (sampleRate, random) => {
  const deep = pole(74, sampleRate), crust = pole(620, sampleRate)
  let low = 0, lower = 0, hiss = 0, pop = 0
  return time => {
    const noise = random() * 2 - 1
    low += (noise - low) * deep
    lower += (low - lower) * deep
    hiss += (noise - hiss) * crust
    if (random() < 7 / sampleRate) pop = .4 + random() * .6
    pop *= 1 - 95 / sampleRate
    return lower * 9 * (1 + .35 * Math.sin(time * 1.3) * Math.sin(time * .47)) + hiss * pop * .8
  }
}

/** Air moving through long passages, with a faint pitch that wanders. */
const draught: Sampler = (sampleRate, random) => {
  const soft = pole(260, sampleRate)
  let low = 0, position = 0, velocity = 0
  return time => {
    const noise = random() * 2 - 1
    low += (noise - low) * soft
    const frequency = 205 + 46 * Math.sin(time * .7) + 21 * Math.sin(time * 1.9)
    const stiffness = 2 * Math.sin(Math.PI * frequency / sampleRate)
    velocity += stiffness * (noise * .06 - position - velocity * .09)
    position += stiffness * velocity
    return low * .8 + position * (.5 + .5 * Math.sin(time * .7 + 2))
  }
}

const samplers: Record<CaveLoop, { peak: number; sampler: Sampler }> = {
  cascade: { peak: .6, sampler: cascade }, trickle: { peak: .4, sampler: trickle },
  simmer: { peak: .7, sampler: simmer }, draught: { peak: .5, sampler: draught },
}

export function caveLoop(kind: CaveLoop) {
  const { peak, sampler } = samplers[kind]
  return seamless(8_200 + caveLoops.indexOf(kind) * 31, peak, sampler)
}
