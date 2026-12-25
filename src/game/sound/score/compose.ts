import type { Instrument } from './instruments'
import type { Mood } from './moods'

/** A note of the score. `at` and `length` count seconds from the start of its phrase. */
export interface ScoreNote {
  readonly instrument: Instrument
  readonly frequency: number
  readonly at: number
  readonly length: number
  readonly level: number
  readonly pan: number
}

type Random = () => number

export const BEATS = 8
/** Phrases until chords and melody have come round. */
export const CYCLE = 4
const OVERLAP = 2.6

/** A short figure that the melody keeps coming back to. */
export interface Motif { readonly notes: readonly { beat: number; length: number; step: number }[] }

const rhythms = [[0, 1.5, 2, 4], [0, 2, 3, 3.5, 4.5], [.5, 1, 2, 4.5], [0, 1, 1.5, 3, 5]] as const

export function inventMotif(random: Random): Motif {
  const rhythm = rhythms[Math.floor(random() * rhythms.length)]
  let step = 0
  return { notes: rhythm.map((beat, i) => {
    if (i) step += (random() < .55 ? 1 : -1) * (random() < .72 ? 1 : 2)
    return { beat, length: (rhythm[i + 1] ?? BEATS - 1) - beat, step }
  }) }
}

/** Pitch of a step of the scale, counted on through the octaves. */
export function pitch({ tonic, scale }: Mood, step: number, octave = 0) {
  const turn = Math.floor(step / scale.length)
  const semitone = scale[step - turn * scale.length] + 12 * (turn + octave)
  return 440 * 2 ** ((tonic + semitone - 69) / 12)
}

const nearestIn = (chord: readonly number[], step: number, size: number) => {
  const tones = chord.flatMap(tone => [tone - size, tone, tone + size])
  return tones.reduce((best, tone) => Math.abs(tone - step) < Math.abs(best - step) ? tone : best)
}

/** Write one phrase. The melody states its motif, answers it, rests, and closes on the chord. */
export function composePhrase(mood: Mood, phrase: number, motif: Motif, random: Random): ScoreNote[] {
  const { beat, scale, chords, lead, octave } = mood
  const turn = phrase % CYCLE, chord = chords[turn], length = BEATS * beat
  const notes: ScoreNote[] = [
    { instrument: 'drone', frequency: pitch(mood, 0), at: 0, length: length + OVERLAP, level: mood.drone, pan: 0 },
    ...chord.map((step, i): ScoreNote => ({
      instrument: 'choir', frequency: pitch(mood, step, 1), at: i * .16, length: length + OVERLAP,
      level: mood.choir * (i ? .8 : 1), pan: (i - 1) * .5,
    })),
  ]
  if (turn !== 2) for (const [i, { beat: at, length: beats, step }] of motif.notes.entries()) {
    const close = i === motif.notes.length - 1 || at % 2 === 0
    const target = chord[0] + step + (turn === 1 ? 1 : 0)
    notes.push({
      instrument: lead, frequency: pitch(mood, close ? nearestIn(chord, target, scale.length) : target, octave),
      at: at * beat + random() * .03, length: beats * beat, level: mood.melody * (.82 + random() * .18), pan: -.15 + random() * .3,
    })
  }
  if (mood.arpeggio) for (let i = 0; i < BEATS * 2; i++) {
    if (random() < .24) continue
    const rise = i % 8 < 5 ? i % 8 : 8 - i % 8
    notes.push({
      instrument: 'harp', frequency: pitch(mood, chord[rise % chord.length] + scale.length * Math.floor(rise / chord.length), 2),
      at: i * beat / 2 + random() * .02, length: beat, level: mood.arpeggio * (i % 4 ? .7 : 1), pan: Math.sin(i * .8) * .5,
    })
  }
  if (mood.sparkle) for (let i = 0; i < 3; i++) {
    notes.push({
      instrument: 'glass', frequency: pitch(mood, chord[Math.floor(random() * chord.length)], 4),
      at: random() * length, length: beat * 2, level: mood.sparkle * (.5 + random() * .5), pan: random() * 1.6 - .8,
    })
  }
  if (mood.pulse) for (const at of [0, .42, 4, 4.42]) {
    notes.push({ instrument: 'drum', frequency: pitch(mood, 0), at: at * beat, length: beat, level: mood.pulse * (at % 4 ? .55 : 1), pan: 0 })
  }
  return notes
}
