import { ring } from 'slop3.js/audio/partials'
import { monoBuffer } from 'slop3.js/audio/signal'

/** Onset in seconds and pitch in hertz of the two rings: a coin landing, then its brighter bounce a fourth higher. */
const RINGS = [[0, 2_350], [.082, 3_136]] as const
/** Inharmonic partials of a small struck metal disc with their levels and damping per second. */
const PARTIALS = [[1, .62, 26], [2.41, .24, 38], [3.93, .1, 55]] as const
const LENGTH = .5
const PEAK = .5
const ATTACK = .0015
const FADE = .04

/** Synthesize the soft double "kling" of a gained Taler at `sampleRate`, fading to silence at its end. */
export function coinChimeSamples(sampleRate: number) {
  const data = new Float32Array(Math.floor(sampleRate * LENGTH))
  const fade = sampleRate * FADE
  for (let i = 0; i < data.length; i++) {
    const time = i / sampleRate
    let value = 0
    for (const [onset, frequency] of RINGS) value += ring(time - onset, frequency, PARTIALS) * Math.max(0, Math.min(1, (time - onset) / ATTACK))
    data[i] = value * PEAK * Math.min(1, (data.length - i - 1) / fade)
  }
  return data
}

/** Render the coin chime into a reusable mono buffer for `context`. */
export function coinChime(context: BaseAudioContext) {
  return monoBuffer(context, coinChimeSamples(context.sampleRate))
}
