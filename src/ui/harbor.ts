import type { Session } from '../game/session'
import { ROOM_SIZE } from '../multiplayer/protocol'
import type { Island } from '../multiplayer/protocol'
import { DOCK_POSITION, atDock } from '../world/dock'
import { button, by, el } from './elements'

export class Harbor {
  private readonly list = by('harbor-islands')
  private readonly status = by('harbor-status')
  private readonly origin = by('harbor-origin')
  private readonly direction = by('dock-arrow')
  private readonly label = by('dock-label')
  private readonly guide = by('dock-guide')
  private readonly phase = by('sailing-phase')
  private readonly name = by('sailing-name')
  private readonly progress = by<HTMLProgressElement>('sailing-progress')

  constructor(private readonly sail: (island: Island) => void, close: () => void) {
    by('close-harbor').addEventListener('click', close)
  }

  open(origin: string) {
    this.origin.textContent = `Bootssteg · ${origin}`
    this.list.replaceChildren()
    this.status.textContent = 'Inselkarte wird geladen …'
  }

  destinations(islands: Island[]) {
    const sorted = [...islands].sort((a, b) => a.name.localeCompare(b.name, 'de') || a.code.localeCompare(b.code))
    this.status.textContent = sorted.length ? '' : 'Auf diesem Server gibt es noch keine weitere Insel.'
    this.list.replaceChildren(...sorted.map(island => {
      const full = island.count >= ROOM_SIZE
      const item = el('li', 'island-destination')
      const info = el('div')
      info.append(el('strong', '', island.name),
        el('small', '', `${island.mode === 'collect' ? 'Survival' : 'Freies Bauen'} · ${island.count}/${ROOM_SIZE} · ${island.code}`))
      const action = button(full ? 'Belegt' : 'Ablegen', () => this.sail(island))
      action.disabled = full
      action.setAttribute('aria-label', full ? `${island.name} ist voll` : `Nach ${island.name} ablegen`)
      item.append(info, action)
      return item
    }))
  }

  unavailable() {
    this.status.textContent = 'Die Inselkarte ist gerade nicht erreichbar. Öffne den Anleger erneut, um es noch einmal zu versuchen.'
  }

  voyage(name: string, phase: string, progress: number) {
    if (this.phase.textContent !== phase) this.phase.textContent = phase
    if (this.name.textContent !== name) this.name.textContent = name
    this.progress.value = progress
  }

  compass(session: Session, online: boolean) {
    this.guide.hidden = !online
    if (!online) return
    const { position, yaw } = session.player.pose
    const near = atDock(position)
    this.direction.hidden = near
    if (!near) {
      const dx = DOCK_POSITION[0] - position[0]
      const dz = DOCK_POSITION[2] - position[2]
      this.direction.style.transform = `rotate(${yaw - Math.atan2(-dx, -dz)}rad)`
      this.label.textContent = `Bootssteg · ${Math.max(1, Math.round(Math.hypot(dx, dz)))} m`
    } else this.label.textContent = 'T · Inselkarte öffnen'
  }
}
