import { itemInfo } from '../items/catalog'

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

export function by<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T
}

export function button(text: string, action: () => void, className?: string) {
  const node = el('button', className, text)
  node.type = 'button'
  node.addEventListener('click', action)
  return node
}

export function iconNode(id: number, icon: (id: number) => string) {
  const image = el('img', 'item-icon')
  image.src = icon(id)
  image.alt = ''
  image.draggable = false
  return image
}

export function slot(index: number, id: number, count: string, icon: (id: number) => string, action: () => void): HTMLButtonElement
export function slot(index: number, id: number, count: string, icon: (id: number) => string): HTMLDivElement
export function slot(index: number, id: number, count: string, icon: (id: number) => string, action?: () => void) {
  const node = action ? button('', action, 'slot') : el('div', 'slot')
  const name = itemInfo(id)?.name ?? 'Leer'
  const description = `Platz ${index + 1} · ${name}${count ? ` · ${count}` : ''}`
  node.title = description
  if (action) node.setAttribute('aria-label', description)
  if (index < 8) node.append(el('span', 'slot-index', String(index + 1)))
  if (id) node.append(iconNode(id, icon))
  if (count) node.append(el('span', 'stack-count', count))
  return node
}
