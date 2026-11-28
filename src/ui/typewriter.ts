/** Characters per second a dialogue text appears with. */
const RATE = 62
/** Extra pause after the end of a sentence, in characters. */
const SENTENCE_PAUSE = 9

/**
 * Reveals a text character by character like a voice speaking it, pausing briefly after each sentence. Works on
 * code points, so umlauts and other characters never split.
 */
export class Typewriter {
  private readonly characters: readonly string[]
  private progress = 0
  private shown = 0

  constructor(text: string, private readonly rate = RATE) {
    this.characters = Array.from(text)
  }

  get done() { return this.shown >= this.characters.length }
  get visible() { return this.characters.slice(0, this.shown).join('') }

  /** Let `dt` seconds pass; true when more of the text became visible. */
  advance(dt: number) {
    if (this.done) return false
    this.progress += dt * this.rate
    const before = this.shown
    while (!this.done && this.progress >= 1) {
      const character = this.characters[this.shown++]
      this.progress -= /[.!?]/u.test(character) && this.characters[this.shown] === ' ' ? SENTENCE_PAUSE : 1
    }
    return this.shown !== before
  }

  /** Show the whole text at once. */
  finish() { this.shown = this.characters.length }
}
