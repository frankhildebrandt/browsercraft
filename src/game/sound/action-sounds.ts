import { ring } from 'slop3.js/audio/partials'
import { generator, monoBuffer, normalize, pole } from 'slop3.js/audio/signal'

/**
 * Small synthesized sounds of the own figure and its interface: the glider catching air, the glider folding, a step
 * along the hotbar, and news about a quest.
 */
export const ACTION_SOUNDS = ['unfold', 'fold', 'tick', 'quest'] as const
export type ActionSound = typeof ACTION_SOUNDS[number]

/** Length in seconds, level and the fade at the end of every sound. */
const shapes: Readonly<Record<ActionSound, { readonly length: number; readonly peak: number; readonly fade: number }>> = {
  unfold: { length: .46, peak: .6, fade: .1 },
  fold: { length: .28, peak: .5, fade: .06 },
  tick: { length: .045, peak: .4, fade: .012 },
  quest: { length: .8, peak: .42, fade: .16 },
}

/** Partials of a small wooden bar with their levels and damping per second. */
const BAR = [[1, .8, 7], [3.93, .16, 22], [9.2, .05, 40]] as const
const QUEST_NOTES = [[0, 587], [.1, 784], [.2, 988]] as const

/** Synthesize the sound `kind` at `sampleRate`; every sound starts at once and ends in silence. */
export function actionSamples(kind: ActionSound, sampleRate: number) {
  const { length, peak, fade } = shapes[kind]
  const random = generator(ACTION_SOUNDS.indexOf(kind) * 97 + 41)
  const data = new Float32Array(Math.floor(sampleRate * length))
  const voice = voices[kind](sampleRate, random)
  for (let i = 0; i < data.length; i++) data[i] = voice(i / sampleRate)
  return normalize(data, peak, sampleRate * fade)
}

type Voice = (time: number) => number

/** Cloth under load: dull noise that flaps `rate` times per second and calms down at `damping`. */
function cloth(sampleRate: number, random: () => number, cutoff: number, rate: number, damping: number): Voice {
  let low = 0
  return time => {
    low += (random() * 2 - 1 - low) * pole(cutoff, sampleRate)
    const flap = .35 + .65 * Math.abs(Math.sin(Math.PI * rate * time)) ** 3
    return low * flap * Math.min(1, time / .006) * Math.exp(-time * damping)
  }
}

const voices: Readonly<Record<ActionSound, (sampleRate: number, random: () => number) => Voice>> = {
  unfold: (sampleRate, random) => cloth(sampleRate, random, 1_900, 13, 7),
  fold: (sampleRate, random) => cloth(sampleRate, random, 1_100, 19, 12),
  tick: () => time => Math.sin(2 * Math.PI * 1_650 * time) * Math.exp(-time * 150),
  quest: () => time => QUEST_NOTES.reduce((sum, [onset, hertz]) =>
    sum + ring(time - onset, hertz, BAR) * Math.max(0, Math.min(1, (time - onset) / .004)), 0),
}

/** Render the sound `kind` into a reusable mono buffer for `context`. */
export const actionSound = (context: BaseAudioContext, kind: ActionSound) => monoBuffer(context, actionSamples(kind, context.sampleRate))
