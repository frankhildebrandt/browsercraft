import type { Peer } from '../multiplayer/protocol'
import type { PlayerAdminCommand } from '../world/island-admin'
import { by, el } from './elements'

export const islandPlayersAdminLayout = `
  <section id="admin-players" class="admin-reset" aria-label="Spieler verwalten" hidden>
    <label>Spieler online<select id="admin-player"></select></label>
    <div class="actions">
      <button type="button" id="admin-player-role">Zum Admin machen</button>
      <button type="button" id="admin-player-go">Zum Spieler teleportieren</button>
      <button type="button" id="admin-player-bring">Spieler zu mir holen</button>
    </div>
  </section>`

export class IslandPlayersAdmin {
  private readonly section = by('admin-players')
  private readonly select = by<HTMLSelectElement>('admin-player')
  private readonly role = by<HTMLButtonElement>('admin-player-role')
  private readonly go = by<HTMLButtonElement>('admin-player-go')
  private readonly bring = by<HTMLButtonElement>('admin-player-bring')
  private roster: readonly Peer[] = []
  private signature?: string

  constructor(action: (command: PlayerAdminCommand) => void) {
    this.select.addEventListener('change', () => this.updateButtons())
    this.role.addEventListener('click', () => {
      const target = this.selected
      if (target?.canReceiveAdmin && target.adminRole !== 'fixed') {
        action({ type: 'player-admin', target: target.id, enabled: target.adminRole !== 'delegated' })
      }
    })
    this.go.addEventListener('click', () => this.teleport('go', action))
    this.bring.addEventListener('click', () => this.teleport('bring', action))
  }

  update(peers?: readonly Peer[]) {
    this.section.hidden = peers === undefined
    this.roster = peers ?? []
    const signature = JSON.stringify(this.roster.map(({ id, name, adminRole, canReceiveAdmin }) => [id, name, adminRole, canReceiveAdmin]))
    if (signature === this.signature) return
    this.signature = signature
    const selected = this.select.value
    const options = this.roster.map(peer => {
      const suffix = peer.adminRole === 'fixed' ? ' · Fester Admin' : peer.adminRole === 'delegated' ? ' · Inseladmin' : ''
      const option = el('option', '', peer.name + suffix)
      option.value = peer.id
      return option
    })
    this.select.replaceChildren(...(options.length ? options : [el('option', '', 'Keine anderen Spieler online')]))
    this.select.disabled = !options.length
    if (this.roster.some(peer => peer.id === selected)) this.select.value = selected
    this.updateButtons()
  }

  private get selected() { return this.roster.find(peer => peer.id === this.select.value) }

  private updateButtons() {
    const target = this.selected
    this.role.disabled = !target?.canReceiveAdmin || target.adminRole === 'fixed'
    this.role.textContent = target?.adminRole === 'delegated' ? 'Adminrechte entziehen' : 'Zum Admin machen'
    this.go.disabled = this.bring.disabled = !target
  }

  private teleport(direction: 'go' | 'bring', action: (command: PlayerAdminCommand) => void) {
    if (this.selected) action({ type: 'player-teleport', target: this.selected.id, direction })
  }
}
