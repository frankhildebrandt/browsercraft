import { AudioMixer as ChannelMixer } from 'slop3.js/audio/mixer'
import { channelIds, type AudioChannel, type AudioSettings } from './mix-settings'

/** Keep menu feedback audible while the world is paused. */
export class AudioMixer extends ChannelMixer<AudioChannel> {
  readonly soundtrack: GainNode
  /** Recorded music of the island and the score written underground. Only one of them is audible at a time. */
  readonly islandMusic: GainNode
  readonly caveMusic: GainNode

  constructor(context: AudioContext, settings: AudioSettings) {
    super(context, settings, { world: channelIds.filter(id => id !== 'ui'), menu: ['actions', 'ui'], headroom: .75 })
    this.soundtrack = context.createGain()
    this.soundtrack.connect(this.output('music', true)!)
    this.islandMusic = context.createGain()
    this.islandMusic.connect(this.soundtrack)
    this.caveMusic = context.createGain()
    this.caveMusic.gain.value = 0
    this.caveMusic.connect(this.soundtrack)
  }

  /** Cross over between the music of the island and that of its caves within a few seconds. */
  goUnderground(underground: boolean) {
    const now = this.islandMusic.context.currentTime
    this.islandMusic.gain.setTargetAtTime(underground ? 0 : 1, now, 1.4)
    this.caveMusic.gain.setTargetAtTime(underground ? 1 : 0, now, 1.4)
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
