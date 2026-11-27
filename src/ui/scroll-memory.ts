/** Read the scroll offsets of every scroll area below `root` that is marked with `data-scroll`. */
export function scrollOffsets(root: HTMLElement): Map<string, number> {
  const offsets = new Map<string, number>()
  for (const node of root.querySelectorAll<HTMLElement>('[data-scroll]')) offsets.set(node.dataset.scroll!, node.scrollTop)
  return offsets
}

/** Restore offsets read by `scrollOffsets` after the view below `root` was rebuilt or re-attached. */
export function restoreScroll(root: HTMLElement, offsets: ReadonlyMap<string, number>) {
  for (const node of root.querySelectorAll<HTMLElement>('[data-scroll]')) {
    const offset = offsets.get(node.dataset.scroll!)
    if (offset !== undefined) node.scrollTop = offset
  }
}
