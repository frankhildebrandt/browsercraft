import { ROOM_SIZE, type FlightDestination, type Island } from '../multiplayer/protocol'
import { biomeName } from '../world/biomes'
import { button, el } from './elements'

/** One unknown outbound flight becomes a single named route. On a moon the board only offers known islands. */
export function flightBoard(list: HTMLElement, status: HTMLElement, routes: Island[], lunar: boolean,
  launch: (destination: FlightDestination) => void) {
  if (!routes.length) {
    status.textContent = lunar ? 'Von hier ist noch keine Rückroute bekannt.' :
      'Der erste Start führt zu einem neuen oder bereits entdeckten Mond. Danach fliegt diese Station immer dorthin.'
    if (!lunar) list.replaceChildren(flightRow('Unbekannter Mond', 'Erstflug', button('Starten', () => launch({ rocket: true }), 'primary')))
    return
  }
  status.textContent = lunar ? 'Wähle die Insel für deine Rückreise.' : 'Diese Raketenstation ist mit einem Mond verbunden.'
  list.replaceChildren(...routes.map(({ code, name, biome, count, mode }) => {
    const full = count >= ROOM_SIZE
    const action = button(full ? 'Belegt' : 'Starten', () => launch({ rocket: true, code, name }), 'primary')
    action.disabled = full
    action.setAttribute('aria-label', full ? `${name} ist voll` : `Nach ${name} fliegen`)
    const detail = [biome && biomeName(biome), mode === 'free' ? 'Freies Bauen' : 'Survival', `${count}/${ROOM_SIZE}`]
    const row = flightRow(name, detail.filter(Boolean).join(' · '), action)
    row.dataset.biome = biome
    return row
  }))
}

function flightRow(name: string, detail: string, action: HTMLButtonElement) {
  const item = el('li', 'island-destination flight-destination')
  const info = el('div')
  info.append(el('strong', '', name), el('small', '', detail))
  item.append(info, action)
  return item
}
