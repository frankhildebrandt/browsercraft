import { generator, pole } from './synth-noise'

const LENGTH = .15
const PEAK = .5
const FADE = .025
const ATTACK = .003
/** Cutoffs in hertz that keep the crunch between a dull thud and a hiss. */
const HIGH_PASS = 450
const LOW_PASS = 3_800
const JAW_HERTZ = 130

/** Onsets in seconds and levels of the tiny fractures that make up one bite. */
function fractures(random: () => number) {
  return Array.from({ length: 6 + Math.floor(random() * 4) }, () => ({ onset: .004 + random() * .085, level: .35 + random() * .65 }))
}

/** Synthesize variant `variant` of a crunchy bite at `sampleRate`: band-limited noise grains over a soft jaw thud. */
export function munchSamples(sampleRate: number, variant: number) {
  const random = generator(variant + 1)
  const grains = fractures(random)
  const data = new Float32Array(Math.floor(sampleRate * LENGTH))
  const high = pole(HIGH_PASS, sampleRate), low = pole(LOW_PASS, sampleRate)
  let smooth = 0, band = 0, peak = 0
  for (let i = 0; i < data.length; i++) {
    const time = i / sampleRate
    const crackle = grains.reduce((sum, { onset, level }) => time < onset ? sum : sum + level * Math.exp((onset - time) * 380), 0)
    const noise = (random() * 2 - 1) * crackle
    smooth += (noise - smooth) * high
    band += (noise - smooth - band) * low
    const jaw = Math.sin(time * JAW_HERTZ * 2 * Math.PI) * Math.exp(-time * 45) * .35
    data[i] = (band + jaw) * Math.min(1, time / ATTACK)
    peak = Math.max(peak, Math.abs(data[i]))
  }
  const fade = sampleRate * FADE
  for (let i = 0; i < data.length; i++) data[i] *= PEAK / peak * Math.min(1, (data.length - i - 1) / fade)
  return data
}

/** Render one munch variant into a reusable mono buffer for `context`. */
export function munch(context: BaseAudioContext, variant: number) {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * LENGTH), context.sampleRate)
  buffer.getChannelData(0).set(munchSamples(context.sampleRate, variant))
  return buffer
}
