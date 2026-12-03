const { ipcRenderer } = require('electron')

const by = id => document.getElementById(id)
let previousList

function serverRow({ name, url }) {
  const row = by('server-row').content.cloneNode(true)
  row.querySelector('a').href = url
  row.querySelector('strong').textContent = name
  row.querySelector('code').textContent = new URL(url).host
  return row
}

function showServers(servers) {
  const signature = JSON.stringify(servers)
  if (signature === previousList) return
  previousList = signature
  by('lan-count').textContent = servers.length ? `${servers.length} gefunden` : 'Suche läuft'
  by('lan-empty').hidden = servers.length > 0
  by('lan-list').replaceChildren(...servers.map(serverRow))
}

function showWarning(warning = '') {
  const status = by('lan-status')
  if (status.textContent === warning) return
  status.textContent = warning
  status.hidden = !warning
}

async function refresh() {
  const { servers, warning, sharing } = await ipcRenderer.invoke('lan-servers')
  by('sharing').hidden = !sharing
  showWarning(warning)
  showServers(servers)
}

window.addEventListener('DOMContentLoaded', () => {
  document.querySelector('form').addEventListener('submit', event => {
    event.preventDefault()
    location.assign(by('server').value)
  })
  void refresh()
  window.addEventListener('focus', refresh)
  setInterval(refresh, 2000)
})
