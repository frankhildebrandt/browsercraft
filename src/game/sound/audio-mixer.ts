import { AudioMixer as ChannelMixer } from 'slop3.js/audio/mixer'
import { channelIds, type AudioChannel, type AudioSettings } from './mix-settings'

/** Keep menu feedback audible while the world is paused. */
export class AudioMixer extends ChannelMixer<AudioChannel> {
  readonly soundtrack: GainNode

  constructor(context: AudioContext, settings: AudioSettings) {
    super(context, settings, { world: channelIds.filter(id => id !== 'ui'), menu: ['actions', 'ui'], headroom: .75 })
    this.soundtrack = context.createGain()
    this.soundtrack.connect(this.output('music', true)!)
  }

  /** Briefly lower the score for important cues, leaving the player's music slider independent. */
  duckMusic() {
    const { context, gain } = this.soundtrack
    const now = context.currentTime
    gain.cancelScheduledValues(now)
    gain.setTargetAtTime(.63, now, .035)
    gain.setTargetAtTime(1, now + .55, .32)
  }
}
