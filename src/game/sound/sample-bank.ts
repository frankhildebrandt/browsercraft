import { SampleBank as AudioBank, type Mix } from 'slop3.js/audio/samples'
import { SampleFiles } from './sample-files'
import { preloadOrder, type Clip } from './samples'

export type { Mix }

export class SampleBank extends AudioBank<Clip> {
  constructor(files = new SampleFiles()) { super(files, preloadOrder) }

  /** Keep the attack immediate. A recording that is still loading joins on the next event. */
  layered(body: AudioBuffer, output: AudioNode, mix: Mix, accent?: Clip) {
    const recording = accent && this.get(accent)
    if (!recording) {
      this.play(body, output, mix)
      if (accent) void this.load(accent)
      return
    }
    this.play(body, output, { ...mix, gain: mix.gain * .78 })
    this.play(recording, output, { ...mix, gain: mix.gain * .69 })
  }
}
