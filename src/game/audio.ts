import { stereoField } from 'slop3.js/audio/spatial'
import { blockAudioProfiles } from '../blocks/block-audio'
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
import { combatMix, type EffectMix } from './sound/combat-mix'
import { combatSound, type CombatSound } from './sound/combat-sounds'
import { fuseHiss } from './sound/fuse-hiss'
import { readAudioLevels, type AudioChannel, type AudioSettings } from './sound/mix-settings'
import type { InstrumentVoice } from '../blocks/block-type'
import { organNote } from './sound/organ-note'
import { UndergroundScore } from './sound/score/underground-score'
import { resonanceNote } from './sound/resonance'
import { SampleBank, type Mix } from './sound/sample-bank'
import { awardClips, cues, SampleSelection, stepLevels, type Clip, type Cue } from './sound/samples'
import { blockAudio, blockSound } from './sound/surfaces'
import { WeatherAudio, type AcousticSpace } from './weather-audio'

interface Source {
  cell: Vec3
  listener: Pose
}

const MUNCH_VARIANTS = 3
/** Distances in blocks at which a blast and a burning fuse fade out completely. */
const BLAST_HEARING = 90
const FUSE_HEARING = 18
const COMBAT_HEARING = 34
/** A critical hit sounds fuller; every other hit varies a little in pitch, so a series never sounds mechanical. */
const CRITICAL = { gain: 1.18, rate: .87 }
const PITCH_SPREAD = .09
/** Channel and level of every small sound of the own figure and its interface. */
const actionMix: Record<ActionSound, EffectMix & { channel: AudioChannel }> = {
  unfold: { channel: 'movement', level: .53, rate: 1, accent: 'sail-open' },
  fold: { channel: 'movement', level: .45, rate: 1.07, accent: 'sail-fold' },
  tick: { channel: 'ui', level: .16, rate: .74 },
  quest: { channel: 'ui', level: .4, rate: .94 },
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
  private score?: UndergroundScore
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
          [mixer.output('movement', true)!, mixer.output('actions', true)!],
          (clip, mix) => this.trigger(clip, mix, 'ambient', true, 1500))
        this.score = new UndergroundScore(context, mixer.caveMusic, underground => mixer.goUnderground(underground))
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
      const output = this.mixer?.islandMusic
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
    if (this.soundtrackEnabled && this.context?.state === 'running') this.score?.sync(space.cave)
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
    this.nextVario = now + Math.max(.16, .74 - vertical * .036)
    const note = context.createOscillator(), envelope = context.createGain()
    note.frequency.value = 375 + vertical * 37
    envelope.gain.setValueAtTime(0, now)
    envelope.gain.linearRampToValueAtTime(.032, now + .012)
    envelope.gain.linearRampToValueAtTime(0, now + .095)
    note.connect(envelope).connect(output)
    note.onended = () => { note.disconnect(); envelope.disconnect() }
    note.start(now)
    note.stop(now + .1)
  }

  achievement(tier: 1 | 2 | 3) {
    this.trigger(awardClips[tier - 1], { gain: .52 + tier * .06 }, 'ui', false, 1500)
  }

  /** Ring the synthesized coin chime of a Taler gain on the interface channel, which also plays in menus. */
  coin() {
    const { context, samples, mixer, settings } = this
    const output = mixer?.output('ui', false)
    if (!context || context.state !== 'running' || !output || settings.muted || !settings.audioLevels.ui || document.hidden) return
    this.coinBuffer ??= coinChime(context)
    samples.play(this.coinBuffer, output, { gain: .32, rate: varied(.82), cutoff: 7_200 }, true)
  }

  /** Alternate crisp bites over the jaw sound and lower the last bite as the player swallows. */
  munch(swallow = false) {
    const { context, samples, mixer, settings } = this
    const output = mixer?.output('actions', true)
    if (!context || context.state !== 'running' || !output || settings.muted || !settings.audioLevels.actions || document.hidden) return
    const bite = this.nextMunch++, variant = bite % MUNCH_VARIANTS
    const buffer = this.munches[variant] ??= munch(context, variant)
    samples.layered(buffer, output, { gain: swallow ? .46 : .38, rate: varied(swallow ? .8 : 1) },
      bite % 2 ? 'bite-b' : 'bite-a')
  }

  /** Play the synthesized blast of a charge, heard across a large part of the island and muffled under water. */
  blast(source: Source) {
    this.playEffect(context => this.boomBuffer ??= blastBoom(context), source, BLAST_HEARING,
      { level: .84, rate: varied(.96), accent: 'debris' })
  }

  /** Play the hiss of a charge's fuse from where it burns. */
  fuse(source: Source) {
    this.playEffect(context => this.hissBuffer ??= fuseHiss(context), source, FUSE_HEARING,
      { level: .45, rate: 1, accent: 'ignite' })
  }

  /** Play a sound of a fight: from `source` in the world, or right at the listener for what happens to the own figure. */
  combat(kind: CombatSound, source?: Source, critical = false) {
    const { gain, rate } = critical ? CRITICAL : { gain: 1, rate: 1 }
    const profile = combatMix[kind]
    const resolve = (context: AudioContext) => {
      const call = profile.voice && this.samples.creature(profile.voice)
      return call ?? (this.combatBuffers[kind] ??= combatSound(context, kind))
    }
    const mix = { level: profile.level * gain, rate: varied(profile.rate * rate), accent: profile.accent }
    this.playEffect(resolve, source, COMBAT_HEARING, mix, kind === 'alarm' || kind === 'defeat')
  }

  /** Play a small sound of the own figure or its interface. */
  action(kind: ActionSound) {
    const { context, samples, mixer, settings } = this
    const { channel, level, rate, accent } = actionMix[kind]
    const output = mixer?.output(channel, channel !== 'ui')
    if (!context || context.state !== 'running' || !output || settings.muted || !settings.audioLevels[channel] || document.hidden) return
    const buffer = this.actionBuffers[kind] ??= actionSound(context, kind)
    if (channel === 'ui') samples.play(buffer, output, { gain: level, rate: kind === 'tick' ? varied(rate) : rate }, true)
    else samples.layered(buffer, output, { gain: level, rate: varied(rate) }, accent)
  }

  /** Only select a take or render a fallback when the source is audible. */
  private playEffect(resolve: (context: AudioContext) => AudioBuffer, source: Source | undefined, hearing: number,
    mix: EffectMix, alert = false) {
    const { context, samples, mixer, settings } = this
    const output = mixer?.output('actions', true)
    if (!context || context.state !== 'running' || !output || settings.muted || !settings.audioLevels.actions || document.hidden) return
    const { gain, pan } = source ? this.spatial(source, hearing) : { gain: 1, pan: 0 }
    if (!gain) return
    const buffer = resolve(context)
    const cutoff = this.space?.submerged ? 500 : 1_600 + 9_400 * gain
    const voice = { gain: gain * mix.level, pan, rate: mix.rate, cutoff }
    if (alert) {
      mixer?.duckMusic()
      samples.play(buffer, output, voice, true)
    } else samples.layered(buffer, output, voice, mix.accent)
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
    const cutoff = this.space?.submerged ? 630 : 3_000 + 7_000 * gain
    samples.play(note, output, { gain: gain * (voice === 'pipe' ? .4 : .46), pan, cutoff })
  }

  play(kind: Cue, id?: number, source?: Source) {
    const material = id === undefined ? 'stone' : blockSound(id)
    const position = source ? this.spatial(source) : undefined
    if (position && position.gain === 0) return
    const gain = (position?.gain ?? 1) * (kind === 'ui' ? .34 : kind === 'pickup' ? .4 : .66)
    const dry = { gain, pan: position?.pan }
    if (kind === 'mine' || kind === 'place') {
      const clip = this.selection.block(material, kind)
      this.trigger(clip, { ...dry, rate: varied(kind === 'place' ? .94 : 1.03),
        cutoff: this.space?.submerged ? 630 : kind === 'place' ? 4_300 : 9_000 }, 'actions', true)
    } else {
      const inWorld = kind === 'open' || kind === 'close' || kind === 'fire'
      const clip = (kind === 'open' || kind === 'close') && material === 'metal' ? 'latch' : cues[kind]
      this.trigger(clip, { ...dry, rate: varied(kind === 'close' ? .9 : 1), cutoff: inWorld && this.space?.submerged ? 650 : undefined },
        kind === 'ui' ? 'ui' : 'actions', inWorld)
    }
  }

  /** Play one stroke at the block `id` that is not broken yet, softer than the sound of breaking it. */
  chip(id: number, source: Source) {
    const { gain, pan } = this.spatial(source)
    if (gain) this.trigger(this.selection.block(blockSound(id), 'chip'), { gain: gain * .42, pan, rate: varied(1.05),
      cutoff: this.space?.submerged ? 630 : 3_600 }, 'actions', true)
  }

  private footfall({ ground, event, strength }: Footstep, position: Vec3, world: World) {
    if (event === 'splash') {
      this.trigger('plunge', { gain: strength * .76, rate: varied(.96),
        cutoff: this.space?.submerged ? 1_200 : undefined }, 'movement', true)
      return
    }
    const swimming = event === 'wade'
    const profile = swimming ? blockAudioProfiles.water : event === 'climb' ? blockAudioProfiles.wood : blockAudio(ground?.id ?? -1)
    const conditions = swimming || event === 'climb' ? { wetness: 0, snowCover: 0, pooled: false }
      : groundWeather(world, position, ground, this.groundWeather, profile)
    const weight = event === 'land' ? 1.35 : .89 + Math.random() * .18
    const cutoff = this.space?.submerged ? 640 : event === 'land' ? 2_150 : event === 'wade' ? 3_300 : undefined
    const rate = varied(event === 'land' ? .84 : 1)
    for (const layer of footstepLayers(profile, conditions)) {
      if (layer.weight <= .04) continue
      this.trigger(this.selection.surface(layer.sample),
        { gain: strength * stepLevels[layer.sample] * weight * Math.sqrt(layer.weight), rate, cutoff }, 'movement', true, 110)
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
        if (channel === 'ui' && clip !== cues.ui) this.mixer?.duckMusic()
        samples.play(buffer, output, mix, !inWorld)
      }
    }
    const buffer = samples.get(clip)
    if (buffer && context.state === 'running') play(buffer)
    else void samples.load(clip).then(play)
  }
}
