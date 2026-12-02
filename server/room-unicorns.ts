import { UnicornMind, UNICORN_NOTICE_DISTANCE } from '../src/game/unicorn-mind'
import { unicornSample, type UnicornSample } from '../src/game/unicorn-snapshots'
import { sameCell, type Vec3 } from '../src/world/grid'
import { UnicornHabitats, type UnicornPasture } from '../src/world/unicorn-habitats'
import type { World } from '../src/world/world'

/** A nearby animal makes one decision for everyone watching it, including players who join mid-encounter. */
export class RoomUnicorns {
  private readonly habitats: UnicornHabitats
  private readonly minds = new Map<string, { pasture: UnicornPasture; mind: UnicornMind }>()
  private readonly load: { radius: number; column: (x: number, z: number) => void }

  constructor(private readonly world: World, loadColumn: (x: number, z: number) => void) {
    this.habitats = new UnicornHabitats(world)
    this.load = { radius: UNICORN_NOTICE_DISTANCE, column: loadColumn }
  }

  update(time: number, players: readonly Vec3[]) {
    const nearby = new Map<string, UnicornPasture>()
    const samples: UnicornSample[] = []
    for (const [x, y, z] of players) {
      for (const pasture of this.habitats.nearby(x, z, 32, this.load)) {
        if (Math.abs(y - pasture.from[1]) <= 12) nearby.set(pasture.id, pasture)
      }
    }
    for (const [id, { mind, pasture }] of this.minds) {
      if (nearby.has(id)) continue
      // When the visitor leaves or boards a gondola, finish the walk back for distant observers.
      if (mind.engaged) {
        const [x, , z] = pasture.from
        const current = this.habitats.nearby(x, z, 0).find(p => p.id === id)
        if (current) { nearby.set(id, current); continue }
      }
      this.minds.delete(id)
    }
    for (const [id, pasture] of nearby) {
      const previous = this.minds.get(id)
      const mind = previous?.pasture.variant === pasture.variant && sameCell(previous.pasture.from, pasture.from)
        ? previous.mind : new UnicornMind()
      this.minds.set(id, { pasture, mind })
      const pose = mind.update(pasture, time, players, this.world.voxelAt)
      if (mind.engaged) samples.push(unicornSample(pasture, pose))
    }
    return samples
  }
}
