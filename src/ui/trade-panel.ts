import type { Session } from '../game/session'
import { buyLimit, sellLimit, tradeCount } from '../game/trade/trade-limits'
import type { TradeAmount, TradeLimit } from '../game/trade/trade-limits'
import type { TradeSide } from '../game/trade/trade-deal'
import type { TradeOffer } from '../game/trade/trade-offers'
import type { TradeVisit } from '../game/trade/trade-visit'
import { formatTaler } from '../game/wallet/taler-format'
import { itemInfo } from '../items/catalog'
import { npcIconImage } from '../render/npc-icons'
import { button, el, iconNode } from './elements'
import { talerIcon } from './taler-icon'

/** Asks the server for a trade. */
export type TradeRequest = (side: TradeSide, item: number, count: number) => void

const AMOUNTS: readonly TradeAmount[] = ['1', '5', 'max']
const sides: Readonly<Record<TradeSide, { tab: string; verb: string; empty: string; hint: string }>> = {
  buy: { tab: 'Kaufen', verb: 'Kaufen', empty: 'Heute gibt es hier nichts mehr zu kaufen.',
    hint: 'Der Vorrat füllt sich jeden Morgen bei Sonnenaufgang wieder auf.' },
  sell: { tab: 'Verkaufen', verb: 'Verkaufen', empty: 'Du hast nichts zum Verkaufen dabei, was hier gekauft wird.',
    hint: 'Händler zahlen weniger, als sie selbst verlangen, und nehmen je Ware nur eine Tagesmenge an.' },
}

/** Price markup with the coin icon. */
function priceTag(taler: number, className = 'trade-price') {
  const tag = el('span', className)
  tag.innerHTML = talerIcon
  tag.append(el('span', '', formatTaler(taler)))
  return tag
}

/**
 * The stall of a trader inside the inventory screen: the trader with the player's balance, tabs for buying and
 * selling and one row per ware with price, stock, amount buttons and the trade button, disabled with a reason.
 */
export class TradePanel {
  private side: TradeSide = 'buy'
  private readonly amounts = new Map<string, TradeAmount>()
  private readonly portraits = new Map<string, string>()

  constructor(private readonly icon: (id: number) => string, private readonly request: TradeRequest) {}

  /** Start a new visit on the buying tab with single amounts. */
  reset() {
    this.side = 'buy'
    this.amounts.clear()
  }

  render(session: Session, visit: TradeVisit, refresh: () => void) {
    const view = el('div', 'trade-view')
    view.append(this.trader(visit), this.tabs(refresh), el('p', 'muted trade-hint', sides[this.side].hint), this.list(session, visit, refresh))
    return view
  }

  private trader({ name, title, icon, offers }: TradeVisit) {
    const head = el('div', 'trade-trader')
    const portrait = el('img', 'trade-portrait')
    portrait.src = this.portrait(icon)
    portrait.alt = ''
    const who = el('div', 'trade-who')
    who.append(el('strong', '', name), el('span', 'muted', title))
    const purse = priceTag(offers.taler, 'trade-purse')
    purse.title = 'Deine Würfeltaler'
    head.append(portrait, who, purse)
    return head
  }

  /** The role badge of a trader, drawn once per icon. */
  private portrait(icon: TradeVisit['icon']) {
    let image = this.portraits.get(icon)
    if (!image) this.portraits.set(icon, image = npcIconImage(icon))
    return image
  }

  private tabs(refresh: () => void) {
    const tabs = el('div', 'trade-tabs')
    tabs.setAttribute('role', 'tablist')
    for (const side of ['buy', 'sell'] as const) {
      const tab = button(sides[side].tab, () => {
        this.side = side
        refresh()
      }, 'trade-tab')
      tab.setAttribute('role', 'tab')
      tab.setAttribute('aria-selected', String(side === this.side))
      tab.dataset.focus = `trade-tab-${side}`
      tabs.append(tab)
    }
    return tabs
  }

  private list(session: Session, { offers }: TradeVisit, refresh: () => void) {
    const list = el('ul', 'trade-list')
    list.dataset.scroll = `trade-${this.side}`
    const entries = this.side === 'buy' ? offers.buy : offers.sell
    for (const offer of entries) {
      const allowed = this.side === 'buy' ? buyLimit(offer, offers.taler, session.inventory) : sellLimit(offer, session.inventory)
      list.append(this.row(offer, allowed, session, refresh))
    }
    if (!entries.length) list.append(el('li', 'muted trade-empty', sides[this.side].empty))
    return list
  }

  private row(offer: TradeOffer, allowed: TradeLimit, session: Session, refresh: () => void) {
    const { side } = this
    const name = itemInfo(offer.item)?.name ?? 'Unbekannt'
    const key = `${side}:${offer.item}`
    const amount = this.amounts.get(key) ?? '1'
    const count = tradeCount(amount, allowed.max)
    const row = el('li', `trade-row${allowed.max ? '' : ' trade-blocked'}`)
    const label = el('span', 'trade-name')
    label.append(el('span', '', name), el('small', 'muted', side === 'buy' ? `noch ${offer.left} vorrätig`
      : `du hast ${session.inventory.count(offer.item)} · nimmt heute noch ${offer.left}`))
    const choices = el('span', 'trade-amounts')
    for (const choice of AMOUNTS) {
      const pick = button(choice === 'max' ? 'Max' : choice, () => {
        this.amounts.set(key, choice)
        refresh()
      }, 'trade-amount')
      pick.setAttribute('aria-pressed', String(choice === amount))
      pick.disabled = !allowed.max || (choice === '5' && allowed.max < 5)
      pick.dataset.focus = `trade-amount-${key}-${choice}`
      choices.append(pick)
    }
    const action = button('', () => { if (count) this.request(side, offer.item, count) }, 'primary trade-action')
    action.append(el('span', '', `${sides[side].verb} ×${count || 1}`), priceTag(offer.price * (count || 1)))
    action.disabled = !count
    action.dataset.focus = `trade-action-${key}`
    action.setAttribute('aria-label', `${name} ${sides[side].verb.toLowerCase()}`)
    const slot = el('span', 'slot trade-item')
    slot.append(iconNode(offer.item, this.icon))
    row.append(slot, label, priceTag(offer.price), choices, allowed.reason ? el('span', 'trade-reason', allowed.reason) : action)
    return row
  }
}
