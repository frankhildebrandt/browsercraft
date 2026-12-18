import type { IslandMapData } from '../world/island-map-data'
import type { IslandMapRequest } from '../world/island-map.worker'
import type { Terrain } from '../world/terrain'
import type { World } from '../world/world'

type MapWorld = Pick<World, 'terrain' | 'seed'>

/** Render the island once in a worker and share its raster between both map views. */
export class IslandMapSource {
  private cache?: { terrain: Terrain; data: Promise<IslandMapData>; controller: AbortController }

  load(world: MapWorld): Promise<IslandMapData> {
    if (this.cache?.terrain === world.terrain) return this.cache.data
    this.clear()
    const controller = new AbortController()
    const data = this.render(world, controller.signal).catch(error => {
      if (this.cache?.controller === controller) this.cache = undefined
      throw error
    })
    this.cache = { terrain: world.terrain, data, controller }
    return data
  }

  clear() {
    this.cache?.controller.abort()
    this.cache = undefined
  }

  private async render({ terrain, seed }: MapWorld, signal: AbortSignal) {
    const worker = new Worker(new URL('../world/island-map.worker.ts', import.meta.url), { type: 'module' })
    try {
      return await new Promise<IslandMapData>((resolve, reject) => {
        signal.onabort = () => reject(signal.reason)
        worker.onmessage = ({ data }: MessageEvent<IslandMapData>) => resolve(data)
        worker.onerror = worker.onmessageerror = () => reject(new Error('Die Karte konnte nicht geladen werden.'))
        const { version, width, depth, worldBiome: biome, shape } = terrain
        worker.postMessage({ seed, generator: version, width, depth, biome, shape } satisfies IslandMapRequest)
      })
    } finally {
      signal.onabort = null
      worker.terminate()
    }
  }
}
