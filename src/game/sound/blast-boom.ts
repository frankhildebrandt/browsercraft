import { generator, monoBuffer, normalize, pole } from './synth-noise'

const LENGTH = 2.2
const PEAK = .85
const FADE = .3
/** The crack of the blast: noise whose low-pass cutoff falls from bright to a dull rumble. */
const CRACK_CUTOFF = [5_200, 160] as const
const CRACK_DECAY = 2.6
/** The thump in the chest: a sine gliding down from 62 to 34 hertz. */
const THUMP_HERTZ = [62, 34] as const
const THUMP_DECAY = 3.4
const THUMP_LEVEL = 1.4

/** Synthesize the explosion at `sampleRate`: a low-passed noise burst with a falling cutoff over a sub-bass thump. */
export function blastSamples(sampleRate: number) {
  const random = generator(4242)
  const data = new Float32Array(Math.floor(sampleRate * LENGTH))
  let crack = 0, rumble = 0, phase = 0
  for (let i = 0; i < data.length; i++) {
    const time = i / sampleRate
    const fall = Math.exp(-time * 3)
    const cutoff = CRACK_CUTOFF[1] + (CRACK_CUTOFF[0] - CRACK_CUTOFF[1]) * fall
    crack += ((random() * 2 - 1) - crack) * pole(cutoff, sampleRate)
    rumble += (crack - rumble) * pole(cutoff * .5, sampleRate)
    const hertz = THUMP_HERTZ[1] + (THUMP_HERTZ[0] - THUMP_HERTZ[1]) * fall
    phase += hertz * 2 * Math.PI / sampleRate
    const thump = Math.sin(phase) * Math.exp(-time * THUMP_DECAY) * THUMP_LEVEL
    data[i] = (rumble * 3 * Math.exp(-time * CRACK_DECAY) + thump) * Math.min(1, time / .002)
  }
  return normalize(data, PEAK, sampleRate * FADE)
}

/** Render the explosion into a reusable mono buffer for `context`. */
export const blastBoom = (context: BaseAudioContext) => monoBuffer(context, blastSamples(context.sampleRate))
