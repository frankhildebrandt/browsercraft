import { SampleBank as AudioBank, type Mix } from 'slop3.js/audio/samples'
import { VariationPicker } from 'slop3.js/simulation/selection'
import { SampleFiles } from './sample-files'
import { creatureClips, preloadOrder, type Clip, type CreatureVoice } from './samples'

export type { Mix }

export class SampleBank extends AudioBank<Clip> {
  private readonly calls = new VariationPicker<CreatureVoice>()

  constructor(files = new SampleFiles()) { super(files, preloadOrder) }

  /** Alternate calls of the same species. Use the other take while the selected one loads. */
  creature(voice: CreatureVoice) {
    const pair = creatureClips[voice]
    const clip = this.calls.pick<Clip>(voice, pair)
    const ready = this.get(clip)
    if (ready) return ready
    void this.load(clip)
    return this.get(clip === pair[0] ? pair[1] : pair[0])
  }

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
