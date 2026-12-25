import type { ScoreNote } from './compose'

export const instruments = ['drone', 'choir', 'horn', 'harp', 'bowl', 'glass', 'drum'] as const
export type Instrument = typeof instruments[number]

interface Timbre {
  readonly wave: OscillatorType
  /** Ratio to the played pitch, share and detuning in cents of every oscillator. */
  readonly partials: readonly (readonly [ratio: number, level: number, cents: number])[]
  readonly attack: number
  /** Sustained notes fade over this time after their length, struck ones start to fade at once. */
  readonly release: number
  readonly struck?: boolean
  /** Low-pass at the start and at the height of a note, as a multiple of its pitch. */
  readonly brightness: readonly [start: number, height: number]
  /** Starting pitch of a drum head, as a multiple of where it settles. */
  readonly drop?: number
}

const timbres: Record<Instrument, Timbre> = {
  drone: { wave: 'sawtooth', partials: [[1, .5, -5], [1, .5, 6], [2, .22, 2], [.5, .5, 0]], attack: 3.2, release: 3, brightness: [2, 5] },
  choir: { wave: 'sawtooth', partials: [[1, .4, -9], [1, .4, 8], [1, .3, 1], [2, .1, -4]], attack: 2.6, release: 2.8, brightness: [1.6, 4.2] },
  horn: { wave: 'sawtooth', partials: [[1, .6, -3], [1, .6, 4], [.5, .2, 0]], attack: .34, release: .9, brightness: [1.4, 5.5] },
  harp: { wave: 'triangle', partials: [[1, .8, 0], [2, .24, 3], [3, .08, 0]], attack: .006, release: 2.2, struck: true, brightness: [9, 3] },
  bowl: { wave: 'sine', partials: [[1, .72, 0], [1, .3, 5], [2.02, .2, 0], [2.76, .12, 0]], attack: .012, release: 4.6, struck: true, brightness: [12, 6] },
  glass: { wave: 'sine', partials: [[1, .8, 0], [1.002, .4, 0], [2.756, .2, 0], [5.404, .06, 0]], attack: .05, release: 4.2, struck: true, brightness: [12, 8] },
  drum: { wave: 'sine', partials: [[1, 1, 0], [1.6, .3, 0]], attack: .004, release: 1.5, struck: true, brightness: [14, 5], drop: 2.1 },
}

const SILENT = .0001

/** Schedule one note on `output`. All of its nodes are released once it has faded. */
export function playNote(context: BaseAudioContext, output: AudioNode, { instrument, frequency, at, length, level, pan }: ScoreNote, start: number) {
  const { wave, partials, attack, release, struck, brightness, drop } = timbres[instrument]
  const begin = start + at, peak = begin + attack, hold = struck ? peak : Math.max(peak, begin + length), end = hold + release
  const envelope = context.createGain(), filter = context.createBiquadFilter(), panner = context.createStereoPanner()
  envelope.gain.setValueAtTime(SILENT, begin)
  envelope.gain.linearRampToValueAtTime(level, peak)
  envelope.gain.setValueAtTime(level, hold)
  envelope.gain.exponentialRampToValueAtTime(SILENT, end)
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(frequency * brightness[0], begin)
  filter.frequency.linearRampToValueAtTime(frequency * brightness[1], struck ? end : begin + attack * 1.6)
  panner.pan.value = pan
  filter.connect(envelope).connect(panner).connect(output)
  let remaining = partials.length
  for (const [ratio, share, cents] of partials) {
    const oscillator = context.createOscillator(), gain = context.createGain()
    oscillator.type = wave
    oscillator.detune.value = cents
    if (drop) {
      oscillator.frequency.setValueAtTime(frequency * ratio * drop, begin)
      oscillator.frequency.exponentialRampToValueAtTime(frequency * ratio, begin + .09)
    } else oscillator.frequency.value = frequency * ratio
    gain.gain.value = share
    oscillator.connect(gain).connect(filter)
    oscillator.onended = () => {
      gain.disconnect()
      if (!--remaining) for (const node of [filter, envelope, panner]) node.disconnect()
    }
    oscillator.start(begin)
    oscillator.stop(end + .05)
  }
}
