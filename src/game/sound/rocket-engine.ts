import { generator, monoBuffer, normalize, pole } from 'slop3.js/audio/signal'

/** Layer a low combustion rumble and a hotter jet, crossfading the ends for an arbitrarily long orbital hold. */
export function engineSamples(rate: number) {
  const random = generator(2196)
  const length = 3 * rate
  const seam = Math.round(rate * .12)
  const data = new Float32Array(length + seam)
  const bass = pole(105, rate), treble = pole(1840, rate)
  let rumble = 0, exhaust = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate * 2 * Math.PI
    const noise = random() * 2 - 1
    rumble += (noise - rumble) * bass
    exhaust += (noise - exhaust) * treble
    const pulse = .095 * Math.sin(58 * t + .8 * Math.sin(4 * t)) + .05 * Math.sin(117 * t)
    data[i] = Math.tanh((rumble * 5 + exhaust * .52 + pulse) * (1 + .14 * Math.sin(t * 7)))
  }
  for (let i = 0; i < seam; i++) data[i] += (data[length + i] - data[i]) * (1 - i / seam)
  return normalize(data.subarray(0, length), .86, 0)
}

export const rocketEngine = (context: AudioContext) => monoBuffer(context, engineSamples(context.sampleRate))
