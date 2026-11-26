interface OpenDialog {
  dialog: HTMLDialogElement
  opener: HTMLElement | null
}

/**
 * Stacked modal subdialogs above a menu. Buttons with `data-subdialog="id"` open a dialog, `data-close-subdialog`
 * and Escape close the topmost one, and focus returns to the button that opened it.
 */
export class Subdialogs {
  private readonly stack: OpenDialog[] = []

  constructor(root: HTMLElement) {
    for (const button of root.querySelectorAll<HTMLElement>('[data-subdialog]')) {
      button.addEventListener('click', () => {
        const dialog = root.querySelector<HTMLDialogElement>(`#${button.dataset.subdialog}`)
        if (dialog) this.open(dialog, button)
      })
    }
    for (const button of root.querySelectorAll('[data-close-subdialog]')) button.addEventListener('click', () => this.closeTop())
    for (const dialog of root.querySelectorAll('dialog')) {
      dialog.addEventListener('cancel', event => {
        event.preventDefault()
        this.closeTop()
      })
    }
  }

  get isOpen() { return this.stack.length > 0 }

  open(dialog: HTMLDialogElement, opener: HTMLElement | null = null) {
    if (dialog.open) return
    dialog.showModal()
    this.stack.push({ dialog, opener })
    dialog.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
  }

  /** Close the topmost dialog and return whether one was open. */
  closeTop() {
    const top = this.stack.pop()
    if (!top) return false
    top.dialog.close()
    top.opener?.focus({ preventScroll: true })
    return true
  }

  closeAll() {
    while (this.stack.length) this.stack.pop()!.dialog.close()
  }
}
