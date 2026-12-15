import './ui/base.css'
import './ui/home.css'
import './ui/play.css'
import './ui/inventory.css'
import './ui/harbor.css'
import './ui/island-map.css'
import './ui/dialogs.css'
import './ui/character-editor.css'
import './ui/achievements.css'
import './ui/taler.css'
import './ui/dialogue.css'
import './ui/trade.css'
import './ui/combat.css'

const canvas = document.querySelector<HTMLCanvasElement>('#world')!
const root = document.querySelector<HTMLElement>('#interface')!
const boot = document.querySelector<HTMLElement>('#boot')!

function revealInterface() {
  boot.hidden = true
  root.inert = false
}

async function start() {
  const { App } = await import('./game/app')
  // Give the document a paint before constructing the renderer and texture atlas.
  await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  await App.start(canvas, root, revealInterface)
}

void start().catch(error => {
  revealInterface()
  const overlay = document.createElement('section')
  overlay.className = 'screen centered'
  const panel = document.createElement('div')
  panel.className = 'panel error-panel'
  const title = document.createElement('h2')
  title.textContent = 'Browsercraft kann hier nicht starten'
  const detail = document.createElement('p')
  detail.textContent = error instanceof Error ? error.message : 'Die Grafik konnte nicht gestartet werden.'
  const retry = document.createElement('button')
  retry.textContent = 'Seite neu laden'
  retry.addEventListener('click', () => location.reload())
  panel.append(title, detail, retry)
  overlay.append(panel)
  root.replaceChildren(overlay)
})
