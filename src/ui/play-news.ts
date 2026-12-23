/** Milliseconds one piece of news has the screen to itself when several have waited. */
const PACE_MS = 4_600

/** Big news of the play screen: told at once, or one after the other as soon as no menu covers the screen any more. */
export class PlayNews {
  private readonly waiting: (() => void)[] = []
  private held = false
  private timer?: number

  /** Tell `news` now, or later while the screen is covered. */
  tell(news: () => void) {
    if (this.held) this.waiting.push(news)
    else news()
  }

  /** Keep news back while `held`, and go through what has waited afterwards. */
  hold(held: boolean) {
    if (held === this.held) return
    this.held = held
    window.clearTimeout(this.timer)
    if (!held) this.next()
  }

  clear() {
    window.clearTimeout(this.timer)
    this.waiting.length = 0
  }

  private readonly next = () => {
    const news = this.waiting.shift()
    if (!news) return
    news()
    this.timer = window.setTimeout(this.next, PACE_MS)
  }
}
