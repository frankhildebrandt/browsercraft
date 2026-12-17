import { AudioMixer as ChannelMixer } from 'slop3.js/audio/mixer'
import { channelIds, type AudioChannel, type AudioSettings } from './mix-settings'

/** Keep menu feedback audible while the world is paused. */
export class AudioMixer extends ChannelMixer<AudioChannel> {
  constructor(context: AudioContext, settings: AudioSettings) {
    super(context, settings, { world: channelIds.filter(id => id !== 'ui'), menu: ['actions', 'ui'], headroom: .75 })
  }
}
