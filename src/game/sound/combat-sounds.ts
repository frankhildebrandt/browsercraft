import { generator, monoBuffer, normalize, pole } from './synth-noise'

/**
 * The sounds of a fight, all synthesized: a weapon that lands, a shot leaving the string, a spell that strikes, a hit
 * the own character takes, healing, and the ground shaking under an area ability.
 */
export const COMBAT_SOUNDS = ['blow', 'shot', 'spell', 'hurt', 'mend', 'quake'] as const
export type CombatSound = typeof COMBAT_SOUNDS[number]

/** Length in seconds, level and the fade at the end of every sound. */
const shapes: Readonly<Record<CombatSound, { readonly length: number; readonly peak: number; readonly fade: number }>> = {
  blow: { length: .17, peak: .62, fade: .03 },
  shot: { length: .2, peak: .42, fade: .04 },
  spell: { length: .36, peak: .4, fade: .08 },
  hurt: { length: .22, peak: .6, fade: .05 },
  mend: { length: .55, peak: .34, fade: .12 },
  quake: { length: .62, peak: .7, fade: .16 },
}

const TURN = 2 * Math.PI

/** A sine whose pitch falls or rises from `from` to `to` hertz; `time` runs from 0 and `rate` sets how fast it gets there. */
function sweep(time: number, from: number, to: number, rate: number) {
  // The phase is the integral of the pitch, so the glide has no clicks.
  const glide = (1 - Math.exp(-time * rate)) / rate
  return Math.sin(TURN * (to * time + (from - to) * glide))
}

/** Synthesize the combat sound `kind` at `sampleRate`; every sound starts at once and ends in silence. */
export function combatSamples(kind: CombatSound, sampleRate: number) {
  const { length, peak, fade } = shapes[kind]
  const random = generator(COMBAT_SOUNDS.indexOf(kind) * 131 + 17)
  const data = new Float32Array(Math.floor(sampleRate * length))
  let low = 0, band = 0
  for (let i = 0; i < data.length; i++) {
    const time = i / sampleRate
    const noise = random() * 2 - 1
    let value = 0
    if (kind === 'blow') {
      // A dull thud with the short crack of leather or hide on top.
      low += (noise - low) * pole(2_200, sampleRate)
      value = sweep(time, 190, 72, 34) * Math.exp(-time * 30) + low * Math.exp(-time * 70) * .8
    } else if (kind === 'shot') {
      // The string snaps back, the arrow hisses away.
      low += (noise - low) * pole(900 + 5_200 * Math.min(1, time / .08), sampleRate)
      band += (low - band) * pole(480, sampleRate)
      value = (low - band) * Math.exp(-time * 22) * Math.min(1, time / .004) + Math.sin(TURN * 228 * time) * Math.exp(-time * 46) * .5
    } else if (kind === 'spell') {
      // Two voices a hair apart rise and shimmer, with a breath of sparks.
      low += (noise - low) * pole(3_000, sampleRate)
      const shimmer = .7 + .3 * Math.sin(TURN * 21 * time)
      value = (sweep(time, 520, 940, 9) + sweep(time, 527, 951, 9) * .8) * shimmer * Math.exp(-time * 9) * Math.min(1, time / .012) +
        (noise - low) * Math.exp(-time * 16) * .25
    } else if (kind === 'hurt') {
      // A blow against the own body: low and close.
      low += (noise - low) * pole(520, sampleRate)
      value = sweep(time, 120, 52, 26) * Math.exp(-time * 20) + low * Math.exp(-time * 42) * .9
    } else if (kind === 'mend') {
      // Two soft bells, the second a fifth above the first.
      const bell = (start: number, hertz: number) => time < start ? 0
        : (Math.sin(TURN * hertz * (time - start)) + Math.sin(TURN * hertz * 2.01 * (time - start)) * .25) *
          Math.exp(-(time - start) * 8) * Math.min(1, (time - start) / .008)
      value = bell(0, 659) + bell(.11, 988) * .85
    } else {
      // The ground rumbles under a heavy impact.
      low += (noise - low) * pole(160, sampleRate)
      band += (low - band) * pole(60, sampleRate)
      value = low * 3 * Math.exp(-time * 6) + band * 2 + sweep(time, 74, 38, 9) * Math.exp(-time * 7)
    }
    data[i] = value
  }
  return normalize(data, peak, sampleRate * fade)
}

/** Render the combat sound `kind` into a reusable mono buffer for `context`. */
export const combatSound = (context: BaseAudioContext, kind: CombatSound) => monoBuffer(context, combatSamples(kind, context.sampleRate))
