interface KeyboardLock {
  lock?(codes: string[]): Promise<void>
  unlock?(): void
}

/** Find the window allowed to request Chromium's Keyboard Lock for a same-origin iframe. */
function fullscreenHost() {
  try {
    const host = window.top
    return host ? { window: host, keyboard: (host.navigator as Navigator & { keyboard?: KeyboardLock }).keyboard } : undefined
  } catch {
    return undefined
  }
}

export class Pointer {
  private waiting = false
  private timeout?: number
  private readonly host = fullscreenHost()
  private escapeRequest?: Promise<void>

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly locked: () => void,
    private readonly lost: () => void,
    private readonly unavailable: () => void,
    private readonly escapeUnavailable: () => void,
    private readonly onEscape?: (event: KeyboardEvent) => void,
  ) {
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === canvas) {
        if (!this.waiting) {
          document.exitPointerLock()
          return
        }
        this.clear()
        this.updateEscape()
        this.locked()
      } else {
        this.updateEscape()
        this.lost()
      }
    })
    document.addEventListener('pointerlockerror', () => this.failure())
    document.addEventListener('fullscreenchange', this.updateEscape)
  }

  get supported() { return typeof this.canvas.requestPointerLock === 'function' }
  get active() { return document.pointerLockElement === this.canvas }
  get fullscreenAvailable() {
    return this.supported && document.fullscreenEnabled && !document.fullscreenElement
  }

  fullscreen() {
    const options: FullscreenOptions & { keyboardLock: 'browser' } = { keyboardLock: 'browser' }
    return document.documentElement.requestFullscreen(options)
  }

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
    this.releaseEscape()
    if (this.active) document.exitPointerLock()
  }

  private updateEscape = () => {
    if (!this.active || !document.fullscreenElement) {
      this.releaseEscape()
      return
    }
    const host = this.host?.window
    if (host && host !== window && this.onEscape) host.addEventListener('keydown', this.onEscape, true)
    if (this.escapeRequest) return
    const request = this.host?.keyboard?.lock?.(['Escape'])
    this.escapeRequest = request
    void request?.catch(() => {
      if (this.escapeRequest !== request) return
      this.escapeRequest = undefined
      this.escapeUnavailable()
    })
  }

  private releaseEscape() {
    const host = this.host?.window
    if (host && host !== window && this.onEscape) host.removeEventListener('keydown', this.onEscape, true)
    if (!this.escapeRequest) return
    this.escapeRequest = undefined
    this.host?.keyboard?.unlock?.()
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
