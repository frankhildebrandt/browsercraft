const { Bonjour } = require('bonjour-service')
const { isIPv4 } = require('node:net')
const { hostname, networkInterfaces } = require('node:os')
const { randomUUID } = require('node:crypto')

const type = 'browsercraft'
const instance = randomUUID()
const discovered = new Map()
let bonjour
let browser
let advertisement
let timer
let warning

function failed(error) {
  warning = 'Die LAN-Suche ist eingeschränkt. Prüfe den Zugriff auf das lokale Netzwerk.'
  console.warn('Browsercraft Bonjour:', error.message)
}

function scan() {
  browser?.stop()
  browser = bonjour.find({ type }, service => {
    if (service.txt?.instance === instance) return
    const address = service.addresses.includes(service.referer.address) ? service.referer.address : service.addresses.find(isIPv4)
    if (!isIPv4(address) || !Number.isInteger(service.port) || service.port < 1 || service.port > 65535) return
    discovered.set(service.fqdn, { name: service.name, url: `http://${address}:${service.port}/`, seen: Date.now() })
  })
  browser.on('down', service => discovered.delete(service.fqdn))
  for (const [id, service] of discovered) {
    if (Date.now() - service.seen > 25000) discovered.delete(id)
  }
}

exports.open = function open() {
  bonjour = new Bonjour({}, failed)
  bonjour.server.mdns.on('error', failed)
  scan()
  timer = setInterval(scan, 10000)
}

exports.snapshot = function snapshot() {
  return { servers: Array.from(discovered.values(), ({ name, url }) => ({ name, url })), warning, sharing: Boolean(advertisement) }
}

exports.addresses = function addresses(port) {
  const ips = Object.values(networkInterfaces()).flatMap(entries => entries ?? [])
    .filter(entry => !entry.internal && isIPv4(entry.address))
    .map(entry => entry.address)
  return [...new Set(ips)].sort().map(ip => `http://${ip}:${port}/`)
}

exports.share = function share(port) {
  const name = hostname().split('.')[0].slice(0, 40)
  advertisement = bonjour.publish({ type, port, name: `${name} (${instance.slice(0, 6)})`, disableIPv6: true, txt: { instance } })
}

exports.unshare = function unshare() {
  advertisement?.stop()
  advertisement = undefined
}

exports.close = function close() {
  clearInterval(timer)
  browser?.stop()
  bonjour?.destroy()
}
