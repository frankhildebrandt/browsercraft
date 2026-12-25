import { generator, pole } from 'slop3.js/audio/signal'
import type { CaveSpace } from './cave-sense'

const GLIDE = .5

/** A stereo tail of diffuse reflections that loses its high tones first, after a few distinct echoes off the walls. */
export function caveEcho(sampleRate: number, seconds: number, seed: number) {
  return [0, 1].map(side => {
    const random = generator(seed + side), gap = seconds * .009
    const data = new Float32Array(Math.floor(sampleRate * seconds))
    let smooth = 0
    for (let i = 0; i < data.length; i++) {
      const time = i / sampleRate, fall = Math.exp(-time * 6.9 / seconds)
      smooth += (random() * 2 - 1 - smooth) * pole(700 + 6_800 * fall, sampleRate)
      data[i] = smooth * fall * Math.min(1, Math.max(0, time - gap) / (gap * 2))
    }
    for (let wall = 0; wall < 5; wall++) {
      data[Math.floor(sampleRate * gap * (1 + wall * (.8 + random() * .7)))] += (random() < .5 ? -.7 : .7) * .72 ** wall
    }
    return data
  })
}

export function echoBuffer(context: BaseAudioContext, seconds: number, seed: number) {
  const channels = caveEcho(context.sampleRate, seconds, seed)
  const buffer = context.createBuffer(2, channels[0].length, context.sampleRate)
  for (const [side, data] of channels.entries()) buffer.getChannelData(side).set(data)
  return buffer
}

/** Answer everything that enters `input` with the echo of the room: short in a passage, long in a hall. */
export class CaveReverb {
  readonly input: GainNode
  private readonly passage: GainNode
  private readonly hall: GainNode

  constructor(private readonly context: BaseAudioContext, output: AudioNode) {
    this.input = context.createGain()
    this.input.gain.value = 0
    this.passage = this.room(.85, 611, output)
    this.hall = this.room(4.4, 613, output)
  }

  private room(seconds: number, seed: number, output: AudioNode) {
    const echo = this.context.createConvolver(), wet = this.context.createGain()
    echo.buffer = echoBuffer(this.context, seconds, seed)
    wet.gain.value = 0
    this.input.connect(echo).connect(wet).connect(output)
    return wet
  }

  /** Without a room the echo fades out. */
  shape(space?: CaveSpace) {
    const now = this.context.currentTime, size = space?.size ?? 0
    this.input.gain.setTargetAtTime(space ? 1 : 0, now, GLIDE)
    this.passage.gain.setTargetAtTime(space ? .5 * Math.sqrt(1 - size) : 0, now, GLIDE)
    this.hall.gain.setTargetAtTime(space ? .75 * Math.sqrt(size) : 0, now, GLIDE)
  }
}
