/** Limit `value` to a share from 0 to 1. */
export const clampShare = (value: number) => Math.min(1, Math.max(0, value))

/** Set the text of `node`, touching the page only when it changed. */
export function write(node: HTMLElement, text: string) {
  if (node.textContent !== text) node.textContent = text
}

/** Fill a bar to `share` of its width. */
export function fill(node: HTMLElement, share: number) {
  const width = `${Math.round(clampShare(share) * 1000) / 10}%`
  if (node.style.width !== width) node.style.width = width
}

export function show(node: HTMLElement, visible: boolean) {
  if (node.hidden === visible) node.hidden = !visible
}

/** Set the custom property `name` of `node`, touching the page only when it changed. */
export function property(node: HTMLElement, name: string, value: string) {
  if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value)
}

/** Play the one-shot animation class `name` on `node`, from the start if it is still running. */
export function flash(node: HTMLElement, name: string) {
  node.classList.remove(name)
  void node.offsetWidth
  node.classList.add(name)
}

/** Seconds left as the combat displays show them: whole seconds, and tenths in the last second. */
export const countdown = (seconds: number) => seconds >= 1 ? String(Math.ceil(seconds)) : seconds.toFixed(1).replace('.', ',')
