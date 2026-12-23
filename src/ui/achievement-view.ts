import { achievements, achievementById, formatAmount, type Achievement, type Scope } from '../game/achievements/catalog'
import { achievementAvailable, achievementValue, type AchievementView, type Unlock } from '../game/achievements/journal'
import { celebration } from './achievement-celebration'
import { medal } from './achievement-medal'
import { by, el } from './elements'

const date = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium' })

export class AchievementBook {
  private readonly list = by('achievement-list')
  private readonly search = by<HTMLInputElement>('achievement-search')
  private readonly category = by<HTMLSelectElement>('achievement-category')
  private readonly status = by<HTMLSelectElement>('achievement-status')
  private readonly worldwide = by<HTMLButtonElement>('achievement-global')
  private readonly island = by<HTMLButtonElement>('achievement-island')
  private readonly popup = by('achievement-announcement')
  private scope: Scope = 'global'
  private view?: AchievementView
  private readonly queue: Achievement[] = []
  private noticeTimer?: number
  private shown?: Achievement
  private held = false

  constructor(close: () => void, private readonly chime?: (tier: Achievement['tier']) => void) {
    by('achievement-close').addEventListener('click', close)
    this.worldwide.addEventListener('click', () => this.select('global'))
    this.island.addEventListener('click', () => this.select('island'))
    this.search.addEventListener('input', () => this.render())
    this.category.addEventListener('change', () => this.render())
    this.status.addEventListener('change', () => this.render())
  }

  open(view: AchievementView, character: string, islandName?: string) {
    this.view = view
    by('achievement-character').textContent = character
    this.island.disabled = !view.island
    this.island.textContent = islandName ?? 'Diese Insel'
    if (!view.island) this.scope = 'global'
    this.select(this.scope)
  }

  update(view: AchievementView) {
    this.view = view
    this.render()
  }

  announce(entries: Unlock[]) {
    for (const { id } of entries) {
      const entry = achievementById.get(id)
      if (entry) this.queue.push(entry)
    }
    if (this.noticeTimer === undefined) this.next()
  }

  /** Keep the announcements back while `held`, as in a fight they would cover; the one on show starts over afterwards. */
  hold(held: boolean) {
    if (held === this.held) return
    this.held = held
    if (held && this.shown) this.queue.unshift(this.shown)
    window.clearTimeout(this.noticeTimer)
    this.next()
  }

  clear() {
    window.clearTimeout(this.noticeTimer)
    this.noticeTimer = undefined
    this.queue.length = 0
    this.hide()
  }

  private hide() {
    this.popup.hidden = true
    this.popup.replaceChildren()
    this.shown = undefined
  }

  private next() {
    const entry = this.held ? undefined : this.queue.shift()
    if (!entry) {
      this.hide()
      this.noticeTimer = undefined
      return
    }
    this.shown = entry
    this.popup.replaceChildren(celebration(entry))
    this.popup.hidden = false
    this.chime?.(entry.tier)
    this.noticeTimer = window.setTimeout(() => this.next(), 4800)
  }

  private select(scope: Scope) {
    this.scope = scope
    this.worldwide.setAttribute('aria-pressed', String(scope === 'global'))
    this.island.setAttribute('aria-pressed', String(scope === 'island'))
    this.render()
  }

  private render() {
    const view = this.view
    const data = view?.[this.scope]
    if (!data) return
    const all = achievements.filter(entry => entry.scope === this.scope &&
      achievementAvailable(entry, view.biome, view.summitHeight, view.metro))
    const query = this.search.value.trim().toLocaleLowerCase('de')
    const status = this.status.value
    const category = this.category.value
    const progress = all.map(entry => ({ entry, at: data.earned[entry.id], value: achievementValue(data, entry) }))
    const earned = progress.filter(item => item.at).length
    by('achievement-count').textContent = `${earned} / ${all.length} erreicht`
    const scroll = this.list.scrollTop
    const matched = progress.filter(({ entry, at }) => (!category || category === entry.category) &&
      (!status || Boolean(at) === (status === 'earned')) &&
      (!query || `${entry.title} ${entry.detail}`.toLocaleLowerCase('de').includes(query)))
      .sort((a, b) => Number(Boolean(b.at)) - Number(Boolean(a.at)) || (b.at ?? 0) - (a.at ?? 0) ||
        Math.min(1, b.value / b.entry.goal) - Math.min(1, a.value / a.entry.goal))
    this.list.replaceChildren(...matched.map(({ entry, at, value }) => this.card(entry, at, value)))
    if (!matched.length) this.list.append(el('p', 'muted achievement-empty', 'Keine Erfolge für diese Auswahl.'))
    this.list.scrollTop = scroll
  }

  private card(entry: Achievement, at: number | undefined, value: number) {
    const row = el('article', 'achievement-card')
    row.setAttribute('role', 'listitem')
    row.toggleAttribute('data-earned', Boolean(at))
    const text = el('div', 'achievement-description')
    text.append(el('h3', '', entry.title), el('p', 'muted', entry.detail))
    const cap = Math.min(entry.goal, Math.floor(value))
    if (at) text.append(el('small', 'achievement-date', `Erreicht am ${date.format(at)}`))
    else {
      const track = el('progress')
      track.max = entry.goal
      track.value = cap
      track.setAttribute('aria-label', entry.title)
      const numbers = el('div', 'achievement-progress')
      numbers.append(track, el('small', '', `${formatAmount(cap)} / ${formatAmount(entry.goal)}`))
      text.append(numbers)
    }
    row.append(medal(entry), text)
    return row
  }
}
