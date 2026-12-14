import type { Renderer } from '../render/renderer'
import { writePreferences, type Preferences } from '../save/preferences'
import type { UI } from '../ui/ui'
import type { GameDiagnostics } from './diagnostics'

/** Keep the selector, saved preference and active backend in sync, including after device loss. */
export class GraphicsEngine {
  private switching = false

  constructor(private readonly renderer: Pick<Renderer, 'engine' | 'useWebGpu' | 'useWebGl'>,
    private readonly prefs: Preferences, private readonly ui: Pick<UI, 'engineStatus' | 'preferences' | 'feedback'>,
    private readonly diagnostics: Pick<GameDiagnostics, 'error'>) {}

  async select(engine: Preferences['engine']) {
    if (this.switching || engine === this.renderer.engine) return
    if (engine === 'webgl') {
      this.renderer.useWebGl()
      this.finish()
      return
    }
    if (!window.isSecureContext) return this.finish('WebGPU braucht HTTPS oder einen lokalen Start auf diesem Gerät.')
    if (!navigator.gpu) return this.finish('Dieser Browser stellt WebGPU nicht zur Verfügung.')

    this.switching = true
    this.ui.engineStatus('webgl', 'WebGPU startet …', true)
    try {
      const nativeTerrain = new URLSearchParams(window.location.search).get('nativeTerrain') === '1'
      await this.renderer.useWebGpu(this.failed, { nativeTerrain })
      this.finish()
    } catch (error) {
      this.failed(error)
    }
  }

  private readonly failed = (error: unknown) => {
    const running = !this.switching
    this.diagnostics.error('WebGPU', error)
    this.renderer.useWebGl()
    this.finish(running ? 'WebGPU wurde unterbrochen.' : 'WebGPU konnte auf diesem Gerät nicht gestartet werden.')
    if (running) this.ui.feedback('WebGPU wurde unterbrochen. WebGL 2 ist wieder aktiv.')
  }

  private finish(message = '') {
    this.switching = false
    this.prefs.engine = this.renderer.engine
    writePreferences(this.prefs)
    this.ui.engineStatus(this.renderer.engine, message, false)
    this.ui.preferences(this.prefs)
  }
}
