/** Onset in seconds and pitch in hertz of the two rings: a coin landing, then its brighter bounce a fourth higher. */
const RINGS = [[0, 2_350], [.082, 3_136]] as const
/** Inharmonic partials of a small struck metal disc with their levels and damping per second. */
const PARTIALS = [[1, .62, 26], [2.41, .24, 38], [3.93, .1, 55]] as const
const LENGTH = .5
const PEAK = .5
const ATTACK = .0015
const FADE = .04

/** Level of one ring `time` seconds after its onset, softened by a short attack. */
function ring(time: number, frequency: number) {
  if (time < 0) return 0
  const phase = time * frequency * 2 * Math.PI
  let value = 0
  for (const [ratio, gain, damping] of PARTIALS) value += Math.sin(phase * ratio) * gain * Math.exp(-time * damping)
  return value * Math.min(1, time / ATTACK)
}

/** Synthesize the soft double "kling" of a gained Taler at `sampleRate`, fading to silence at its end. */
export function coinChimeSamples(sampleRate: number) {
  const data = new Float32Array(Math.floor(sampleRate * LENGTH))
  const fade = sampleRate * FADE
  for (let i = 0; i < data.length; i++) {
    const time = i / sampleRate
    let value = 0
    for (const [onset, frequency] of RINGS) value += ring(time - onset, frequency)
    data[i] = value * PEAK * Math.min(1, (data.length - i - 1) / fade)
  }
  return data
}

/** Render the coin chime into a reusable mono buffer for `context`. */
export function coinChime(context: BaseAudioContext) {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * LENGTH), context.sampleRate)
  buffer.getChannelData(0).set(coinChimeSamples(context.sampleRate))
  return buffer
}
