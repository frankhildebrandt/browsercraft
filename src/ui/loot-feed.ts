import { formatTaler } from '../game/wallet/taler-format'
import { itemInfo } from '../items/catalog'
import { el, iconNode } from './elements'
import { talerIcon } from './taler-icon'

const ROW_MS = 5_200
const MOST_ROWS = 6

/** A kind of thing in the list: an item by its id, or the coins. */
type Kind = number | 'taler'
interface Row { readonly node: HTMLElement; readonly count: number; readonly timer: number }

/** What won fights leave in the bags, one row for every kind of thing; more of the same adds up, and each row goes by itself. */
export class LootFeed {
  private readonly rows = new Map<Kind, Row>()

  constructor(private readonly node: HTMLElement, private readonly icon: (id: number) => string) {}

  /** List `taler` and `items`, each an item id with its count. */
  add(taler: number, items: readonly (readonly [item: number, count: number])[]) {
    if (taler) this.gain('taler', taler)
    for (const [item, count] of items) this.gain(item, count)
  }

  clear() { for (const kind of [...this.rows.keys()]) this.drop(kind) }

  /** Put `count` more of `kind` at the end of the list, together with what it already shows of it. */
  private gain(kind: Kind, count: number) {
    const total = count + (this.rows.get(kind)?.count ?? 0)
    this.drop(kind)
    const node = kind === 'taler' ? this.coins(total) : this.item(kind, total)
    this.node.append(node)
    this.rows.set(kind, { node, count: total, timer: window.setTimeout(() => this.drop(kind), ROW_MS) })
    if (this.rows.size > MOST_ROWS) this.drop(this.rows.keys().next().value!)
  }

  private drop(kind: Kind) {
    const row = this.rows.get(kind)
    if (!row) return
    window.clearTimeout(row.timer)
    row.node.remove()
    this.rows.delete(kind)
  }

  private coins(count: number) {
    const picture = el('i', 'loot-picture')
    picture.innerHTML = talerIcon
    return this.row(picture, `${formatTaler(count)} Taler`, 'loot coin')
  }

  private item(id: number, count: number) {
    const picture = el('i', 'loot-picture')
    picture.append(iconNode(id, this.icon))
    return this.row(picture, `${itemInfo(id)?.name ?? 'Beute'}${count > 1 ? ` × ${count}` : ''}`, 'loot')
  }

  private row(picture: HTMLElement, text: string, look: string) {
    const row = el('li', look)
    row.append(picture, el('span', '', text))
    return row
  }
}
