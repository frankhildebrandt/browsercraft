import type { BlockReader, Vec3 } from '../world/grid'
import type { WeatherFrame } from '../world/weather'
import type { PlayerController, Pose } from './player'
import { Footsteps, type Footfall } from './sound/footsteps'
import { SampleBank, type Mix } from './sound/sample-bank'
import { awardClips, cues, SampleSelection, type Clip, type Cue, type SoundSurface } from './sound/samples'
import { blockSound } from './sound/surfaces'
import { WeatherAudio, type AcousticSpace } from './weather-audio'

interface Source {
  cell: Vec3
  listener: Pose
}

const surfaces = { grass: .39, mud: .53, gravel: .5, sand: .62, stone: .56, snow: .56, wood: .62,
  metal: .38, ice: .48, water: .58, cloth: .38 } satisfies Record<SoundSurface, number>

export class Sound {
  private context?: AudioContext
  private master?: GainNode
  private world?: GainNode
  private samples?: SampleBank
  private ambience?: WeatherAudio
  private readonly selection = new SampleSelection()
  private readonly footsteps = new Footsteps((material, event, strength) => this.footfall(material, event, strength))
  private volume = .55
  private muted = false
  private epoch = 0
  private playing = false
  private space?: AcousticSpace
  private wetness = 0
  private snow = 0

  configure(volume: number, muted: boolean) {
    this.volume = volume
    this.muted = muted
    if (muted) {
      this.epoch++
      this.ambience?.stop()
      this.footsteps.reset()
    }
    this.setVolume()
  }

  activate() {
    try {
      if (!this.context) {
        const context = this.context = new AudioContext()
        const limiter = context.createDynamicsCompressor()
        limiter.threshold.value = -12
        limiter.ratio.value = 5
        limiter.attack.value = .004
        limiter.release.value = .22
        this.master = context.createGain()
        this.master.gain.value = this.muted ? 0 : this.volume * .75
        this.master.connect(limiter).connect(context.destination)
        this.world = context.createGain()
        this.world.gain.value = 0
        this.world.connect(this.master)
        this.samples = new SampleBank(context)
        this.ambience = new WeatherAudio(context, this.world, this.samples, (clip, mix) => this.trigger(clip, mix, true, 1500))
        this.setVolume()
        if (!this.muted) for (const clip of ['menu', 'grass-a', 'grass-b', 'stone-a', 'stone-b', 'wood-a', 'wood-b'] as const) {
          void this.samples.load(clip)
        }
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined)
    } catch { /* Audio is optional on constrained devices. */ }
  }

  weather(frame?: WeatherFrame, space?: AcousticSpace, world = '') {
    if (!frame || !space) {
      if (this.playing) this.epoch++
      this.playing = false
      this.space = undefined
      this.wetness = this.snow = 0
      this.footsteps.reset()
      this.ambience?.stop()
      if (this.context) this.world?.gain.setTargetAtTime(0, this.context.currentTime, .06)
      return
    }
    if (!this.playing && this.context) this.world?.gain.setTargetAtTime(1, this.context.currentTime, .06)
    this.playing = true
    this.space = space
    this.wetness = frame.wetness
    this.snow = frame.snowCover
    if (!this.muted && this.context?.state === 'running') this.ambience?.sync(frame, space, world)
  }

  move(player: PlayerController, read: BlockReader, fast: boolean) {
    if (!this.muted && this.context?.state === 'running') this.footsteps.update(player, read, fast)
  }

  resetMovement() { this.footsteps.reset() }

  achievement(tier: 1 | 2 | 3) {
    this.trigger(awardClips[tier - 1], { gain: .67 + tier * .08 }, false, 1500)
  }

  play(kind: Cue, id?: number, source?: Source) {
    const material = id === undefined ? 'stone' : blockSound(id)
    const position = source ? this.spatial(source) : undefined
    if (position && position.gain === 0) return
    const gain = (position?.gain ?? 1) * (kind === 'ui' ? .39 : kind === 'pickup' ? .52 : .72)
    const dry = { gain, pan: position?.pan }
    if (kind === 'mine' || kind === 'place') {
      const clip = kind === 'mine' && material === 'wood' ? 'chop'
        : kind === 'mine' && material === 'stone' ? 'strike' : this.selection.surface(material)
      this.trigger(clip, { ...dry, rate: (kind === 'place' ? .86 : 1.08) * (.96 + Math.random() * .08),
        cutoff: this.space?.submerged ? 630 : kind === 'place' ? 2_800 : undefined }, true)
    } else {
      const inWorld = kind === 'open' || kind === 'close' || kind === 'fire'
      const clip = (kind === 'open' || kind === 'close') && material === 'metal' ? 'latch' : cues[kind]
      this.trigger(clip, { ...dry, cutoff: inWorld && this.space?.submerged ? 650 : undefined }, inWorld)
    }
  }

  private footfall(surface: SoundSurface, event: Footfall, strength: number) {
    const dusted = !this.space?.covered && this.snow > .33 && ['gravel', 'grass', 'mud', 'stone'].includes(surface)
    const material = dusted ? 'snow' : surface
    const weight = event === 'land' ? 1.35 : 1
    const cutoff = this.space?.submerged ? 640 : event === 'land' ? 2_150 : event === 'wade' ? 3_300 : undefined
    this.trigger(this.selection.surface(material), { gain: strength * surfaces[material] * weight,
      rate: (event === 'land' ? .83 : material === 'ice' ? 1.28 : 1) * (.94 + Math.random() * .14), cutoff }, true)
    if (!this.space?.covered && this.wetness > .38 && event === 'step' && material !== 'snow' && material !== 'ice') {
      this.trigger(this.selection.surface('water'), { gain: this.wetness * strength * .19, rate: 1.35, cutoff: 2_600 }, true)
    }
  }

  private spatial({ cell, listener }: Source) {
    const dx = cell[0] + .5 - listener.position[0], dy = cell[1] + .5 - listener.position[1], dz = cell[2] + .5 - listener.position[2]
    const distance = Math.hypot(dx, dy, dz)
    return { gain: Math.max(0, 1 - distance / 13) ** 1.4,
      pan: .85 * (dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / Math.max(1, Math.hypot(dx, dz)) }
  }

  private setVolume() {
    if (this.master && this.context) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume * .75, this.context.currentTime, .02)
  }

  private trigger(clip: Clip, mix: Mix, inWorld: boolean, patience = 330) {
    const samples = this.samples, context = this.context, output = inWorld ? this.world : this.master
    if (!samples || !context || !output || this.muted || document.hidden) return
    const epoch = this.epoch, deadline = performance.now() + patience
    const play = (buffer: AudioBuffer | undefined) => {
      if (buffer && !this.muted && !document.hidden && epoch === this.epoch && performance.now() <= deadline) {
        samples.play(buffer, output, mix, !inWorld)
      }
    }
    const buffer = samples.get(clip)
    if (buffer && context.state === 'running') play(buffer)
    else void samples.load(clip).then(play)
  }
}
