import { el } from './elements'
import { countdown, fill, flash, show, write } from './hud-writes'

/** Milliseconds the bar stays to show how a cast ended. */
const AFTERGLOW = 420

/** The cast bar of the own character: it fills while a spell is wound up, flashes when it goes off and turns red when it is broken off. */
export class CastBar {
  private readonly level = el('i')
  private readonly text = el('span')
  private casting = false
  private failed = false
  private timer?: number

  constructor(private readonly node: HTMLElement) { node.append(this.level, this.text) }

  /** Show the running cast; without one the bar shows for a moment how the last one ended. */
  render(cast?: { readonly name: string; readonly left: number; readonly total: number }) {
    if (cast) {
      window.clearTimeout(this.timer)
      if (!this.casting) this.node.classList.remove('landed', 'broken')
      this.casting = true
      this.failed = false
      show(this.node, true)
      fill(this.level, 1 - cast.left / Math.max(.05, cast.total))
      write(this.text, `${cast.name} · ${countdown(cast.left)} s`)
    } else if (this.casting) this.end()
  }

  /** The running cast was broken off. */
  fail() { this.failed = this.casting }

  private end() {
    this.casting = false
    if (!this.failed) fill(this.level, 1)
    else write(this.text, 'Unterbrochen')
    flash(this.node, this.failed ? 'broken' : 'landed')
    this.timer = window.setTimeout(() => show(this.node, false), AFTERGLOW)
  }
}
