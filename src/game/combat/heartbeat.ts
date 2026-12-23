/** Health in percent below which a character is in mortal danger. */
export const CRITICAL_HEALTH = 25
/** Health at which a character has recovered so far that the next danger is worth a new warning. */
const SAFE_HEALTH = 40
/** Seconds between two beats at the edge of danger and with the last of the health. */
const CALM_BEAT = 1.05
const RACING_BEAT = .6

/** The heart of the own character, which is heard in a fight while little health is left, the faster the less. */
export class Heartbeat {
  private next = 0
  private warned = false

  /** What is due at `now`, in seconds, for a character with `health` percent left: one warning per danger, and the beats. */
  step(health: number, fighting: boolean, now: number) {
    if (health >= SAFE_HEALTH) this.warned = false
    if (!fighting || health <= 0 || health >= CRITICAL_HEALTH) {
      this.next = 0
      return { warns: false, beats: false }
    }
    const warns = !this.warned, beats = now >= this.next
    this.warned = true
    if (beats) this.next = now + RACING_BEAT + (CALM_BEAT - RACING_BEAT) * health / CRITICAL_HEALTH
    return { warns, beats }
  }
}
