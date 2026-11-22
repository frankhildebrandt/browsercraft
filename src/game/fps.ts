export class FrameStats {
  private count = 0
  private baseline = 0
  fps = 0

  frame(now: number) {
    if (!this.baseline) this.baseline = now
    this.count++
    const elapsed = now - this.baseline
    if (elapsed < 1000) return false
    this.fps = Math.round(1000 * (this.count - 1) / elapsed)
    this.baseline = now
    this.count = 1
    return true
  }

  reset() {
    this.count = 0
    this.baseline = 0
  }
}
