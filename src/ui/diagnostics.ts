export const diagnosticsPanel = `
  <details class="control-details diagnostics" data-diagnostics>
    <summary>Diagnoseprotokoll</summary>
    <textarea aria-label="Diagnoseprotokoll" readonly rows="7" spellcheck="false"></textarea>
    <div class="actions"><button type="button">Protokoll kopieren</button><small role="status"></small></div>
  </details>`

export function connectDiagnostics(root: HTMLElement, report: () => string) {
  for (const panel of root.querySelectorAll<HTMLDetailsElement>('[data-diagnostics]')) {
    const field = panel.querySelector('textarea')!
    const status = panel.querySelector('small')!
    const refresh = () => { field.value = report(); status.textContent = '' }
    panel.addEventListener('toggle', () => { if (panel.open) refresh() })
    panel.querySelector('button')!.addEventListener('click', async () => {
      refresh()
      try {
        await navigator.clipboard.writeText(field.value)
        status.textContent = 'Protokoll kopiert.'
      } catch {
        field.focus()
        field.select()
        status.textContent = 'Text markiert. Kopiere ihn mit deiner Tastatur.'
      }
    })
  }
}
