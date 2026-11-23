import { biomes } from '../world/biomes'
import { ISLAND_NAME_LIMIT, validChartCell } from '../world/sea-chart'
import type { ChartIsland } from '../world/sea-chart'

export interface ExpeditionRecord {
  title: string
  current: string
  islands: readonly ChartIsland[]
}

const title = (name: unknown): name is string =>
  typeof name === 'string' && name.length <= ISLAND_NAME_LIMIT && Boolean(name.trim())

function chartIsland(value: unknown): value is ChartIsland {
  if (!value || typeof value !== 'object') return false
  const island = value as Partial<ChartIsland>
  const site = island.location
  return typeof island.code === 'string' && Boolean(island.code) && title(island.name) &&
    (island.mode === 'free' || island.mode === 'collect') && island.count === 0 &&
    Boolean(site && validChartCell(site.cell) && (site.position === undefined || validChartCell(site.position)) &&
      (site.parent === undefined || (typeof site.parent === 'string' && site.parent !== island.code))) &&
    (island.biome === 'temperate' || (typeof island.biome === 'string' && Object.hasOwn(biomes, island.biome)))
}

export function validExpedition(value: unknown, root: string, name: string, mode: string): value is ExpeditionRecord {
  if (!value || typeof value !== 'object') return false
  const data = value as Partial<ExpeditionRecord>
  if (!title(data.title) || !Array.isArray(data.islands) || !data.islands.every(chartIsland)) return false
  const islands: readonly ChartIsland[] = data.islands
  const current = islands.find(island => island.code === data.current)
  return current?.name === name && current.mode === mode &&
    islands[0]?.code === root && islands[0].name === data.title &&
    new Set(islands.map(island => island.code)).size === islands.length
}
