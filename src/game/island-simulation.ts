import type { Vec3 } from '../world/grid'
import type { World } from '../world/world'
import { Fires } from './fire'

/** An authoritative island advances once per tick, regardless of its number of players. */
export class IslandSimulation {
  constructor(readonly world: World, readonly fire: Fires = new Fires(world)) {}

  advance(dt: number, occupied: (cell: Vec3) => boolean, drift?: (from: Vec3, to: Vec3, id: number) => void) {
    let fireMoved = false
    const blocksMoved = this.world.gravity.advance(dt, occupied, (from, to) => {
      if (this.fire.relocate(from, to)) fireMoved = true
      if (drift && (from[0] !== to[0] || from[2] !== to[2])) drift(from, to, this.world.baseAt(...to))
    })
    const waterMoved = this.world.water.advance(dt)
    const fireChanged = this.fire.advance(dt) || fireMoved
    return { changed: blocksMoved || waterMoved || fireChanged, fireChanged }
  }
}
