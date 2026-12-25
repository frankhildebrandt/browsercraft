import { generator, monoBuffer, normalize, pole, sweep } from 'slop3.js/audio/signal'

const TURN = 2 * Math.PI

/** What a voice is made of: white noise and one-pole filters that remember their state. */
interface Tools {
  /** Fresh noise from -1 to 1. */
  noise(): number
  /** Noise or tone `value` below `hertz`, through the filter `slot`. */
  below(value: number, hertz: number, slot?: number): number
}

interface Recipe {
  /** Seconds, level and the fade at the end. */
  readonly length: number
  readonly peak: number
  readonly fade: number
  /** The sound at `time` seconds after its start. */
  readonly voice: (time: number, tools: Tools) => number
}

const tone = (hertz: number, time: number) => Math.sin(TURN * hertz * time)
const decay = (time: number, rate: number) => Math.exp(-time * rate)
/** From 0 at the start to 1 after `seconds`. */
const rise = (time: number, seconds: number) => Math.min(1, time / seconds)
/** A bell of `hertz` struck at `start`. */
const bell = (time: number, start: number, hertz: number, rate = 8) => time < start ? 0
  : (tone(hertz, time - start) + tone(hertz * 2.01, time - start) * .25) * decay(time - start, rate) * rise(time - start, .008)

/** Synthesized effects and immediate fallbacks for calls that have not loaded yet. */
const voices = {
  /** A dull thud with the short crack of leather or hide on top. */
  blow: { length: .17, peak: .62, fade: .03, voice: (time, { noise, below }) =>
    sweep(time, 190, 72, 34) * decay(time, 30) + below(noise(), 2_200) * decay(time, 70) * .8 },
  /** A blade bites: ringing steel over a cut. */
  cut: { length: .26, peak: .56, fade: .06, voice: (time, { noise, below }) => {
    const hiss = noise() - below(noise(), 2_600)
    return hiss * decay(time, 34) * .55 + sweep(time, 210, 84, 30) * decay(time, 32) * .8 +
      (tone(2_730, time) * .3 + tone(4_110, time) * .2 + tone(1_640, time) * .26) * decay(time, 19) * rise(time, .002)
  } },
  /** An arrow or a stone strikes home. */
  thud: { length: .18, peak: .56, fade: .03, voice: (time, { noise, below }) =>
    sweep(time, 320, 96, 46) * decay(time, 34) + below(noise(), 3_400) * decay(time, 95) * .9 + tone(410, time) * decay(time, 44) * .3 },
  /** The string snaps back, the arrow hisses away. */
  shot: { length: .2, peak: .42, fade: .04, voice: (time, { noise, below }) => {
    const low = below(noise(), 900 + 5_200 * rise(time, .08))
    return (low - below(low, 480, 1)) * decay(time, 22) * rise(time, .004) + tone(228, time) * decay(time, 46) * .5
  } },
  /** Wood and string creak under the draw. */
  draw: { length: .42, peak: .32, fade: .08, voice: (time, { noise, below }) => {
    const creak = Math.max(0, tone(23 + time * 26, time)) ** 6
    return (below(noise(), 1_500) - below(noise(), 420, 1)) * creak * rise(time, .03) * decay(time, 4.5) + tone(150 + time * 140, time) * creak * .14 * decay(time, 5)
  } },
  /** Two voices a hair apart rise and shimmer, with a breath of sparks: ley power strikes. */
  spell: { length: .36, peak: .4, fade: .08, voice: (time, { noise, below }) => {
    const shimmer = .7 + .3 * tone(21, time), hiss = noise()
    return (sweep(time, 520, 940, 9) + sweep(time, 527, 951, 9) * .8) * shimmer * decay(time, 9) * rise(time, .012) +
      (hiss - below(hiss, 3_000)) * decay(time, 16) * .25
  } },
  /** Power gathers around a caster. */
  charge: { length: .66, peak: .32, fade: .2, voice: (time, { noise, below }) => {
    const swell = rise(time, .16) * decay(time, 3.2)
    return (sweep(time, 190, 420, 3) + sweep(time, 286, 634, 3) * .6 + tone(95, time) * .7) * (.75 + .25 * tone(13, time)) * swell +
      (below(noise(), 2_400) - below(noise(), 700, 1)) * swell * .5
  } },
  /** A spell leaves the hands. */
  cast: { length: .3, peak: .42, fade: .07, voice: (time, { noise, below }) => {
    const air = below(noise(), 500 + 4_200 * decay(time, 11))
    return (air - below(air, 260, 1)) * rise(time, .012) * decay(time, 10) * 1.4 + sweep(time, 760, 250, 12) * decay(time, 14) * .5
  } },
  /** Flames burst open and crackle. */
  fire: { length: .6, peak: .62, fade: .16, voice: (time, { noise, below }) => {
    const crackle = noise()
    return below(crackle, 260 + 2_400 * decay(time, 13)) * decay(time, 7.5) * 2 + sweep(time, 118, 44, 13) * decay(time, 9) +
      (Math.abs(noise()) > .986 ? crackle * 1.1 : 0) * decay(time, 5)
  } },
  /** Ice cracks and chimes. */
  frost: { length: .5, peak: .46, fade: .12, voice: (time, { noise, below }) => {
    const hiss = noise()
    return (hiss - below(hiss, 4_200)) * decay(time, 38) * .7 + bell(time, 0, 2_093, 13) * .5 + bell(time, .045, 2_794, 15) * .4 +
      bell(time, .1, 3_520, 17) * .3 + sweep(time, 240, 110, 30) * decay(time, 30) * .5
  } },
  /** Lightning tears the air and rolls away. */
  storm: { length: .66, peak: .68, fade: .18, voice: (time, { noise, below }) => {
    const tear = noise()
    return tear * decay(time, 48) + (tear * (.5 + .5 * Math.sign(tone(61, time)))) * decay(time, 17) * .45 +
      below(noise(), 190, 1) * 3.4 * decay(time, 5.5) + sweep(time, 96, 36, 8) * decay(time, 7)
  } },
  /** Something wet and foul bursts. */
  venom: { length: .34, peak: .48, fade: .07, voice: (time, { noise, below }) => {
    const wobble = 260 + 190 * tone(17, time)
    return below(noise(), 900) * decay(time, 26) * 1.1 + tone(wobble, time) * decay(time, 13) * .5 * rise(time, .006) + sweep(time, 420, 120, 15) * decay(time, 16) * .5
  } },
  /** A blow against the own body: low and close. */
  hurt: { length: .22, peak: .6, fade: .05, voice: (time, { noise, below }) =>
    sweep(time, 120, 52, 26) * decay(time, 20) + below(noise(), 520) * decay(time, 42) * .9 },
  /** Two soft bells, the second a fifth above the first. */
  mend: { length: .55, peak: .34, fade: .12, voice: time => bell(time, 0, 659) + bell(time, .11, 988) * .85 },
  /** Three quick bright notes: luck is on your side. */
  proc: { length: .48, peak: .36, fade: .12, voice: time => bell(time, 0, 880, 12) + bell(time, .06, 1_319, 11) * .9 + bell(time, .12, 1_760, 10) * .7 },
  /** The ground rumbles under a heavy impact. */
  quake: { length: .62, peak: .7, fade: .16, voice: (time, { noise, below }) => {
    const low = below(noise(), 160)
    return low * 3 * decay(time, 6) + below(low, 60, 1) * 2 + sweep(time, 74, 38, 9) * decay(time, 7)
  } },
  /** The air parts before the blade and closes behind it. */
  whiff: { length: .24, peak: .34, fade: .06, voice: (time, { noise, below }) => {
    const low = below(noise(), 700 + 2_600 * Math.exp(-(((time - .06) / .05) ** 2)))
    return (low - below(low, 420, 1)) * rise(time, .03) * decay(time, 13)
  } },
  /** Two dull knocks, the second lower: not possible now. */
  deny: { length: .2, peak: .34, fade: .04, voice: (time, { noise, below }) => {
    const second = Math.max(0, time - .085)
    return tone(196, time) * decay(time, 42) + (time > .085 ? tone(147, second) * decay(second, 36) : 0) + below(noise(), 700) * decay(time, 80) * .5
  } },
  /** A spell bursts before it is done: glass cracks and the power runs out. */
  snap: { length: .42, peak: .5, fade: .1, voice: (time, { noise, below }) => {
    const hiss = noise()
    return (hiss - below(hiss, 3_200)) * decay(time, 30) * .8 + (tone(2_350, time) * .3 + tone(3_170, time) * .22) * decay(time, 24) +
      sweep(time, 620, 90, 9) * decay(time, 10) * .6
  } },
  /** A low bell tolls once. */
  defeat: { length: 1.08, peak: .6, fade: .4, voice: time => (tone(98, time) + tone(196.6, time) * .5 + tone(233, time) * .4 + tone(294, time) * .22 +
    tone(466, time) * .12 * decay(time, 4)) * rise(time, .006) * decay(time, 2.2) },
  /** Heavy steps in a run while the wind rises. */
  rush: { length: .62, peak: .56, fade: .14, voice: (time, { noise, below }) => {
    const step = time % .15, low = below(noise(), 420 + 2_400 * rise(time, .45))
    return (low - below(low, 240, 1)) * rise(time, .3) * decay(Math.max(0, time - .4), 9) * 1.1 + sweep(step, 130, 58, 30) * decay(step, 32) * .9
  } },
  /** A beast bares its teeth. */
  growl: { length: .7, peak: .52, fade: .16, voice: (time, { noise, below }) => {
    const pitch = 82 + 26 * Math.sin(Math.min(1, time / .5) * Math.PI), throat = .45 + .55 * Math.max(0, tone(27, time))
    const rasp = below(noise(), 1_100) - below(noise(), 260, 1)
    return (Math.tanh(tone(pitch, time) * 2.4) * .5 + tone(pitch * 2.02, time) * .3 + rasp * 1.3) * throat * rise(time, .07) * decay(time, 2.6)
  } },
  /** A giant roars from deep in its chest. */
  roar: { length: 1.05, peak: .62, fade: .26, voice: (time, { noise, below }) => {
    const pitch = 62 + 34 * rise(time, .16) - 30 * rise(time, 1), throat = .6 + .4 * tone(19, time)
    return (Math.tanh(tone(pitch, time) * 3) * .6 + Math.tanh(tone(pitch * 1.51, time) * 2) * .3 + below(noise(), 760) * 1.7) * throat * rise(time, .1) * decay(time, 1.9)
  } },
  /** Claws and shells rattle. */
  chitter: { length: .46, peak: .42, fade: .08, voice: (time, { noise, below }) => {
    const click = Math.max(0, tone(24 + 10 * time, time)) ** 10, hiss = noise()
    return ((hiss - below(hiss, 2_400)) * .9 + tone(1_420, time) * .4 + tone(2_260, time) * .25) * click * rise(time, .02) * decay(time, 3.4)
  } },
  /** Something soft swells and bubbles. */
  gurgle: { length: .52, peak: .44, fade: .1, voice: time => {
    const beat = time % .13, turn = Math.floor(time / .13)
    return sweep(beat, 170 + turn * 46, 420 + turn * 60, 16) * decay(beat, 15) * rise(beat, .012) * decay(time, 1.6)
  } },
  /** A heavy body gives way and settles. */
  fall: { length: .5, peak: .62, fade: .12, voice: (time, { noise, below }) =>
    sweep(time, 128, 41, 12) * decay(time, 9) + below(noise(), 340) * 1.6 * decay(time, 15) },
  /** Steel slides out of its sheath and rings free. */
  unsheathe: { length: .5, peak: .36, fade: .14, voice: (time, { noise, below }) => {
    const slide = noise(), pull = rise(time, .05) * decay(Math.max(0, time - .1), 26)
    return (slide - below(slide, 2_200 + 2_600 * rise(time, .12))) * pull * .7 +
      (time < .09 ? 0 : (tone(3_140, time) * .3 + tone(4_720, time) * .18 + tone(1_890, time) * .22) * decay(time - .09, 13) * rise(time - .09, .004))
  } },
  /** Leather and cloth rustle, then a soft knock: a weapon is taken in hand or put away. */
  stow: { length: .34, peak: .32, fade: .08, voice: (time, { noise, below }) => {
    const rustle = below(noise(), 1_900) - below(noise(), 500, 1), knock = Math.max(0, time - .11)
    return rustle * rise(time, .02) * decay(time, 12) * (.7 + .3 * tone(31, time)) + (time < .11 ? 0 : sweep(knock, 240, 120, 30) * decay(knock, 34) * .5)
  } },
  /** Two muffled beats close to the ear, the second softer. */
  heart: { length: .44, peak: .5, fade: .1, voice: (time, { noise, below }) => {
    const beat = (since: number) => since < 0 ? 0 : (sweep(since, 104, 58, 22) + sweep(since, 208, 116, 22) * .35) * decay(since, 19) * rise(since, .006)
    return beat(time) + beat(time - .17) * .6 + below(noise(), 180) * decay(time, 26) * .5
  } },
  /** Two short horn calls, the second higher: someone has to watch out. */
  alarm: { length: .4, peak: .42, fade: .1, voice: time => {
    const call = (since: number, hertz: number) => since < 0 ? 0 : (Math.tanh(tone(hertz, since) * 1.8) * .7 + tone(hertz * 2, since) * .25) * rise(since, .012) * decay(since, 11)
    return call(time, 311) + call(time - .12, 466) * .85
  } },
} as const satisfies Readonly<Record<string, Recipe>>

const recipes = { ...voices, snort: voices.growl, bellow: voices.roar }
export type CombatSound = keyof typeof recipes
export const COMBAT_SOUNDS = Object.keys(recipes) as readonly CombatSound[]

/** Synthesize the combat sound `kind` at `sampleRate`; every sound starts at once and ends in silence. */
export function combatSamples(kind: CombatSound, sampleRate: number) {
  const { length, peak, fade, voice }: Recipe = recipes[kind]
  const random = generator(COMBAT_SOUNDS.indexOf(kind) * 131 + 17)
  const filters = [0, 0]
  const tools: Tools = {
    noise: () => random() * 2 - 1,
    below: (value, hertz, slot = 0) => filters[slot] += (value - filters[slot]) * pole(hertz, sampleRate),
  }
  const data = new Float32Array(Math.floor(sampleRate * length))
  for (let i = 0; i < data.length; i++) data[i] = voice(i / sampleRate, tools)
  return normalize(data, peak, sampleRate * fade)
}

/** Render the combat sound `kind` into a reusable mono buffer for `context`. */
export const combatSound = (context: BaseAudioContext, kind: CombatSound) => monoBuffer(context, combatSamples(kind, context.sampleRate))
