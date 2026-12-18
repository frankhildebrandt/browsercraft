import { by } from './elements'

type TextId = 'loading-title' | 'loading-detail' | 'open-island-map' | 'pause-mode' | 'pause-title' | 'pause-detail' |
  'error-title' | 'error-detail' | 'hud-world' | 'hud-weather' | 'hud-flight' | 'debug-panel' | 'target-name' | 'target-extra' |
  'tutorial-counter' | 'tutorial-title' | 'tutorial-body' | 'selection-name' | 'play-hint' | 'toast' | 'offshore-text' | 'offshore-value' | 'satiation-value' |
  'inventory-title' | 'inventory-context' | 'pause-room' | 'pause-character-name' | 'hud-room' |
  'metro-line' | 'metro-location' | 'metro-upcoming' | 'graphics-engine-status' | 'texture-status' | 'graphics-optimal-status' | 'graphics-preset-out' | 'render-scale-out'

export class ElementCache {
  private readonly nodes = new Map<string, HTMLElement>()

  get<T extends HTMLElement = HTMLElement>(id: string): T {
    let node = this.nodes.get(id)
    if (!node) {
      node = by(id)
      this.nodes.set(id, node)
    }
    return node as T
  }

  text(id: TextId, text: string) {
    const node = this.get(id)
    if (node.textContent !== text) node.textContent = text
  }
}
