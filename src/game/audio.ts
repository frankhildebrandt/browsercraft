import { blockAudioProfiles } from '../blocks/block-audio'
import type { Vec3 } from '../world/grid'
import type { WeatherFrame } from '../world/weather'
import type { World } from '../world/world'
import type { PlayerController, Pose } from './player'
import { Footsteps, type Footstep } from './sound/footsteps'
import { footstepLayers, groundWeather, type GroundWeather } from './sound/footing'
import { resonanceNote } from './sound/resonance'
import { SampleBank, type Mix } from './sound/sample-bank'
import { awardClips, cues, SampleSelection, type Clip, type Cue, type SoundSurface } from './sound/samples'
import { blockAudio, blockSound } from './sound/surfaces'
import { WeatherAudio, type AcousticSpace } from './weather-audio'

interface Source {
  cell: Vec3
  listener: Pose
}

const surfaces = { grass: .39, earth: .54, mud: .53, gravel: .5, sand: .62, stone: .56, snow: .56, wood: .62,
  metal: .38, ice: .48, water: .58, cloth: .38, 'wet-grass': .54, 'wet-gravel': .52, 'wet-sand': .62,
  'wet-stone': .53, slush: .58, puddle: .50 } satisfies Record<SoundSurface, number>

export class Sound {
  private context?: AudioContext
  private master?: GainNode
  private world?: GainNode
  private readonly samples = new SampleBank()
  private ambience?: WeatherAudio
  private readonly selection = new SampleSelection()
  private readonly footsteps = new Footsteps()
  private readonly resonances = new Map<number, AudioBuffer>()
  private volume = .55
  private muted = false
  private epoch = 0
  private playing = false
  private space?: AcousticSpace
  private groundWeather: GroundWeather = { wetness: 0, snowCover: 0 }

  configure(volume: number, muted: boolean) {
    this.volume = volume
    this.muted = muted
    if (muted) {
      this.epoch++
      this.ambience?.stop()
      this.footsteps.reset()
    }
    this.setVolume()
    this.preload()
  }

  preload() { this.samples.preload(!this.muted && !document.hidden) }

  get diagnostics() { return { context: this.context?.state ?? 'inaktiv', ...this.samples.diagnostics } }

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
        this.samples.activate(context)
        this.ambience = new WeatherAudio(context, this.world, this.samples, (clip, mix) => this.trigger(clip, mix, true, 1500))
        this.setVolume()
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined)
    } catch { /* Audio is optional on constrained devices. */ }
  }

  weather(frame?: WeatherFrame, space?: AcousticSpace, world = '') {
    if (!frame || !space) {
      if (this.playing) this.epoch++
      this.playing = false
      this.space = undefined
      this.groundWeather = { wetness: 0, snowCover: 0 }
      this.footsteps.reset()
      this.ambience?.stop()
      if (this.context) this.world?.gain.setTargetAtTime(0, this.context.currentTime, .06)
      return
    }
    if (!this.playing && this.context) this.world?.gain.setTargetAtTime(1, this.context.currentTime, .06)
    this.playing = true
    this.space = space
    this.groundWeather = frame
    if (!this.muted && this.context?.state === 'running') this.ambience?.sync(frame, space, world)
  }

  move(player: PlayerController, world: World, fast: boolean) {
    if (this.muted || this.context?.state !== 'running') return
    const step = this.footsteps.update(player, world.read, fast)
    if (step) this.footfall(step, player.pose.position, world)
  }

  resetMovement() { this.footsteps.reset() }

  achievement(tier: 1 | 2 | 3) {
    this.trigger(awardClips[tier - 1], { gain: .67 + tier * .08 }, false, 1500)
  }

  resonate(frequency: number, source: Source) {
    const { context, samples, world } = this
    if (!context || context.state !== 'running' || !world || this.muted || document.hidden) return
    const { gain, pan } = this.spatial(source)
    if (gain === 0) return
    const note = this.resonances.get(frequency) ?? resonanceNote(context, frequency)
    this.resonances.set(frequency, note)
    samples.play(note, world, { gain: gain * .52, pan, cutoff: this.space?.submerged ? 630 : undefined })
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

  private footfall({ ground, event, strength }: Footstep, position: Vec3, world: World) {
    const swimming = event === 'splash' || event === 'wade'
    const profile = swimming ? blockAudioProfiles.water : event === 'climb' ? blockAudioProfiles.wood : blockAudio(ground?.id ?? -1)
    const conditions = swimming || event === 'climb' ? { wetness: 0, snowCover: 0, pooled: false }
      : groundWeather(world, position, ground, this.groundWeather, profile)
    const weight = event === 'land' ? 1.35 : 1
    const cutoff = this.space?.submerged ? 640 : event === 'land' ? 2_150 : event === 'wade' ? 3_300 : undefined
    const rate = (event === 'land' ? .83 : 1) * (.94 + Math.random() * .14)
    for (const layer of footstepLayers(profile, conditions)) {
      if (layer.weight <= .04) continue
      this.trigger(this.selection.surface(layer.sample),
        { gain: strength * surfaces[layer.sample] * weight * layer.weight, rate, cutoff }, true)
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
    if (!context || !output || this.muted || document.hidden) return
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
