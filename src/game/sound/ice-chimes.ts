/** Pings per second at full diamond dust. */
const PINGS_PER_SECOND = 2.4
/** Lowest ping in hertz; pings climb a major pentatonic scale over two octaves from here. */
const BASE_FREQUENCY = 1_760
const PENTATONIC = [0, 2, 4, 7, 9] as const
/** Partials of a struck free bar, the glassy ring of an ice needle, with their levels. */
const PARTIALS = [[1, 1], [2.756, .3], [5.404, .1]] as const
const PEAK = .055

/**
 * Synthesised glassy pings of drifting ice crystals. Due pings accumulate with time and strength, so the rate does
 * not depend on the frame rate; randomness only spaces them out, picks the note and places it in the stereo field.
 */
export class IceChimes {
  private last?: number
  private due = 0

  constructor(private readonly context: AudioContext, private readonly output: AudioNode,
    private readonly random: () => number = Math.random) {}

  /** Advance to the context's current time and ring the pings that fell due at this glitter `strength` (0–1). */
  play(strength: number) {
    const now = this.context.currentTime
    const elapsed = Math.min(.25, Math.max(0, now - (this.last ?? now)))
    this.last = now
    this.due += elapsed * Math.max(0, strength) * PINGS_PER_SECOND
    while (this.due >= 1) {
      this.due -= .4 + this.random() * 1.2
      this.ping(now, Math.min(1, strength))
    }
  }

  private ping(at: number, strength: number) {
    const { context, random } = this
    const step = PENTATONIC[Math.floor(random() * PENTATONIC.length)]!
    const frequency = BASE_FREQUENCY * 2 ** (step / 12) * (random() < .4 ? 2 : 1)
    const decay = .7 + random() * 1.1
    const gain = context.createGain()
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(PEAK * (.4 + .6 * strength) * (.5 + random() * .5), at + .004)
    gain.gain.exponentialRampToValueAtTime(.0001, at + decay)
    const pan = context.createStereoPanner()
    pan.pan.value = random() * 1.6 - .8
    gain.connect(pan).connect(this.output)
    for (const [ratio, level] of PARTIALS) {
      const oscillator = context.createOscillator()
      const partial = context.createGain()
      oscillator.frequency.value = frequency * ratio
      partial.gain.value = level
      oscillator.connect(partial).connect(gain)
      oscillator.onended = () => { oscillator.disconnect(); partial.disconnect() }
      oscillator.start(at)
      oscillator.stop(at + decay + .05)
    }
    setTimeout(() => { gain.disconnect(); pan.disconnect() }, (decay + .2) * 1_000)
  }
}
