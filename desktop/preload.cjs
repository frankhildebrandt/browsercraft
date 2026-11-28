const { ipcRenderer } = require('electron')

let previousList
async function refresh() {
  const { servers, warning, sharing } = await ipcRenderer.invoke('lan-servers')
  document.querySelector('#sharing').hidden = !sharing
  const status = document.querySelector('#lan-status')
  status.textContent = warning || (servers.length ? '' : 'Suche nach freigegebenen Servern …')
  const signature = JSON.stringify(servers)
  if (signature === previousList) return
  previousList = signature
  document.querySelector('#lan-list').replaceChildren(...servers.map(server => {
    const link = document.createElement('a')
    link.href = server.url
    link.textContent = server.name
    const item = document.createElement('li')
    item.append(link)
    return item
  }))
}

window.addEventListener('DOMContentLoaded', () => {
  document.querySelector('form').addEventListener('submit', event => {
    event.preventDefault()
    location.assign(document.querySelector('#server').value)
  })
  void refresh()
  window.addEventListener('focus', refresh)
  setInterval(refresh, 2000)
})
