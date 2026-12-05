import { aura } from '../game/combat/abilities'
import type { AuraDefinition } from '../game/combat/abilities'
import { classInfo } from '../game/combat/classes'
import type { ClassDefinition } from '../game/combat/classes'
import type { AbilityButton, CombatView, TargetView } from '../game/combat/combat-client'
import type { Vec3 } from '../world/grid'
import { abilityIcon } from './combat-icons'
import { by, el } from './elements'

/** What the combat displays show at one moment. */
export interface CombatHudInput {
  /** The combat side of the character; without it nothing is shown, as for a free builder. */
  readonly view?: CombatView
  /** Health of the character in percent of its full health. */
  readonly health: number
  readonly target?: TargetView
  /** The number keys trigger abilities instead of choosing a hotbar slot. */
  readonly active: boolean
}

interface Floater {
  readonly node: HTMLElement
  /** The place in the world it rises from, or a place on the screen in percent. */
  readonly at?: Vec3
  readonly screen?: readonly [number, number]
  readonly life: number
  age: number
}

const FLOAT_SECONDS = 1.3
/** Blocks a text rises above the place it started at. */
const FLOAT_RISE = 1.1
const MOST_FLOATERS = 28
const BANNER_SECONDS = 4.5
const LOG_SECONDS = 3.2

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const whole = new Intl.NumberFormat('de', { maximumFractionDigits: 0 })

function write(node: HTMLElement, text: string) {
  if (node.textContent !== text) node.textContent = text
}

function fill(node: HTMLElement, share: number) {
  const width = `${Math.round(clamp(share) * 1000) / 10}%`
  if (node.style.width !== width) node.style.width = width
}

function show(node: HTMLElement, visible: boolean) {
  if (node.hidden === visible) node.hidden = !visible
}

/** Seconds left as a button shows them: whole seconds, and tenths in the last second. */
const countdown = (seconds: number) => seconds >= 1 ? String(Math.ceil(seconds)) : seconds.toFixed(1).replace('.', ',')

/**
 * The combat displays of the play screen: the frame of the character with health, class resource, experience and
 * effects, the frame of the selected mob with its cast, the character's own cast bar, the ability bar with cooldowns,
 * and the text that floats up where something is hit.
 */
export class CombatHud {
  private readonly frames = by('combat-frames')
  private readonly target = by('combat-target')
  private readonly cast = by('combat-cast')
  private readonly bar = by('combat-bar')
  private readonly auras = by('combat-auras')
  private readonly floatLayer = by('combat-text')
  private readonly bannerNode = by('combat-banner')
  private readonly logNode = by('combat-log')
  private readonly floaters: Floater[] = []
  private readonly barHint = el('span', 'ability-hint')
  private readonly nodes = new Map<string, HTMLElement>()
  private buttons: { readonly node: HTMLElement; readonly wait: HTMLElement }[] = []
  private barKey = ''
  private auraKey = ''
  private bannerTimer?: number
  private logTimer?: number
  private spread = 0

  private node(id: string) {
    let node = this.nodes.get(id)
    if (!node) this.nodes.set(id, node = by(id))
    return node
  }

  /** Draw the frames, the cast bars and the ability bar; cheap enough to call every frame. */
  render({ view, health, target, active }: CombatHudInput) {
    show(this.frames, Boolean(view))
    show(this.bar, Boolean(view))
    if (!view) {
      show(this.cast, false)
      return
    }
    const info: ClassDefinition = classInfo(view.classId)
    const title = this.node('combat-class')
    write(title, info.name)
    if (title.style.color !== info.color) title.style.color = info.color
    write(this.node('combat-level'), `Stufe ${view.level}`)
    fill(this.node('combat-health-fill'), health / 100)
    write(this.node('combat-health-text'), `${whole.format(Math.ceil(health / 100 * view.maxHealth))} / ${whole.format(view.maxHealth)}`)
    this.frames.classList.toggle('fighting', view.fighting)
    const resource = this.node('combat-resource')
    show(resource, Boolean(view.resource))
    if (view.resource) {
      const meter = this.node('combat-resource-fill')
      fill(meter, view.resource.value / view.resource.max)
      if (meter.style.background !== view.resource.color) meter.style.background = view.resource.color
      write(this.node('combat-resource-text'), `${view.resource.name} ${whole.format(view.resource.value)}`)
    }
    fill(this.node('combat-xp-fill'), view.xpNeeded ? view.xp / view.xpNeeded : 1)
    write(this.node('combat-xp-text'), view.xpNeeded ? `${whole.format(view.xp)} / ${whole.format(view.xpNeeded)} EP` : 'Höchste Stufe')
    const hint = this.node('combat-hint')
    show(hint, view.classId === 'wanderer')
    this.renderAuras(view)
    this.renderTarget(target)
    show(this.cast, Boolean(view.cast))
    if (view.cast) {
      fill(this.node('combat-cast-fill'), 1 - view.cast.left / Math.max(.05, view.cast.total))
      write(this.node('combat-cast-text'), `${nameOf(view.cast.ability, view.buttons)} · ${countdown(view.cast.left)} s`)
    }
    this.renderBar(view, active)
  }

  private renderAuras({ auras }: CombatView) {
    const key = auras.map(({ id }) => id).join()
    if (key !== this.auraKey) {
      this.auraKey = key
      this.auras.replaceChildren(...auras.map(({ id }) => {
        const { name, harmful }: AuraDefinition = aura(id)
        const item = el('li', harmful ? 'aura harmful' : 'aura')
        item.append(el('span', '', name), el('b'))
        return item
      }))
    }
    auras.forEach(({ left }, index) => write(this.auras.children[index].lastElementChild as HTMLElement, left > 600 ? '' : countdown(left)))
  }

  private renderTarget(target?: TargetView) {
    show(this.target, Boolean(target))
    if (!target) return
    this.target.dataset.temper = target.temper
    this.target.dataset.threat = target.threat
    write(this.node('combat-target-name'), target.name)
    write(this.node('combat-target-level'), `Stufe ${target.level}${target.rank ? ` · ${target.rank}` : ''}`)
    fill(this.node('combat-target-fill'), target.share)
    write(this.node('combat-target-text'), `${whole.format(target.health)} / ${whole.format(target.maxHealth)}`)
    const cast = this.node('combat-target-cast')
    show(cast, Boolean(target.cast))
    if (target.cast) {
      fill(this.node('combat-target-cast-fill'), 1 - target.cast.left / Math.max(.05, target.cast.total))
      write(this.node('combat-target-cast-text'), target.cast.name)
    }
  }

  private renderBar({ classId, buttons }: CombatView, active: boolean) {
    const key = `${classId}:${buttons.map(({ learnt }) => Number(learnt)).join('')}`
    if (key !== this.barKey) {
      this.barKey = key
      this.buttons = buttons.map(button => this.button(button))
      this.bar.replaceChildren(...this.buttons.map(({ node }) => node), this.barHint)
    }
    this.bar.classList.toggle('active', active)
    write(this.barHint, active ? 'X · Werkzeugleiste' : 'X · Kampfleiste')
    buttons.forEach((button, index) => {
      const { node, wait } = this.buttons[index]
      const state = !button.learnt ? 'locked' : button.wait > 0 ? 'wait' : button.affordable ? 'ready' : 'poor'
      if (node.dataset.state !== state) node.dataset.state = state
      node.classList.toggle('repeating', button.active)
      const share = button.wait > 0 ? clamp(button.wait / Math.max(.05, button.span)) : 0
      const sweep = share.toFixed(3)
      if (node.style.getPropertyValue('--wait') !== sweep) node.style.setProperty('--wait', sweep)
      write(wait, button.learnt ? button.wait > 0 ? countdown(button.wait) : '' : `St. ${button.level}`)
    })
  }

  private button({ slot, definition }: AbilityButton) {
    const node = el('div', 'ability')
    node.title = definition.name
    node.innerHTML = abilityIcon(definition.icon)
    const wait = el('span', 'ability-wait')
    node.append(el('i', 'ability-sweep'), el('span', 'ability-key', String(slot + 1)), wait)
    if (definition.cost) node.append(el('span', 'ability-cost', String(definition.cost)))
    return { node, wait }
  }

  /** Let `text` rise from the place `at` in the world; `tone` names its style and `color` overrides its colour. */
  float(text: string, tone: string, at: Vec3, color?: string) {
    this.spread = (this.spread + 1) % 5
    this.addFloater({ node: this.floaterNode(text, tone, color), at: [at[0] + (this.spread - 2) * .12, at[1], at[2]], life: FLOAT_SECONDS, age: 0 })
  }

  /** Let `text` rise in front of the player, for what happens to the own character. */
  floatOnSelf(text: string, tone: string, color?: string) {
    this.spread = (this.spread + 1) % 5
    this.addFloater({ node: this.floaterNode(text, tone, color), screen: [50 + (this.spread - 2) * 3.5, 66], life: FLOAT_SECONDS, age: 0 })
  }

  private floaterNode(text: string, tone: string, color?: string) {
    const node = el('span', `combat-float ${tone}`, text)
    if (color) node.style.color = color
    return node
  }

  private addFloater(floater: Floater) {
    if (this.floaters.length >= MOST_FLOATERS) this.floaters.shift()!.node.remove()
    floater.node.style.opacity = '0'
    this.floatLayer.append(floater.node)
    this.floaters.push(floater)
  }

  /** Move the floating texts; `project` gives the place of a point of the world on the screen in percent. */
  frame(dt: number, project: (point: Vec3) => readonly [number, number] | undefined) {
    for (let index = this.floaters.length - 1; index >= 0; index--) {
      const floater = this.floaters[index]
      floater.age += dt
      const progress = floater.age / floater.life
      if (progress >= 1) {
        floater.node.remove()
        this.floaters.splice(index, 1)
        continue
      }
      const { at, screen, node } = floater
      const place = at ? project([at[0], at[1] + FLOAT_RISE * progress, at[2]]) : [screen![0], screen![1] - 9 * progress] as const
      if (!place) {
        node.style.opacity = '0'
        continue
      }
      node.style.left = `${place[0].toFixed(2)}%`
      node.style.top = `${place[1].toFixed(2)}%`
      node.style.opacity = String(progress < .7 ? 1 : Math.max(0, (1 - progress) / .3))
    }
  }

  /** Call something out across the screen: a boss that changes its fight, or a new level. */
  banner(text: string) {
    window.clearTimeout(this.bannerTimer)
    this.bannerNode.textContent = text
    this.bannerNode.hidden = false
    this.bannerTimer = window.setTimeout(() => { this.bannerNode.hidden = true }, BANNER_SECONDS * 1000)
  }

  /** Note what a fight paid: experience, Taler and loot. */
  log(text: string) {
    window.clearTimeout(this.logTimer)
    this.logNode.textContent = text
    this.logNode.hidden = false
    this.logTimer = window.setTimeout(() => { this.logNode.hidden = true }, LOG_SECONDS * 1000)
  }

  /** Remove everything that floats or fades, as when the island changes. */
  clear() {
    for (const { node } of this.floaters.splice(0)) node.remove()
    window.clearTimeout(this.bannerTimer)
    window.clearTimeout(this.logTimer)
    this.bannerNode.hidden = this.logNode.hidden = true
  }
}

function nameOf(id: string, buttons: readonly AbilityButton[]) {
  return buttons.find(button => button.id === id)?.definition.name ?? ''
}
