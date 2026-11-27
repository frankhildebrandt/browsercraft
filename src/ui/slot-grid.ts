import type { Stack } from '../game/inventory'
import { el, slot } from './elements'

export interface SlotGridOptions {
  /** CSS classes of the grid element in addition to `slots storage-slots`. */
  className?: string
  /** Inventory index of the first slot, used for the slot title and hotbar digit. */
  first: number
  /** Offset added to the slot position to form the key reported to `pick` and used for selection. */
  key: number
  /** Prefix of the `data-focus` attribute that lets a re-rendered view restore keyboard focus. */
  focus: string
  /** Accessible name of the grid's section, e.g. "Rucksack". */
  label: string
}

const signatureOf = (stack: Stack | null, chosen: boolean) => `${stack?.id ?? 0}:${stack?.count ?? 0}:${chosen}`

/**
 * Persistent grid of slot buttons. `update` rebuilds only the slots whose stack or selection changed, so large
 * backpacks stay cheap to refresh and keep their DOM nodes, focus and scroll position.
 */
export class SlotGrid {
  readonly element: HTMLElement
  private readonly nodes: HTMLButtonElement[] = []
  private readonly signatures: string[] = []

  constructor(private readonly icon: (id: number) => string, private readonly pick: (key: number) => void,
    private readonly options: SlotGridOptions) {
    this.element = el('div', ['slots storage-slots', options.className].filter(Boolean).join(' '))
    this.element.setAttribute('role', 'group')
    this.element.setAttribute('aria-label', options.label)
  }

  /** Show the given stacks; `chosen` is the selected key or null. */
  update(stacks: readonly (Stack | null)[], chosen: number | null) {
    stacks.forEach((stack, position) => {
      const key = this.options.key + position
      const signature = signatureOf(stack, chosen === key)
      if (this.signatures[position] === signature) return
      this.signatures[position] = signature
      this.replace(position, this.build(stack, position, chosen === key))
    })
    this.trim(stacks.length)
  }

  private build(stack: Stack | null, position: number, chosen: boolean) {
    const key = this.options.key + position
    const node = slot(this.options.first + position, stack?.id ?? 0, stack ? String(stack.count) : '', this.icon, () => this.pick(key))
    node.dataset.focus = `${this.options.focus}-${key}`
    node.classList.toggle('chosen', chosen)
    node.setAttribute('aria-pressed', String(chosen))
    node.setAttribute('aria-label', `${this.options.label} · ${node.title}`)
    return node
  }

  private replace(position: number, node: HTMLButtonElement) {
    const previous = this.nodes[position]
    const focused = previous !== undefined && previous === document.activeElement
    if (previous) previous.replaceWith(node)
    else this.element.append(node)
    this.nodes[position] = node
    if (focused) node.focus({ preventScroll: true })
  }

  private trim(length: number) {
    for (const node of this.nodes.splice(length)) node.remove()
    this.signatures.length = Math.min(this.signatures.length, length)
  }
}
