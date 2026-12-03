const { ipcRenderer } = require('electron')

const marks = { joined: '+', left: '−', role: '★', error: '!' }
const roles = { fixed: 'Fester Admin', delegated: 'Inseladmin' }
const clock = new Intl.DateTimeFormat('de-DE', { timeStyle: 'medium' })
const by = id => document.getElementById(id)
const row = template => by(template).content.firstElementChild.cloneNode(true)

/** Skip a render while its input is unchanged so focus and scroll position survive polling. */
function onChange(render) {
  let previous
  return (...input) => {
    const signature = JSON.stringify(input)
    if (signature === previous) return
    previous = signature
    render(...input)
  }
}

const showStatus = onChange(active => {
  by('host-chip').dataset.active = active
  by('host-chip').querySelector('.lamp').classList.toggle('live', active)
  by('host-status').textContent = active ? 'Im LAN freigegeben' : 'Freigabe beendet'
})

async function copyAddress(url, button) {
  const copied = await ipcRenderer.invoke('host-console-copy', url)
  by('address-status').textContent = copied ? `Kopiert: ${url}` : 'Die Adresse ist nicht mehr verfügbar.'
  if (!copied) return
  button.classList.add('copied')
  button.textContent = 'Kopiert'
  setTimeout(() => {
    button.classList.remove('copied')
    button.textContent = 'Kopieren'
  }, 2000)
}

function addressRow(url) {
  const item = row('address-row')
  const button = item.querySelector('button')
  item.querySelector('code').textContent = url
  button.setAttribute('aria-label', `${url} kopieren`)
  button.addEventListener('click', () => copyAddress(url, button))
  return item
}

const showAddresses = onChange((urls, active) => {
  by('address-status').textContent = urls.length ? 'Teile eine dieser Adressen mit deinen Mitspielern.' :
    active ? 'Keine IPv4-Adresse im lokalen Netzwerk gefunden.' : 'Keine Adresse freigegeben.'
  by('address-list').replaceChildren(...urls.map(addressRow))
})

/** Give each name a stable crest colour. */
function hue(name) {
  return Array.from(name).reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)) % 360, 7)
}

async function changeRole(player, button) {
  button.disabled = true
  let queued = false
  try {
    queued = await ipcRenderer.invoke('host-console-admin', player.code, player.id, player.adminRole !== 'delegated')
  } finally {
    button.disabled = false
    by('player-status').textContent = queued ? '' : 'Die Änderung konnte nicht an den Spielserver gesendet werden.'
  }
}

/** Create a player row whose button always acts on the latest snapshot of that player. */
function createPlayerRow({ id, name }) {
  const item = row('player-row')
  const button = item.querySelector('button')
  const crest = item.querySelector('.crest')
  crest.textContent = Array.from(name)[0]?.toUpperCase() ?? '?'
  crest.style.setProperty('--hue', hue(name))
  item.querySelector('strong').textContent = name
  button.addEventListener('click', () => changeRole(players.get(id).player, button))
  return item
}

function updatePlayerRow(item, { name, island, adminRole, canReceiveAdmin }) {
  const button = item.querySelector('button')
  item.querySelector('small span').textContent = island
  item.querySelector('em').textContent = roles[adminRole] ?? ''
  button.hidden = adminRole === 'fixed' || !canReceiveAdmin
  button.textContent = adminRole === 'delegated' ? 'Rechte entziehen' : 'Zum Admin machen'
  button.setAttribute('aria-label', adminRole === 'delegated' ? `${name} die Adminrechte entziehen` : `${name} zum Admin machen`)
}

let players = new Map()

const showPlayers = onChange((connected, active) => {
  players = new Map(connected.map(player => [player.id, { player, item: players.get(player.id)?.item ?? createPlayerRow(player) }]))
  for (const { player, item } of players.values()) updatePlayerRow(item, player)
  const items = Array.from(players.values(), ({ item }) => item)
  const list = by('player-list')
  if (items.length !== list.children.length || items.some((item, index) => item !== list.children[index])) list.replaceChildren(...items)
  by('player-count').textContent = items.length
  by('player-status').textContent = ''
  by('player-empty').hidden = items.length > 0
  list.hidden = !items.length
  by('player-empty').querySelector('p').textContent = active ?
    'Derzeit ist niemand verbunden. Schick deinen Mitspielern eine Beitrittsadresse.' : 'Die LAN-Freigabe ist beendet.'
})

function eventRow({ time, kind, message }) {
  const item = row('event-row')
  const date = new Date(time)
  const timestamp = item.querySelector('time')
  item.dataset.kind = kind
  timestamp.dateTime = date.toISOString()
  timestamp.textContent = clock.format(date)
  item.querySelector('b').textContent = marks[kind]
  item.querySelector('span').textContent = message
  return item
}

const showEvents = onChange(events => {
  by('connection-empty').hidden = events.length > 0
  by('connection-log').hidden = !events.length
  by('connection-log').replaceChildren(...events.map(eventRow))
})

async function refresh() {
  const snapshot = await ipcRenderer.invoke('host-console')
  const active = Boolean(snapshot)
  showStatus(active)
  showAddresses(snapshot?.addresses ?? [], active)
  showPlayers(snapshot?.players ?? [], active)
  if (snapshot) showEvents(snapshot.events)
}

window.addEventListener('DOMContentLoaded', () => {
  void refresh()
  window.addEventListener('focus', refresh)
  setInterval(refresh, 1000)
})
