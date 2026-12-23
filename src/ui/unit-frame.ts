import type { AuraView } from '../game/combat/combat-client'
import { AuraIcons } from './aura-icons'
import { el } from './elements'
import { clampShare, countdown, fill, show, write } from './hud-writes'

/** What a frame shows of a fighter. */
export interface UnitView {
  /** Names the picture; it is drawn again only when this changes. */
  readonly portrait: string
  readonly name: string
  readonly level: number
  readonly detail: string
  /** Whom it attacks. */
  readonly foe?: string
  readonly health: number
  readonly maxHealth: number
  readonly auras: readonly AuraView[]
  readonly resource?: { readonly name: string; readonly color: string; readonly value: number; readonly max: number }
  readonly cast?: { readonly name: string; readonly left: number; readonly total: number; readonly firm?: boolean }
}

const whole = new Intl.NumberFormat('de', { maximumFractionDigits: 0 })

function bar(kind: string) {
  const node = el('div', `unit-bar ${kind}`), level = el('i'), text = el('span')
  node.append(level, text)
  return { node, level, text }
}

/**
 * The frame of a fighter: a round portrait with its level, its health with the part just lost still glowing behind it,
 * its resource, the spell it casts and the effects it bears.
 */
export class UnitFrame {
  private readonly portrait = el('span', 'portrait-picture')
  private readonly level = el('b', 'portrait-level')
  private readonly name = el('strong')
  private readonly detail = el('span')
  private readonly health = bar('health')
  private readonly lost = el('em')
  private readonly resource = bar('resource')
  private readonly cast = bar('cast')
  private readonly foe = el('p', 'unit-foe')
  private readonly auras: AuraIcons
  private drawn = ''

  constructor(readonly node: HTMLElement, private readonly picture: (portrait: string) => string) {
    const portrait = el('div', 'portrait'), body = el('div', 'unit-body'), header = el('header'), auras = el('ul', 'aura-list')
    portrait.append(this.portrait, this.level)
    header.append(this.name, this.detail)
    this.health.node.prepend(this.lost)
    body.append(header, this.health.node, this.resource.node, this.foe, this.cast.node, auras)
    node.prepend(portrait, body)
    this.auras = new AuraIcons(auras)
  }

  /** Show `unit`, or hide the frame without one. */
  render(unit?: UnitView) {
    show(this.node, Boolean(unit))
    if (!unit) return
    const { portrait, name, level, detail, health, maxHealth, auras, resource, foe, cast } = unit
    if (portrait !== this.drawn) this.face(portrait)
    write(this.name, name)
    write(this.level, String(level))
    write(this.detail, detail)
    const share = clampShare(health / maxHealth)
    fill(this.health.level, share)
    fill(this.lost, share)
    write(this.health.text, `${whole.format(health)} / ${whole.format(maxHealth)}`)
    show(this.resource.node, Boolean(resource))
    if (resource) {
      fill(this.resource.level, resource.value / resource.max)
      if (this.resource.level.style.backgroundColor !== resource.color) this.resource.level.style.backgroundColor = resource.color
      write(this.resource.text, `${resource.name} ${whole.format(resource.value)}`)
    }
    show(this.foe, Boolean(foe))
    if (foe) write(this.foe, foe)
    show(this.cast.node, Boolean(cast))
    if (cast) {
      this.cast.node.classList.toggle('firm', Boolean(cast.firm))
      fill(this.cast.level, 1 - cast.left / Math.max(.05, cast.total))
      write(this.cast.text, `${cast.name} · ${countdown(cast.left)} s`)
    }
    this.auras.render(auras)
  }

  /** Turn to another fighter, whose bar must not look as if it had just lost or gained the difference. */
  private face(portrait: string) {
    this.drawn = portrait
    this.portrait.innerHTML = this.picture(portrait)
    this.lost.style.width = '0'
  }
}
