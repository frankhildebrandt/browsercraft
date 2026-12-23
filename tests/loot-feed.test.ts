import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { LootFeed } from '../src/ui/loot-feed'
import { itemInfo } from '../src/items/catalog'
import { Item } from '../src/world/block-ids'

/** Just enough of a page element for a list of rows. */
class FakeNode {
  className = ''
  textContent = ''
  innerHTML = ''
  src = ''
  alt = ''
  children: FakeNode[] = []
  parent?: FakeNode
  classList = { add() {}, toggle() {} }
  setAttribute() {}
  append(...nodes: FakeNode[]) { for (const node of nodes) { node.parent = this; this.children.push(node) } }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(node => node !== this) }
  get words(): string { return this.textContent + this.children.map(({ words }) => words).join('') }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('document', { createElement: () => new FakeNode() })
  vi.stubGlobal('window', { setTimeout, clearTimeout })
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

test('more of the same adds up in one row that stays its full time from then on', () => {
  const list = new FakeNode(), feed = new LootFeed(list as unknown as HTMLElement, () => '')
  const rows = () => list.children.map(({ words }) => words)
  const crystal = itemInfo(Item.Crystal)!.name
  feed.add(4, [[Item.Crystal, 1]])
  expect(rows()).toEqual(['4 Taler', crystal])
  vi.advanceTimersByTime(3_000)
  feed.add(4, [])
  expect(rows()).toEqual([crystal, '8 Taler'])
  vi.advanceTimersByTime(3_000)
  expect(rows()).toEqual(['8 Taler'])
  vi.advanceTimersByTime(3_000)
  expect(rows()).toEqual([])
  // A row that has gone is not counted any more.
  feed.add(4, [])
  expect(rows()).toEqual(['4 Taler'])
  feed.clear()
  expect(rows()).toEqual([])
})
