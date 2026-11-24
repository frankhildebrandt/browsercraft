import { Block } from '../../../../block-ids'
import type { Vec3 } from '../../../../grid'
import type { IslandPrefab } from '../../island-prefab'

export type RoomUse = 'Kapelle' | 'Skriptorium' | 'Kräuterkammer' | 'Wärmestube' | 'Zelle'

export interface MonasteryRoom {
  use: RoomUse
  at: Vec3
  turn: 0 | 1 | 3
  width: number
  depth: number
}

/** Arrange the chapel and up to four domestic rooms around the walkable courtyard. */
export function rootMonasteryPlan(p: IslandPrefab) {
  const width = (p.appearance('Hofbreite', [7, 9, 11]) - 1) / 2
  const wingSpan = p.appearance('Flügelbreite', [5, 7]) === 5 ? 2 : 3
  const depth = 2 * wingSpan + 2 + p.appearance('Zusätzlicher Umgang', [0, 1])
  p.describe('Hoftiefe', depth * 2 + 1)
  const layout = p.appearance('Grundriss', ['Offener U-Hof', 'Gerader Kreuzgang', 'Versetzter Hof'])
  const count = p.appearance('Räume', [3, 4, 5])
  const flip = p.appearance('Skriptorium', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const age = p.appearance('Baualter', ['Älterer Bruchstein', 'Später Quaderbau'])
  const condition = p.appearance('Erhaltungszustand', ['Erhaltene Dächer', 'Teilweise eingestürzt', 'Von Wurzeln durchzogen'])
  const color = p.appearance('Fensterbilder', ['Abendlicht', 'Wurzelzweige', 'Waldhimmel'])
  const height = p.appearance('Traufhöhe', [5, 6])
  const chapelDepth = width <= 4 ? 3 : 4
  const chapelWidth = width <= 4 ? 3 : 4
  const { RootAmberGlass: amber, RootGreenGlass: green, RootVioletGlass: violet } = Block
  const panes: readonly [number, number, number] = color === 'Abendlicht'
    ? [amber, violet, green] : color === 'Wurzelzweige' ? [green, amber, violet] : [violet, green, amber]
  const rooms: MonasteryRoom[] = [{ use: 'Kapelle', at: [layout === 'Versetzter Hof' ? 2 * flip : 0, 0, -depth - chapelDepth - 1],
    turn: 0, width: chapelWidth, depth: chapelDepth }]
  const wing = (use: RoomUse, side: number, front: boolean): MonasteryRoom => {
    const offset = layout === 'Versetzter Hof' ? side : 0
    const row = (front ? 1 : -1) * (wingSpan + 1)
    const roomDepth = use === 'Skriptorium' ? 4 : 3
    return { use, at: [side * (width + roomDepth + 1), 0, row + offset], turn: side < 0 ? 3 : 1, width: wingSpan, depth: roomDepth }
  }
  rooms.push(wing('Skriptorium', flip, layout === 'Offener U-Hof'))
  rooms.push(wing('Kräuterkammer', -flip, false))
  if (count >= 4) rooms.push(wing('Wärmestube', -flip, true))
  if (count === 5) rooms.push(wing('Zelle', flip, layout !== 'Offener U-Hof'))
  return { width, depth, condition, height, rooms, panes,
    stone: age === 'Älterer Bruchstein' ? Block.MossCobble : Block.CrownAshlar }
}

export type RootMonasteryPlan = ReturnType<typeof rootMonasteryPlan>
