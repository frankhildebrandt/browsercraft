import type { CaveSpace } from '../cave/cave-sense'
import type { Instrument } from './instruments'

export const moodNames = ['stone', 'hall', 'grotto', 'crystal', 'abyss'] as const
export type MoodName = typeof moodNames[number]

export interface Mood {
  /** Lowest note as a MIDI number, and the steps of its scale in semitones. */
  readonly tonic: number
  readonly scale: readonly number[]
  /** One chord per phrase, as steps of the scale. */
  readonly chords: readonly (readonly number[])[]
  readonly beat: number
  /** Instrument of the melody and the octave it plays in. */
  readonly lead: Instrument
  readonly octave: number
  /** Loudness of the parts that this mood uses. */
  readonly drone: number
  readonly choir: number
  readonly melody: number
  readonly arpeggio?: number
  readonly sparkle?: number
  readonly pulse?: number
}

export const moods: Record<MoodName, Mood> = {
  // D minor without a leading note: patient and a little lonely.
  stone: { tonic: 38, scale: [0, 2, 3, 5, 7, 8, 10], chords: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]], beat: 1.45,
    lead: 'bowl', octave: 2, drone: .136, choir: .102, melody: .163, sparkle: .034 },
  // G mixolydian: open fifths and horns under a vault of rock.
  hall: { tonic: 31, scale: [0, 2, 4, 5, 7, 9, 10], chords: [[0, 4, 7], [6, 8, 10], [3, 5, 7], [0, 4, 8]], beat: 1.25,
    lead: 'horn', octave: 2, drone: .126, choir: .12, melody: .126, pulse: .189 },
  // E lydian: a harp that runs like the water beside it.
  grotto: { tonic: 40, scale: [0, 2, 4, 6, 7, 9, 11], chords: [[0, 2, 4], [1, 3, 5], [5, 7, 9], [4, 6, 8]], beat: 1.1,
    lead: 'bowl', octave: 2, drone: .13, choir: .12, melody: .14, arpeggio: .15 },
  // B major with a raised fourth: glass and very little below it.
  crystal: { tonic: 47, scale: [0, 2, 4, 6, 7, 9, 11], chords: [[0, 4, 8], [2, 4, 6], [5, 7, 11], [1, 4, 6]], beat: 1.55,
    lead: 'glass', octave: 2, drone: .09, choir: .13, melody: .13, sparkle: .1 },
  // C phrygian: the half step above the tonic never lets go, a heartbeat below it.
  abyss: { tonic: 36, scale: [0, 1, 3, 5, 7, 8, 10], chords: [[0, 2, 4], [1, 3, 5], [0, 4, 7], [6, 8, 10]], beat: 1.05,
    lead: 'horn', octave: 1, drone: .171, choir: .08, melody: .097, pulse: .285 },
}

/** Let the strongest impression of a place decide. */
export function moodOf({ lava, depth, crystal, ice, water, fall, size, mountain }: CaveSpace): MoodName {
  if (lava > .25 || depth > .85) return 'abyss'
  const gleam = Math.max(crystal, ice), stream = Math.max(fall, water)
  if (gleam > .3 && gleam > stream) return 'crystal'
  if (stream > .35) return 'grotto'
  return mountain && size > .45 ? 'hall' : 'stone'
}
