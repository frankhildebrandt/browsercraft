import { channelIds } from './mix-settings'
import type { AudioChannel, AudioSettings } from './mix-settings'

/** Keep category gains independent of menu fades so interface and crafting cues work in menus. */
export class AudioMixer {
  private readonly master: GainNode
  private readonly world: GainNode
  private readonly worldChannels = new Map<AudioChannel, GainNode>()
  private readonly menuChannels = new Map<AudioChannel, GainNode>()

  constructor(private readonly context: AudioContext, settings: AudioSettings) {
    const limiter = context.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.ratio.value = 5
    limiter.attack.value = .004
    limiter.release.value = .22
    this.master = context.createGain()
    this.master.gain.value = this.volume(settings)
    this.master.connect(limiter).connect(context.destination)
    this.world = context.createGain()
    this.world.gain.value = 0
    this.world.connect(this.master)
    for (const id of channelIds) {
      if (id !== 'ui') this.add(this.worldChannels, id, this.world, settings)
      if (id === 'actions' || id === 'ui') this.add(this.menuChannels, id, this.master, settings)
    }
  }

  output(id: AudioChannel, inWorld: boolean) {
    return (inWorld ? this.worldChannels : this.menuChannels).get(id)
  }

  configure(settings: AudioSettings) {
    const now = this.context.currentTime
    this.master.gain.setTargetAtTime(this.volume(settings), now, .02)
    for (const routes of [this.worldChannels, this.menuChannels]) {
      for (const [id, channel] of routes) channel.gain.setTargetAtTime(settings.audioLevels[id], now, .02)
    }
  }

  playWorld(playing: boolean) { this.world.gain.setTargetAtTime(playing ? 1 : 0, this.context.currentTime, .06) }

  private volume({ volume, muted }: AudioSettings) { return muted ? 0 : volume * .75 }

  private add(routes: Map<AudioChannel, GainNode>, id: AudioChannel, parent: AudioNode, { audioLevels }: AudioSettings) {
    const channel = this.context.createGain()
    channel.gain.value = audioLevels[id]
    channel.connect(parent)
    routes.set(id, channel)
  }
}
