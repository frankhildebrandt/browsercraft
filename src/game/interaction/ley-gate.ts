import { Block } from '../../world/block-ids'
import { sameCell, type Vec3 } from '../../world/grid'
import { leyGateLayout } from '../../world/prefabs/island/parts/violet-city/ley-gate'
import type { Session } from '../session'
import { teleportLanding } from '../teleport-landing'
import type { InteractionFeedback } from './feedback'

/** Resolve only the two authored gates and their rune stones in the authoritative generated city. */
export function useLeyStone(session: Session, cell: Vec3, feedback: InteractionFeedback) {
  const { world } = session
  const city = Array.from(world.terrain.nearbySurfacePrefabs(cell[0], cell[2], 1)).find(p => p.design.id === 'violet-ring-city' && p.contains(cell))
  if (!city) return feedback.notice('Dieser Stein ist mit keiner Leypforte verbunden.')
  const { shrine, landing, runes } = leyGateLayout(city)
  if (sameCell(cell, landing) || sameCell(cell, shrine)) {
    if (world.read(...cell) !== Block.LeyGate) return feedback.notice('Hier fehlt der Pfortenstein.')
    const ascending = sameCell(cell, shrine)
    if (ascending && !runes.every(at => world.read(...at) === Block.LitLeyRune))
      return feedback.notice('Die Inschrift lautet „Vom einzelnen Goldstrich bis zum dritten erwacht der Kreis.“')
    const dest = ascending ? landing : shrine
    if (feedback.leyTravel) {
      if (!feedback.leyTravel(dest)) feedback.notice('Die gegenüberliegende Pforte ist versperrt.')
    } else {
      const position = world.read(...dest) === Block.LeyGate ? teleportLanding(world, dest, []) : undefined
      if (position) session.player.teleport({ ...session.player.pose, position })
      else feedback.notice('Die gegenüberliegende Pforte ist versperrt.')
    }
    return
  }
  const index = runes.findIndex(at => sameCell(at, cell))
  if (index < 0) return feedback.notice('Dieser Stein gehört zu keinem Runenkreis.')
  const states = runes.map(at => world.read(...at))
  if (states.some(id => id !== Block.LeyRune && id !== Block.LitLeyRune)) return feedback.notice('Der Runenkreis ist unterbrochen.')
  if (states[index] === Block.LitLeyRune) return feedback.notice('Die Rune leuchtet bereits.')
  const correct = index === states.indexOf(Block.LeyRune)
  const changed = world.replaceBlockStates(runes.map((at, i) => ({ cell: at, from: states[i],
    block: correct && i <= index ? Block.LitLeyRune : Block.LeyRune })))
  if (changed || !correct) feedback.notice(!correct ? 'Der Kreis erlischt. Zähle die Goldstriche vor den Runen.' :
    index === 2 ? 'Alle drei Runen leuchten. Berühre die Leypforte.' : 'Die Rune erwacht.')
}
