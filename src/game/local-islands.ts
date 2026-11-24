import type { ExpeditionRecord } from '../save/expedition-record'
import type { SaveRecord } from '../save/save-record'
import { islandBiome } from '../world/biomes'
import type { IslandResetSettings } from '../world/island-admin'
import { dockArrival } from '../world/island-admin'
import { GENERATOR_VERSION } from '../world/grid'
import { IslandNetwork } from '../world/island-network'
import type { ChartIsland, Destination } from '../world/sea-chart'
import { Session } from './session'

export class LocalIslands {
  private readonly network: IslandNetwork

  constructor(readonly record: ExpeditionRecord) {
    this.network = new IslandNetwork(record.islands)
  }

  static start(session: Session) {
    const { id, name, mode, world } = session
    const island: ChartIsland = { code: id, name, mode, count: 0, location: { cell: [0, 0] }, biome: world.terrain.biome }
    return new LocalIslands({ title: name, current: id, islands: [island] })
  }

  chart() {
    return this.network.chart(this.record.current, () => 0)!
  }

  destination(destination: Destination, newCode: () => string, random = Math.random) {
    if ('code' in destination) {
      if (!this.network.canSail(this.record.current, destination.code)) {
        throw new Error('Zu dieser Insel führt von hier keine bekannte Route.')
      }
      return { island: this.record.islands.find(island => island.code === destination.code)! }
    }
    const location = this.network.explore(this.record.current, destination.explore, () => Math.floor(random() * 100), random)
    let seed: string
    do { seed = newCode() } while (this.network.has(seed))
    const island: ChartIsland = {
      code: seed, name: this.network.allocateName(), mode: 'collect', count: 0, location, biome: islandBiome(seed, GENERATOR_VERSION),
    }
    return { island, seed }
  }

  arrive(island: ChartIsland, discovery: boolean) {
    const islands = discovery ? [...this.record.islands, island] : this.record.islands
    return new LocalIslands({ ...this.record, current: island.code, islands })
  }

  regenerate(source: Session, { seed, biome, width, depth = width, shape, environment }: IslandResetSettings) {
    const next = new Session(source.id, source.name, seed, source.mode, {
      ...source.snapshot(), ...environment, seed, generator: GENERATOR_VERSION, width, depth, shape, biome,
      deltas: new Uint32Array(), fires: [], chests: undefined,
      achievements: undefined,
    })
    next.player.teleport(dockArrival(next.world.dock.position))
    const islands = this.record.islands.map(island => island.code === this.record.current ? { ...island, biome } : island)
    return { next, local: new LocalIslands({ ...this.record, islands }) }
  }
}

/** Restore the island's world and move the active character onto its protected dock. */
export function localArrival(source: Session, island: ChartIsland, saved?: SaveRecord, seed?: string) {
  if (saved && (saved.name !== island.name || saved.mode !== island.mode)) {
    throw new Error('Der Spielstand passt nicht zur Zielinsel.')
  }
  const islandSeed = saved?.seed ?? seed
  if (!islandSeed) throw new Error('Der Spielstand der Zielinsel wurde nicht gefunden.')
  const target = new Session(source.id, island.name, islandSeed, island.mode, saved)
  target.player.teleport({ position: [...target.world.dock.position], yaw: 0, pitch: -.12 })
  target.character.restore(source.character.snapshot())
  target.bar.splice(0, target.bar.length, ...source.bar)
  target.select(source.savedSelection)
  target.tutorial = source.tutorial
  return target
}
