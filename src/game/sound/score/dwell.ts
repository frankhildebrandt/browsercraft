/** A state that only changes after its cause has lasted a while, so a step across a threshold does not flip it. */
export class Dwell {
  active = false
  private since?: number

  constructor(private readonly enter: number, private readonly leave: number) {}

  /** Returns whether the state changed at `now` seconds. */
  update(wanted: boolean, now: number) {
    if (wanted === this.active) {
      this.since = undefined
      return false
    }
    this.since ??= now
    if (now - this.since < (wanted ? this.enter : this.leave)) return false
    this.active = wanted
    this.since = undefined
    return true
  }
}
