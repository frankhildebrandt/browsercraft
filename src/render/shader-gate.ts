/** The part of a three.js program the gate reads; programs are numbered in the order of their creation. */
export interface LinkedProgram {
  readonly id: number
  isReady(): boolean
}

/**
 * Links the shaders of a loading scene in the background and tells when a frame can draw without waiting for the
 * driver. Drawing an unlinked program would stall the page for every shader in turn instead of linking them together.
 */
export class ShaderGate {
  private linkingSince?: number
  /** Milliseconds spent waiting for the driver since the last `reset`. */
  waitedMs = 0

  /** `compile` starts linking every material of the scene without waiting for the driver. */
  constructor(private readonly compile: () => void, private readonly programs: () => readonly LinkedProgram[]) {}

  reset() { this.waitedMs = 0 }

  /** Whether everything now in the scene is linked. Otherwise starts linking what is new; ask again next frame. */
  open() {
    if (this.linkingSince !== undefined) {
      if (!this.programs().every(program => program.isReady())) return false
      this.waitedMs += performance.now() - this.linkingSince
      this.linkingSince = undefined
    }
    const newest = this.newest
    const started = performance.now()
    this.compile()
    if (this.newest === newest) return true
    this.linkingSince = started
    return false
  }

  private get newest() { return this.programs().reduce((newest, { id }) => Math.max(newest, id), -1) }
}
