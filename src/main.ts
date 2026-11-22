import './ui/base.css'
import './ui/home.css'
import './ui/play.css'
import './ui/inventory.css'
import './ui/harbor.css'
import { App } from './game/app'

const canvas = document.querySelector<HTMLCanvasElement>('#world')!
const root = document.querySelector<HTMLElement>('#interface')!

try {
  new App(canvas, root)
} catch (error) {
  const overlay = document.createElement('section')
  overlay.className = 'screen centered'
  const panel = document.createElement('div')
  panel.className = 'panel error-panel'
  const title = document.createElement('h2')
  title.textContent = 'Würfelwild kann hier nicht starten'
  const detail = document.createElement('p')
  detail.textContent = error instanceof Error ? error.message : 'Die Grafik konnte nicht gestartet werden.'
  const retry = document.createElement('button')
  retry.textContent = 'Seite neu laden'
  retry.addEventListener('click', () => location.reload())
  panel.append(title, detail, retry)
  overlay.append(panel)
  root.replaceChildren(overlay)
}
