export class FrameStats {
  private count = 0
  private baseline?: number
  private last?: number
  private worst = 0
  private slow = 0
  fps = 0
  longestMs = 0
  slowFrames = 0

  frame(now: number) {
    this.baseline ??= now
    if (this.last !== undefined) {
      const frameMs = now - this.last
      this.worst = Math.max(this.worst, frameMs)
      if (frameMs > 1000 / 30) this.slow++
      this.count++
    }
    this.last = now
    const elapsed = now - this.baseline
    if (elapsed < 1000) return false
    this.fps = Math.round(1000 * this.count / elapsed)
    this.longestMs = Math.round(this.worst)
    this.slowFrames = this.slow
    this.baseline = now
    this.count = this.worst = this.slow = 0
    return true
  }

  reset() {
    this.count = this.worst = this.slow = 0
    this.baseline = this.last = undefined
  }
}
