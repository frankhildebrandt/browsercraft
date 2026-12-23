import { dialogueEntries } from '../game/dialogue/dialogue-entries'
import type { DialogueEntry, DialoguePage, DialogueSpeaker } from '../game/dialogue/dialogue-entries'
import type { NpcIcon } from '../game/npcs/npc-roles'
import type { QuestView } from '../game/quests/quest-types'
import { formatTaler } from '../game/wallet/taler-format'
import { itemInfo } from '../items/catalog'
import { npcIconImage } from '../render/npc-icons'
import { by, el, iconNode } from './elements'
import { talerIcon } from './taler-icon'
import { Typewriter } from './typewriter'

const MAX_HOTKEYS = 9

const marks: Readonly<Record<DialogueEntry['mark'], string>> = {
  'quest-available': '!', 'quest-active': '?', 'quest-ready': '?', 'quest-done': '✓', book: '▤', trade: '⚖', chat: '…', accept: '✓',
  complete: '✓', back: '←', abandon: '✕', bye: '↩',
}

/** The digit key that chooses entry `index`, if it has one. */
const hotkey = (index: number) => index < MAX_HOTKEYS ? String(index + 1) : undefined

/**
 * The dialogue at the bottom of the screen: the speaker's name and role, the words appearing as if spoken, a quest's
 * objectives and reward, and numbered choices. Digits choose, the arrow keys move the highlight, space or enter
 * first completes the text and then takes the highlighted choice.
 */
export class DialoguePanel {
  private readonly root = by('dialogue')
  private readonly portrait = by<HTMLImageElement>('dialogue-portrait')
  private readonly name = by('dialogue-name')
  private readonly role = by('dialogue-role')
  private readonly text = by('dialogue-text')
  private readonly quest = by('dialogue-quest')
  private readonly options = by('dialogue-options')
  private readonly portraits = new Map<NpcIcon, string>()
  private entries: DialogueEntry[] = []
  private highlight = 0
  private writer = new Typewriter('')
  private frame?: number
  private last = 0

  constructor(private readonly icon: (id: number) => string, private readonly choose: (entry: DialogueEntry) => void) {
    window.addEventListener('keydown', this.onKey)
    this.root.addEventListener('click', () => {
      if (!this.writer.done) this.complete()
    })
  }

  /** Show `page` of a dialogue with `speaker`; `instant` skips the speaking animation. */
  show(page: DialoguePage, speaker: DialogueSpeaker, instant: boolean) {
    this.portrait.src = this.portraitOf(speaker.icon)
    this.name.textContent = speaker.name
    this.role.textContent = speaker.title
    this.entries = dialogueEntries(page)
    this.highlight = Math.max(0, this.entries.findIndex(entry => entry.primary))
    this.quest.replaceChildren(...(page.kind === 'quest' ? this.questDetails(page.quest) : []))
    this.quest.hidden = page.kind !== 'quest'
    this.quest.classList.toggle('finished', page.kind === 'quest' && page.quest.state === 'done')
    this.speak(page.kind === 'quest' ? page.quest.text : page.text, instant)
  }

  /** Stop the speaking animation, for when the dialogue closes. */
  stop() {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
  }

  private speak(text: string, instant: boolean) {
    this.stop()
    this.writer = new Typewriter(text)
    if (instant) this.writer.finish()
    this.renderText()
    this.renderOptions()
    if (this.writer.done) return
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  }

  private readonly tick = (now: number) => {
    const changed = this.writer.advance((now - this.last) / 1000)
    this.last = now
    if (changed) this.renderText()
    if (this.writer.done) {
      this.frame = undefined
      this.renderOptions()
    } else this.frame = requestAnimationFrame(this.tick)
  }

  private renderText() {
    this.text.textContent = this.writer.visible
    this.root.toggleAttribute('data-speaking', !this.writer.done)
  }

  private renderOptions() {
    this.options.replaceChildren(...this.entries.map((entry, index) => this.option(entry, index)))
  }

  private option(entry: DialogueEntry, index: number) {
    const item = el('li')
    const choice = el('button', `dialogue-option mark-${entry.mark}`)
    choice.type = 'button'
    choice.toggleAttribute('data-highlight', index === this.highlight)
    choice.disabled = !this.writer.done
    const key = hotkey(index)
    if (key) {
      choice.append(el('kbd', 'dialogue-key', key))
      choice.setAttribute('aria-keyshortcuts', entry.primary ? `${key} Space` : key)
    }
    choice.append(el('span', 'dialogue-mark', marks[entry.mark]), el('span', 'dialogue-label', entry.label))
    choice.addEventListener('click', () => this.take(index))
    choice.addEventListener('pointerenter', () => this.mark(index))
    item.append(choice)
    return item
  }

  private questDetails(quest: QuestView): HTMLElement[] {
    const title = el('h3', `dialogue-quest-title state-${quest.state}`, quest.title)
    const goals = el('ul', 'dialogue-goals')
    goals.append(...quest.objectives.map(({ label, current, required }) => {
      const goal = el('li', current >= required ? 'done' : '')
      goal.append(el('span', '', label), el('span', 'dialogue-goal-count', required > 1 ? `${current}/${required}` : current ? '✓' : ''))
      return goal
    }))
    return [title, el('h4', 'eyebrow', 'Ziele'), goals, el('h4', 'eyebrow', 'Belohnung'), this.reward(quest)]
  }

  private reward({ reward }: QuestView) {
    const row = el('div', 'dialogue-reward')
    const taler = el('span', 'dialogue-taler')
    taler.innerHTML = talerIcon
    taler.append(el('span', '', `${formatTaler(reward.taler)} Taler`))
    row.append(taler)
    if (reward.xp) row.append(el('span', 'dialogue-xp', `${reward.xp} EP`))
    for (const { id, count } of reward.items) {
      const item = el('span', 'dialogue-item')
      item.append(iconNode(id, this.icon), el('span', '', `${count} × ${itemInfo(id)?.name ?? 'Ware'}`))
      row.append(item)
    }
    return row
  }

  private readonly onKey = (event: KeyboardEvent) => {
    if (this.root.hidden || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
    const digit = /^Digit([1-9])$/.exec(event.code) ?? /^Numpad([1-9])$/.exec(event.code)
    const confirm = event.code === 'Space' || event.code === 'Enter' || event.code === 'NumpadEnter'
    const step = event.code === 'ArrowDown' || event.code === 'KeyS' ? 1 : event.code === 'ArrowUp' || event.code === 'KeyW' ? -1 : 0
    if (!digit && !confirm && !step) return
    event.preventDefault()
    if (event.repeat) return
    if (!this.writer.done) return this.complete()
    if (digit) this.take(Number(digit[1]) - 1)
    else if (confirm) this.take(this.highlight)
    else this.mark((this.highlight + step + this.entries.length) % this.entries.length)
  }

  /** Show the rest of the text at once, as a player who reads faster than the NPC talks would like. */
  private complete() {
    this.stop()
    this.writer.finish()
    this.renderText()
    this.renderOptions()
  }

  private mark(index: number) {
    if (index === this.highlight) return
    this.highlight = index
    this.options.querySelectorAll('.dialogue-option').forEach((node, at) => node.toggleAttribute('data-highlight', at === index))
  }

  private take(index: number) {
    const entry = this.entries[index]
    if (entry && this.writer.done) this.choose(entry)
  }

  private portraitOf(icon: NpcIcon) {
    let image = this.portraits.get(icon)
    if (!image) this.portraits.set(icon, image = npcIconImage(icon))
    return image
  }
}
