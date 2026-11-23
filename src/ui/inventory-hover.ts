export class InventoryHover {
  private current?: { tile: HTMLElement; anchor: HTMLElement; card: HTMLElement; scroll?: HTMLElement }

  constructor() {
    window.addEventListener('resize', this.position)
    window.addEventListener('scroll', this.position, true)
  }

  watch(tile: HTMLElement, anchor: HTMLElement, content: () => HTMLElement, scroll?: HTMLElement) {
    const show = () => {
      if (this.current?.anchor === anchor) return
      this.clear()
      const card = content()
      card.classList.add('inventory-popover')
      anchor.after(card)
      this.current = { tile, anchor, card, scroll }
      this.position()
    }
    const hide = () => {
      if (this.current?.tile === tile && !tile.contains(document.activeElement)) this.clear()
    }
    tile.addEventListener('pointerenter', show)
    tile.addEventListener('pointerleave', hide)
    tile.addEventListener('focusin', show)
    tile.addEventListener('focusout', event => {
      const next = event.relatedTarget
      if (!(next instanceof Node && tile.contains(next)) && !tile.matches(':hover') && this.current?.tile === tile) this.clear()
    })
  }

  clear() {
    const old = this.current
    this.current = undefined
    old?.card.remove()
  }

  /** Keep the card attached to its icon even inside the scrolling recipe grid. */
  private position = () => {
    const current = this.current
    if (!current) return
    const { anchor, card, scroll } = current
    const icon = anchor.getBoundingClientRect()
    const clip = scroll?.getBoundingClientRect()
    if (!icon.width || icon.bottom <= Math.max(0, clip?.top ?? 0) ||
      icon.top >= Math.min(window.innerHeight, clip?.bottom ?? window.innerHeight)) {
      this.clear()
      return
    }
    const width = card.offsetWidth, height = card.offsetHeight, edge = 8
    const left = Math.max(edge, Math.min(icon.left, window.innerWidth - width - edge))
    const top = icon.bottom + height <= window.innerHeight - edge ? icon.bottom : Math.max(edge, icon.top - height)
    card.style.left = `${left}px`
    card.style.top = `${top}px`
  }
}
