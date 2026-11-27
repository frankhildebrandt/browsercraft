import { FUSE_SECONDS } from '../tnt/fuse'
import { generator, monoBuffer, normalize, pole } from './synth-noise'

export const FUSE_SOUND_SECONDS = FUSE_SECONDS
const PEAK = .32
const FADE = .05
const HIGH_PASS = 2_400
/** Crackles per second of the burning powder, and how fast each dies away. */
const CRACKLE_RATE = 26
const CRACKLE_DECAY = 160

/** Synthesize a burning fuse at `sampleRate`: high-passed noise that sputters and pops for the whole fuse. */
export function fuseSamples(sampleRate: number) {
  const random = generator(9091)
  const data = new Float32Array(Math.floor(sampleRate * FUSE_SOUND_SECONDS))
  const high = pole(HIGH_PASS, sampleRate)
  let smooth = 0, pop = 0
  for (let i = 0; i < data.length; i++) {
    const time = i / sampleRate
    if (random() < CRACKLE_RATE / sampleRate) pop = .6 + random() * .8
    pop *= Math.exp(-CRACKLE_DECAY / sampleRate)
    const noise = random() * 2 - 1
    smooth += (noise - smooth) * high
    const sputter = .55 + .45 * Math.sin(time * 37 + Math.sin(time * 5.3) * 3)
    data[i] = (noise - smooth) * (sputter + pop) * Math.min(1, time / .03)
  }
  return normalize(data, PEAK, sampleRate * FADE)
}

/** Render the fuse into a reusable mono buffer for `context`. */
export const fuseHiss = (context: BaseAudioContext) => monoBuffer(context, fuseSamples(context.sampleRate))
