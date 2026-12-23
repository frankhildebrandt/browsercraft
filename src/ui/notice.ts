import { flash } from './hud-writes'

/** A line of text that shows for a while and then goes by itself. */
export class Notice {
  private timer?: number
  constructor(private readonly node: HTMLElement, private readonly seconds: number) {}

  say(text: string) {
    window.clearTimeout(this.timer)
    this.node.textContent = text
    this.node.hidden = false
    flash(this.node, 'fresh')
    this.timer = window.setTimeout(() => { this.node.hidden = true }, this.seconds * 1000)
  }

  hide() {
    window.clearTimeout(this.timer)
    this.node.hidden = true
  }
}
