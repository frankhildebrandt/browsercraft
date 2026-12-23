import { stereoField } from 'slop3.js/audio/spatial'
import { blockAudioProfiles, type AudioMaterial } from '../blocks/block-audio'
import type { IslandBiome } from '../world/biomes'
import type { Vec3 } from '../world/grid'
import type { WeatherFrame } from '../world/weather'
import type { World } from '../world/world'
import type { PlayerController, Pose } from './player'
import { Footsteps, type Footstep } from './sound/footsteps'
import { footstepLayers, groundWeather, type GroundWeather } from './sound/footing'
import { AudioMixer } from './sound/audio-mixer'
import { BiomeSoundtrack, type SoundtrackCue } from './sound/biome-soundtrack'
import { coinChime } from './sound/coin-chime'
import { munch } from './sound/munch'
import { blastBoom } from './sound/blast-boom'
import { actionSound, type ActionSound } from './sound/action-sounds'
import { combatSound, type CombatSound } from './sound/combat-sounds'
import { fuseHiss } from './sound/fuse-hiss'
import { readAudioLevels, type AudioChannel, type AudioSettings } from './sound/mix-settings'
import type { InstrumentVoice } from '../blocks/block-type'
import { organNote } from './sound/organ-note'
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

const MUNCH_VARIANTS = 3
/** Distances in blocks at which a blast and a burning fuse fade out completely. */
const BLAST_HEARING = 90
const FUSE_HEARING = 18
const COMBAT_HEARING = 34
/** Level of every combat sound; what happens to the own character is the loudest. */
const combatLevels: Readonly<Record<CombatSound, number>> = { blow: .62, cut: .56, thud: .58, shot: .5, draw: .4, spell: .54,
  charge: .34, cast: .42, fire: .6, frost: .54, storm: .66, venom: .52, hurt: .7, mend: .6, proc: .5, quake: .85, whiff: .34, fall: .6, deny: .34,
  snap: .56, rush: .6, defeat: .8, growl: .6, roar: .72, chitter: .5, gurgle: .5, unsheathe: .44, stow: .4, heart: .6, alarm: .5 }
/** A critical hit sounds fuller; every other hit varies a little in pitch, so a series never sounds mechanical. */
const CRITICAL = { gain: 1.25, rate: .82 }
const PITCH_SPREAD = .12
/** Channel and level of every small sound of the own figure and its interface. */
const actionMix: Readonly<Record<ActionSound, { readonly channel: AudioChannel; readonly level: number }>> = {
  unfold: { channel: 'movement', level: .6 }, fold: { channel: 'movement', level: .5 },
  tick: { channel: 'ui', level: .2 }, quest: { channel: 'ui', level: .5 },
}

const varied = (rate: number) => rate * (1 + (Math.random() - .5) * PITCH_SPREAD)
const ORGAN_HEARING = 64
const HEARING = 13

export class Sound {
  private context?: AudioContext
  private mixer?: AudioMixer
  private readonly samples = new SampleBank()
  private ambience?: WeatherAudio
  private music?: BiomeSoundtrack | null
  private soundtrackPlaying = false
  private readonly selection = new SampleSelection()
  private readonly footsteps = new Footsteps()
  private readonly resonances = new Map<string, AudioBuffer>()
  private coinBuffer?: AudioBuffer
  private readonly munches: AudioBuffer[] = []
  private nextMunch = 0
  private boomBuffer?: AudioBuffer
  private hissBuffer?: AudioBuffer
  private readonly combatBuffers: Partial<Record<CombatSound, AudioBuffer>> = {}
  private readonly actionBuffers: Partial<Record<ActionSound, AudioBuffer>> = {}
  private settings: AudioSettings = { volume: .55, muted: false, audioLevels: readAudioLevels(undefined) }
  private epoch = 0
  private playing = false
  private space?: AcousticSpace
  private groundWeather: GroundWeather = { wetness: 0, snowCover: 0 }
  private nextVario = 0

  configure({ volume, muted, audioLevels }: AudioSettings) {
    this.settings = { volume, muted, audioLevels }
    if (muted) {
      this.epoch++
      this.ambience?.stop()
      this.footsteps.reset()
    } else if (!audioLevels.ambient) this.ambience?.stop()
    this.mixer?.configure(this.settings)
    this.syncSoundtrack()
    this.preload()
  }

  preload() { this.samples.preload(!this.settings.muted && !document.hidden) }

  get diagnostics() { return { context: this.context?.state ?? 'inaktiv', ...this.samples.diagnostics } }

  activate() {
    try {
      if (!this.context) {
        const context = this.context = new AudioContext()
        const mixer = this.mixer = new AudioMixer(context, this.settings)
        if (this.playing) mixer.playWorld(true)
        this.samples.activate(context)
        this.ambience = new WeatherAudio(context, mixer.output('ambient', true)!, this.samples,
          (clip, mix) => this.trigger(clip, mix, 'ambient', true, 1500))
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined)
      this.music?.activate()
    } catch { /* Audio is optional on constrained devices. */ }
  }

  setSoundtrackPlaying(playing: boolean) {
    this.soundtrackPlaying = playing
    this.syncSoundtrack()
  }

  stopSoundtrack() { this.music?.stop() }

  soundtrack(biome: IslandBiome, cue: SoundtrackCue) {
    if (!this.soundtrackEnabled) return
    if (this.music === undefined) {
      const output = this.mixer?.output('music', true)
      if (!output || !this.context) return
      try {
        const media = new Audio()
        this.context.createMediaElementSource(media).connect(output)
        this.music = new BiomeSoundtrack(media, new URL('api/soundtrack/', document.baseURI),
          import.meta.env.VITE_SOUNDTRACK_BASE_URL?.trim())
      } catch { this.music = null }
    }
    this.music?.select(biome, cue)
  }

  private get soundtrackEnabled() {
    const { muted, volume, audioLevels } = this.settings
    return this.soundtrackPlaying && !muted && volume > 0 && audioLevels.music > 0
  }

  private syncSoundtrack() { this.music?.setPaused(!this.soundtrackEnabled) }

  weather(frame?: WeatherFrame, space?: AcousticSpace, world = '') {
    if (!frame || !space) {
      if (this.playing) this.epoch++
      this.playing = false
      this.space = undefined
      this.groundWeather = { wetness: 0, snowCover: 0 }
      this.footsteps.reset()
      this.ambience?.stop()
      this.mixer?.playWorld(false)
      return
    }
    if (!this.playing) this.mixer?.playWorld(true)
    this.playing = true
    this.space = space
    this.groundWeather = frame
    if (!this.settings.muted && this.settings.audioLevels.ambient > 0 && this.context?.state === 'running') {
      this.ambience?.sync(frame, space, world)
    }
  }

  move(player: PlayerController, world: World, fast: boolean) {
    if (this.settings.muted || this.context?.state !== 'running') return
    this.variometer(player.flightReadout?.vertical)
    const step = this.footsteps.update(player, world.read, fast)
    if (step) this.footfall(step, player.pose.position, world)
  }

  resetMovement() {
    this.footsteps.reset()
    this.nextVario = 0
  }

  private variometer(vertical?: number) {
    if (vertical === undefined || vertical < .6) {
      this.nextVario = 0
      return
    }
    const context = this.context, output = this.mixer?.output('movement', true)
    if (!context || !output || !this.settings.audioLevels.movement || document.hidden) return
    const now = context.currentTime
    if (now < this.nextVario) return
    this.nextVario = now + .71 - vertical * .036
    const note = context.createOscillator(), envelope = context.createGain()
    note.frequency.value = 375 + vertical * 37
    envelope.gain.setValueAtTime(0, now)
    envelope.gain.linearRampToValueAtTime(.046, now + .015)
    envelope.gain.linearRampToValueAtTime(0, now + .095)
    note.connect(envelope).connect(output)
    note.onended = () => { note.disconnect(); envelope.disconnect() }
    note.start(now)
    note.stop(now + .1)
  }

  achievement(tier: 1 | 2 | 3) {
    this.trigger(awardClips[tier - 1], { gain: .67 + tier * .08 }, 'ui', false, 1500)
  }

  /** Ring the synthesized coin chime of a Taler gain on the interface channel, which also plays in menus. */
  coin() {
    const { context, samples, mixer, settings } = this
    const output = mixer?.output('ui', false)
    if (!context || context.state !== 'running' || !output || settings.muted || !settings.audioLevels.ui || document.hidden) return
    this.coinBuffer ??= coinChime(context)
    samples.play(this.coinBuffer, output, { gain: .42 }, true)
  }

  /** Play one synthesized bite on the action channel; the `swallow` that finishes an item sounds lower and fuller. */
  munch(swallow = false) {
    const { context, samples, mixer, settings } = this
    const output = mixer?.output('actions', true)
    if (!context || context.state !== 'running' || !output || settings.muted || !settings.audioLevels.actions || document.hidden) return
    const variant = this.nextMunch++ % MUNCH_VARIANTS
    const buffer = this.munches[variant] ??= munch(context, variant)
    samples.play(buffer, output, { gain: swallow ? .5 : .36, rate: (swallow ? .78 : .94) + Math.random() * .12 })
  }

  /** Play the synthesized blast of a charge, heard across a large part of the island and muffled under water. */
  blast(source: Source) {
    const context = this.context
    if (context) this.playSynth(this.boomBuffer ??= blastBoom(context), source, BLAST_HEARING, .95)
  }

  /** Play the hiss of a charge's fuse from where it burns. */
  fuse(source: Source) {
    const context = this.context
    if (context) this.playSynth(this.hissBuffer ??= fuseHiss(context), source, FUSE_HEARING, .5)
  }

  /** Play a sound of a fight: from `source` in the world, or right at the listener for what happens to the own figure. */
  combat(kind: CombatSound, source?: Source, critical = false) {
    const context = this.context
    if (!context) return
    const { gain, rate } = critical ? CRITICAL : { gain: 1, rate: 1 }
    this.playSynth(this.combatBuffers[kind] ??= combatSound(context, kind), source, COMBAT_HEARING, combatLevels[kind] * gain, varied(rate))
  }

  /** Play a small sound of the own figure or its interface. */
  action(kind: ActionSound) {
    const { context, samples, mixer, settings } = this
    const { channel, level } = actionMix[kind]
    const output = mixer?.output(channel, channel !== 'ui')
    if (!context || context.state !== 'running' || !output || settings.muted || !settings.audioLevels[channel] || document.hidden) return
    samples.play(this.actionBuffers[kind] ??= actionSound(context, kind), output, { gain: level, rate: varied(1) }, channel === 'ui')
  }

  /** Play a synthesized `buffer` on the action channel from `source`, fading out at `hearing` blocks; without a source it is not placed. */
  private playSynth(buffer: AudioBuffer, source: Source | undefined, hearing: number, level: number, rate = 1) {
    const { context, samples, mixer, settings } = this
    const output = mixer?.output('actions', true)
    if (!context || context.state !== 'running' || !output || settings.muted || !settings.audioLevels.actions || document.hidden) return
    const { gain, pan } = source ? this.spatial(source, hearing) : { gain: 1, pan: 0 }
    if (gain > 0) samples.play(buffer, output, { gain: gain * level, pan, rate, cutoff: this.space?.submerged ? 500 : undefined })
  }

  resonate(frequency: number, source: Source, voice: InstrumentVoice = 'bowl') {
    const { context, samples, mixer, settings } = this
    const output = mixer?.output('actions', true)
    if (!context || context.state !== 'running' || !output || settings.muted || !settings.audioLevels.actions || document.hidden) return
    const { gain, pan } = this.spatial(source, voice === 'pipe' ? ORGAN_HEARING : HEARING)
    if (gain === 0) return
    const key = voice + frequency
    const note = this.resonances.get(key) ?? (voice === 'pipe' ? organNote : resonanceNote)(context, frequency)
    this.resonances.set(key, note)
    samples.play(note, output, { gain: gain * .52, pan, cutoff: this.space?.submerged ? 630 : undefined })
  }

  play(kind: Cue, id?: number, source?: Source) {
    const material = id === undefined ? 'stone' : blockSound(id)
    const position = source ? this.spatial(source) : undefined
    if (position && position.gain === 0) return
    const gain = (position?.gain ?? 1) * (kind === 'ui' ? .39 : kind === 'pickup' ? .52 : .72)
    const dry = { gain, pan: position?.pan }
    if (kind === 'mine' || kind === 'place') {
      const clip = kind === 'mine' ? this.miningClip(material) : this.selection.surface(material)
      this.trigger(clip, { ...dry, rate: (kind === 'place' ? .86 : 1.08) * (.96 + Math.random() * .08),
        cutoff: this.space?.submerged ? 630 : kind === 'place' ? 2_800 : undefined }, 'actions', true)
    } else {
      const inWorld = kind === 'open' || kind === 'close' || kind === 'fire'
      const clip = (kind === 'open' || kind === 'close') && material === 'metal' ? 'latch' : cues[kind]
      this.trigger(clip, { ...dry, cutoff: inWorld && this.space?.submerged ? 650 : undefined },
        kind === 'ui' ? 'ui' : 'actions', inWorld)
    }
  }

  /** Play one stroke at the block `id` that is not broken yet, softer than the sound of breaking it. */
  chip(id: number, source: Source) {
    const { gain, pan } = this.spatial(source)
    if (gain) this.trigger(this.miningClip(blockSound(id)), { gain: gain * .3, pan, rate: varied(1.02),
      cutoff: this.space?.submerged ? 630 : 3_600 }, 'actions', true)
  }

  private miningClip(material: AudioMaterial): Clip {
    return material === 'wood' ? 'chop' : material === 'stone' ? 'strike' : this.selection.surface(material)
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
        { gain: strength * surfaces[layer.sample] * weight * layer.weight, rate, cutoff }, 'movement', true)
    }
  }

  private spatial({ cell, listener }: Source, hearing = HEARING) {
    return stereoField([cell[0] + .5, cell[1] + .5, cell[2] + .5], listener.position, listener.yaw, hearing)
  }

  private trigger(clip: Clip, mix: Mix, channel: AudioChannel, inWorld: boolean, patience = 330) {
    const samples = this.samples, context = this.context, output = this.mixer?.output(channel, inWorld)
    if (!context || !output || this.settings.muted || this.settings.audioLevels[channel] === 0 || document.hidden) return
    const epoch = this.epoch, deadline = performance.now() + patience
    const play = (buffer: AudioBuffer | undefined) => {
      if (buffer && !this.settings.muted && this.settings.audioLevels[channel] > 0 && !document.hidden &&
        epoch === this.epoch && performance.now() <= deadline) {
        samples.play(buffer, output, mix, !inWorld)
      }
    }
    const buffer = samples.get(clip)
    if (buffer && context.state === 'running') play(buffer)
    else void samples.load(clip).then(play)
  }
}
