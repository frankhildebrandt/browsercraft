const { ipcRenderer } = require('electron')

window.addEventListener('DOMContentLoaded', () => {
  const by = id => document.getElementById(id)
  const addresses = by('address-list')
  const addressStatus = by('address-status')
  const player = by('player')
  const admin = by('player-admin')
  const clock = new Intl.DateTimeFormat('de-DE', { timeStyle: 'medium' })
  let players = []
  let sending = false
  let previousState
  let previousAddresses
  let previousPlayers
  let previousEvents

  function showAddresses(urls, active) {
    const signature = JSON.stringify([urls, active])
    if (signature === previousAddresses) return
    previousAddresses = signature
    addressStatus.textContent = urls.length ? 'Teile eine dieser Adressen mit deinen Mitspielern.' :
      active ? 'Keine IPv4-Adresse im lokalen Netzwerk gefunden.' : 'Keine Adresse freigegeben.'
    addresses.replaceChildren(...urls.map(url => {
      const item = document.createElement('li')
      item.className = 'host-address'
      const address = document.createElement('code')
      address.textContent = url
      const copy = document.createElement('button')
      copy.type = 'button'
      copy.textContent = 'Kopieren'
      copy.setAttribute('aria-label', `${url} kopieren`)
      copy.addEventListener('click', async () => {
        const copied = await ipcRenderer.invoke('host-console-copy', url)
        addressStatus.textContent = copied ? `Kopiert: ${url}` : 'Die Adresse ist nicht mehr verfügbar.'
      })
      item.append(address, copy)
      return item
    }))
  }

  function updateAdminButton() {
    const selected = players.find(({ id }) => id === player.value)
    admin.disabled = sending || !selected?.canReceiveAdmin || selected.adminRole === 'fixed'
    admin.textContent = selected?.adminRole === 'delegated' ? 'Adminrechte entziehen' : 'Zum Admin machen'
  }

  function showPlayers(connected, active) {
    const signature = JSON.stringify([connected, active])
    if (signature === previousPlayers) return
    previousPlayers = signature
    const selected = player.value
    players = connected
    player.replaceChildren(new Option('Spieler auswählen', ''), ...players.map(({ id, name, island, adminRole }) => {
      const role = adminRole === 'fixed' ? ' · Fester Admin' : adminRole === 'delegated' ? ' · Inseladmin' : ''
      return new Option(`${name} · ${island}${role}`, id)
    }))
    if (players.some(({ id }) => id === selected)) player.value = selected
    by('player-label').hidden = by('player-actions').hidden = !players.length
    by('player-status').textContent = players.length ? '' :
      active ? 'Derzeit ist niemand verbunden.' : 'Die LAN-Freigabe ist beendet.'
    updateAdminButton()
  }

  function showEvents(events) {
    const signature = JSON.stringify(events)
    if (signature === previousEvents) return
    previousEvents = signature
    by('connection-status').hidden = Boolean(events.length)
    by('connection-log').replaceChildren(...events.map(({ time, message }) => {
      const item = document.createElement('li')
      const date = new Date(time)
      const timestamp = document.createElement('time')
      timestamp.dateTime = date.toISOString()
      timestamp.textContent = clock.format(date)
      item.append(timestamp, message)
      return item
    }))
  }

  async function refresh() {
    const snapshot = await ipcRenderer.invoke('host-console')
    const active = Boolean(snapshot)
    if (active !== previousState) {
      previousState = active
      by('host-status').textContent = active ? 'Dein Spielserver ist im LAN freigegeben.' : 'LAN-Freigabe beendet.'
    }
    showAddresses(snapshot?.addresses ?? [], active)
    showPlayers(snapshot?.players ?? [], active)
    if (snapshot) showEvents(snapshot.events)
  }

  player.addEventListener('change', updateAdminButton)
  admin.addEventListener('click', async () => {
    const selected = players.find(({ id }) => id === player.value)
    if (!selected || admin.disabled) return
    sending = true
    updateAdminButton()
    try {
      const queued = await ipcRenderer.invoke('host-console-admin', selected.code, selected.id, selected.adminRole !== 'delegated')
      by('player-status').textContent = queued ? '' : 'Die Änderung konnte nicht an den Spielserver gesendet werden.'
    } finally {
      sending = false
      updateAdminButton()
    }
  })

  void refresh()
  window.addEventListener('focus', refresh)
  setInterval(refresh, 1000)
})
