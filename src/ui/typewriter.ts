import { Typewriter as Reveal } from 'slop3.js/simulation/typewriter'

/** Characters per second a dialogue text appears with. */
const RATE = 62
/** Cost of a sentence ending, in characters. */
const SENTENCE_PAUSE = 9

export class Typewriter extends Reveal {
  constructor(text: string, rate = RATE) { super(text, rate, SENTENCE_PAUSE) }
}
