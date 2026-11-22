export class Pointer {
  private waiting = false
  private timeout?: number

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly locked: () => void,
    private readonly lost: () => void,
    private readonly unavailable: () => void,
  ) {
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === canvas) {
        if (!this.waiting) {
          document.exitPointerLock()
          return
        }
        this.clear()
        this.locked()
      } else {
        this.lost()
      }
    })
    document.addEventListener('pointerlockerror', () => this.failure())
  }

  get supported() { return typeof this.canvas.requestPointerLock === 'function' }
  get active() { return document.pointerLockElement === this.canvas }

  request() {
    if (this.waiting) return
    this.waiting = true
    this.timeout = window.setTimeout(() => this.failure(), 900)
    if (!this.supported) {
      this.failure()
      return
    }
    try {
      const pending = this.canvas.requestPointerLock()
      if (pending) void pending.catch(() => this.failure())
    } catch {
      this.failure()
    }
  }

  release() {
    this.clear()
    if (this.active) document.exitPointerLock()
  }

  private clear() {
    this.waiting = false
    window.clearTimeout(this.timeout)
  }

  private failure() {
    if (!this.waiting) return
    this.clear()
    this.unavailable()
  }
}
