import { HOTBAR_SIZE, Inventory, validSlot } from '../game/inventory'
import { initialPrefabChests } from '../game/prefab-chests'
import { DEFAULT_BAR } from '../game/session'
import { isCreativeItem } from '../items/catalog'
import { validIslandBiome } from '../world/biomes'
import { dockArrival } from '../world/island-admin'
import { upgradedLayout } from '../world/island-layout-upgrade'
import { validOutline } from '../world/island-outlines'
import { playableGenerator } from '../world/grid'
import { validIslandWidth } from '../world/island-size'
import { DAY_LENGTH, validSkyOverride } from '../world/night-sky'
import { validEffectOverride } from '../world/island-effects'
import { Terrain } from '../world/terrain'
import { validWeatherOverride, validWeatherTime, validWindTravel } from '../world/weather'
import { makeRecord, readSaveIdentity } from './save-record'
import type { SaveRecord } from './save-record'

function islandStart(layout: ReturnType<typeof upgradedLayout>) {
  const terrain = new Terrain(layout.seed, layout.generator, layout.width, layout.shape, layout.biome, layout.depth)
  return { pose: dockArrival(terrain.dock.position), chests: initialPrefabChests(terrain) }
}

/** Start a fresh island at its dock while keeping the save slot and the island chart. */
export function regenerateIsland(record: SaveRecord): SaveRecord {
  const layout = upgradedLayout(record)
  return {
    ...record, ...layout, ...islandStart(layout), revision: record.revision + 1,
    inventory: new Inventory().slots, bar: [...DEFAULT_BAR], selected: 0, offshore: undefined, satiation: undefined,
    deltas: new Uint32Array(), fires: [], achievements: undefined,
  }
}

/** Recover a known save by discarding the damaged island state. */
export function recoverIsland(value: unknown, id: string): SaveRecord {
  const { record, name, seed, mode, generator, expedition } = readSaveIdentity(value, id)
  const layout = upgradedLayout({ seed, generator,
    width: validIslandWidth(record.width) ? record.width : undefined,
    depth: validIslandWidth(record.depth) ? record.depth : undefined,
    shape: validOutline(record.shape) ? record.shape : undefined,
    biome: validIslandBiome(record.biome) ? record.biome : expedition?.islands.find(island => island.code === expedition.current)?.biome,
  })
  const keepCharacter = playableGenerator(generator)
  const { revision, inventory, selected, bar, tutorial, time, weatherTime, windTravel, weatherOverride, skyOverride, effectOverride } = record
  const hasRevision = typeof revision === 'number' && Number.isSafeInteger(revision) && revision > 0 && revision < Number.MAX_SAFE_INTEGER - 1
  return makeRecord({
    ...layout, ...islandStart(layout), id, name, mode, deltas: new Uint32Array(), fires: [],
    inventory: new Inventory().slots.map((_, i) => {
      const slot: unknown = keepCharacter && Array.isArray(inventory) ? inventory[i] : undefined
      return validSlot(slot) ? slot : null
    }),
    bar: DEFAULT_BAR.map((fallback, i) => {
      const item = keepCharacter && Array.isArray(bar) ? bar[i] : undefined
      return typeof item === 'number' && Number.isInteger(item) && isCreativeItem(item) ? item : fallback
    }),
    selected: keepCharacter && typeof selected === 'number' && Number.isInteger(selected) && selected >= 0 && selected < HOTBAR_SIZE ? selected : 0,
    tutorial: tutorial === 5 || tutorial === 4 || tutorial === 3 || tutorial === 2 || tutorial === 1 ? tutorial : 0,
    time: typeof time === 'number' && time >= 0 && time < DAY_LENGTH ? time : 78,
    weatherTime: validWeatherTime(weatherTime) ? weatherTime : 0,
    windTravel: validWindTravel(windTravel) ? windTravel : [0, 0],
    weatherOverride: validWeatherOverride(weatherOverride) ? weatherOverride : null,
    skyOverride: validSkyOverride(skyOverride) ? skyOverride : null,
    effectOverride: validEffectOverride(effectOverride) ? effectOverride : null,
  }, hasRevision ? revision + 1 : Date.now(), expedition)
}
