/** Hold a crossing between two animated shots until the server and the destination scene are ready. */
export abstract class Passage<Transit extends 'sea' | 'orbit'> {
  phase: 'departure' | Transit | 'arrival' = 'departure'
  failure?: string
  accepted = false
  skipping = false
  seconds = 0
  protected elapsed = 0

  constructor(private readonly transit: Transit, private readonly lift: number,
    protected readonly crossing: number, private readonly landing: number) {}

  get duration() { return this.lift + this.crossing + this.landing }
  get berthing() { return this.phase === 'arrival' }

  protected get progress() {
    const done = this.phase === 'departure' ? this.elapsed : this.phase === this.transit ?
      this.lift + Math.min(this.elapsed, this.crossing) : this.lift + this.crossing + this.elapsed
    return Math.min(1, done / this.duration)
  }

  protected get arrivalProgress() { return this.berthing ? Math.min(1, this.elapsed / this.landing) : 0 }

  advance(dt: number, ready: boolean): 'transfer' | 'landed' | undefined {
    this.seconds += dt
    this.elapsed += dt
    if (this.phase === 'departure' && (this.skipping || this.elapsed >= this.lift)) {
      this.phase = this.transit
      this.elapsed = 0
      return 'transfer'
    }
    if (this.phase === this.transit && (this.accepted || this.failure) && ready && (this.skipping || this.elapsed >= this.crossing)) {
      if (this.skipping) return 'landed'
      this.phase = 'arrival'
      this.elapsed = 0
    }
    if (this.berthing && ((this.skipping && ready) || this.elapsed >= this.landing)) return 'landed'
  }
}
