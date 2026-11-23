import { IslandNetwork as SharedIslandNetwork } from '../src/world/island-network'
import { allocateIslandName, islandNameKey } from '../src/world/island-names'
import type { Island } from '../src/world/sea-chart'
import type { RoomStore } from './room-store'

export class IslandNetwork extends SharedIslandNetwork {
  constructor(store: RoomStore) {
    super()
    const existing = store.list().sort((a, b) => a.code.localeCompare(b.code))
    this.restoreNames(existing, store)
    for (const island of existing) {
      if (island.location) this.add({ ...island, location: island.location })
    }
    for (const island of existing) {
      if (island.location) continue
      const record = store.read(island.code)
      if (!record) continue
      const location = { cell: this.root() }
      store.write({ ...record, location })
      this.add({ ...island, location })
    }
  }

  /** Keep the first existing spelling of each name and persist disambiguated copies. */
  private restoreNames(islands: Island[], store: RoomStore) {
    const reserved = new Set(islands.map(island => islandNameKey(island.name)))
    const seen = new Set<string>()
    for (const island of islands) {
      const key = islandNameKey(island.name)
      if (!seen.has(key)) {
        seen.add(key)
        continue
      }
      const record = store.read(island.code)
      if (!record) throw new Error('Der Inselname konnte nicht wiederhergestellt werden.')
      const name = allocateIslandName(reserved, island.name)
      store.write({ ...record, island: name })
      island.name = name
      reserved.add(islandNameKey(name))
    }
  }
}
