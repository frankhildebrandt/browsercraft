import { echoBuffer } from '../cave/cave-reverb'
import type { CaveSpace } from '../cave/cave-sense'
import { BEATS, composePhrase, CYCLE, inventMotif, type Motif } from './compose'
import { Dwell } from './dwell'
import { playNote } from './instruments'
import { moodOf, moods, type MoodName } from './moods'

const ENTER = 5
const LEAVE = 4
/** Seconds a phrase is written ahead of its first note. */
const AHEAD = .6
const ECHO = .55

/**
 * Music that is written while it plays. It takes over from the soundtrack of the island after a few seconds
 * underground, and every phrase picks its mood from the place the listener is in.
 */
export class UndergroundScore {
  private readonly dwell = new Dwell(ENTER, LEAVE)
  private readonly input: GainNode
  private motif?: Motif
  private mood?: MoodName
  private phrase = 0
  private next = 0

  /** `crossfade` hears whether the score or the soundtrack of the island should be audible. */
  constructor(private readonly context: BaseAudioContext, output: AudioNode, private readonly crossfade: (underground: boolean) => void,
    private readonly random: () => number = Math.random) {
    this.input = context.createGain()
    const echo = context.createConvolver(), wet = context.createGain()
    echo.buffer = echoBuffer(context, 5.2, 907)
    wet.gain.value = ECHO
    this.input.connect(output)
    this.input.connect(echo).connect(wet).connect(output)
  }

  sync(space?: CaveSpace) {
    const now = this.context.currentTime
    if (this.dwell.update(Boolean(space), now)) {
      this.crossfade(this.dwell.active)
      this.next = now
    }
    if (this.dwell.active && space && now >= this.next - AHEAD) this.write(space, Math.max(now + .05, this.next))
  }

  /** Continue the current mood or begin the cycle of a new one. */
  private write(space: CaveSpace, start: number) {
    const mood = moodOf(space)
    if (mood !== this.mood) this.phrase = 0
    if (mood !== this.mood || this.phrase % (CYCLE * 2) === 0) this.motif = inventMotif(this.random)
    this.mood = mood
    for (const note of composePhrase(moods[mood], this.phrase++, this.motif!, this.random)) playNote(this.context, this.input, note, start)
    this.next = start + BEATS * moods[mood].beat
  }
}
