import { INVENTORY_SIZE, validSlot, validSlots } from '../src/game/inventory'
import { MAX_HEALTH, validOffshore } from '../src/game/offshore'
import { MAX_SATIATION, validSatiation } from '../src/game/food/satiation'
import { validCombatProgress } from '../src/game/combat/progress'
import { validCode, validIslandName, validPose } from '../src/multiplayer/protocol'
import type { RoomRecord, StoredPlayer } from '../src/multiplayer/protocol'
import { validWorldBiome } from '../src/world/biomes'
import { playableGenerator, validSavedGenerator } from '../src/world/grid'
import { validIslandRevision, validIslandSeed } from '../src/world/island-admin'
import { upgradedLayout } from '../src/world/island-layout-upgrade'
import { validSavedOutline } from '../src/world/island-outlines'
import { islandDimensions, validSavedSize } from '../src/world/island-size'
import { DAY_LENGTH, validSkyOverride } from '../src/world/night-sky'
import { validEffectOverride } from '../src/world/island-effects'
import { validChartCell } from '../src/world/sea-chart'
import { deltaFitsIsland } from '../src/world/voxel-delta'
import { validWeatherOverride, validWeatherTime, validWindTravel } from '../src/world/weather'
import { validFires } from '../src/game/fire'
import { validSavedChests, type GeneratedChestChecks } from '../src/save/saved-chests'
import { initialPrefabChests } from '../src/game/prefab-chests'
import { Terrain } from '../src/world/terrain'

export const accountKey = (key: string) => /^[a-f0-9]{64}$/.test(key)
export const MAX_ISLAND_ADMINS = 128
const validAdministrators = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length <= MAX_ISLAND_ADMINS && value.every(key => typeof key === 'string' && accountKey(key))
const object = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value))
const validCheckpoint = (value: unknown): value is number => validIslandRevision(value) && value > 0
const validTime = (time: number) => Number.isFinite(time) && time >= 0 && time < DAY_LENGTH

function validPlayers(players: unknown) {
  return object(players) && Object.entries(players).every(([key, player]) =>
    accountKey(key) && object(player) && validSlots(player.inventory) && validOffshore(player.offshore) &&
    (player.satiation === undefined || validSatiation(player.satiation)) &&
    (player.combat === undefined || validCombatProgress(player.combat)) &&
    (player.revision === undefined || validCheckpoint(player.revision)))
}

function validIdentity(code: string, value: RoomRecord & { format: number }) {
  const { format, seed, island, generator, location, owner, mode, administrators } = value
  return format === 1 && value.code === code && validIslandSeed(seed) && validSavedGenerator(generator) &&
    (island === undefined || validIslandName(island)) && (owner === undefined || typeof owner === 'string' && accountKey(owner)) &&
    (administrators === undefined || validAdministrators(administrators)) &&
    (mode === undefined || mode === 'free' || mode === 'collect') &&
    (location === undefined || location && validChartCell(location.cell) &&
      (location.position === undefined || validChartCell(location.position)) &&
      (location.parent === undefined || validCode(location.parent) && location.parent !== code) &&
      (location.moon === undefined || validCode(location.moon) && location.moon !== code) &&
      (location.liner === undefined || location.liner === true))
}

function validState(room: RoomRecord, chestChecks?: GeneratedChestChecks) {
  const { seed, generator, width, depth, shape, biome, time, weatherTime, weatherOverride, skyOverride, effectOverride, windTravel,
    deltas, fires, players, positions, mode, islandRevision } = room
  if (!validSavedSize(width, depth, generator) || !validSavedOutline(shape, generator) ||
    biome !== undefined && !validWorldBiome(biome) || !Array.isArray(deltas)) return false
  const size = islandDimensions(seed, generator, width, depth)
  return validTime(time) && (weatherTime === undefined || validWeatherTime(weatherTime)) &&
    (weatherOverride === undefined || validWeatherOverride(weatherOverride)) && (skyOverride === undefined || validSkyOverride(skyOverride)) &&
    (effectOverride === undefined || validEffectOverride(effectOverride)) &&
    (windTravel === undefined || validWindTravel(windTravel)) && (islandRevision === undefined || validIslandRevision(islandRevision)) &&
    deltas.every(delta => deltaFitsIsland(delta, size.width, size.depth)) && validFires(fires, size.width, size.depth) &&
    (players === undefined || mode === 'collect' && validPlayers(players)) &&
    (positions === undefined || object(positions) && Object.entries(positions).every(([key, pose]) => accountKey(key) && validPose(pose))) &&
    validSavedChests(room, size, chestChecks)
}

function recoverPlayers(players: unknown): RoomRecord['players'] {
  if (!object(players)) return
  const recovered: Record<string, StoredPlayer> = {}
  for (const [key, player] of Object.entries(players)) {
    if (!accountKey(key) || !object(player) || !Array.isArray(player.inventory)) continue
    const slots = player.inventory
    recovered[key] = {
      inventory: Array.from({ length: INVENTORY_SIZE }, (_, i) => validSlot(slots[i]) ? slots[i] : null),
      offshore: validOffshore(player.offshore) ? player.offshore : { health: MAX_HEALTH, exposure: 0 },
      satiation: validSatiation(player.satiation) ? player.satiation : MAX_SATIATION,
      ...(validCombatProgress(player.combat) && { combat: player.combat }),
      revision: validCheckpoint(player.revision) ? player.revision : undefined,
    }
  }
  return recovered
}

export function resetRoom(room: RoomRecord, recover: boolean): RoomRecord {
  const { code, island, seed, generator, width, depth, shape, biome, location, mode, owner, time, weatherTime, weatherOverride,
    skyOverride, effectOverride, windTravel, islandRevision, players } = room
  const size = validSavedSize(width, depth, generator) ? { width, depth } : {}
  const layout = upgradedLayout({ seed, generator, ...size,
    shape: validSavedOutline(shape, generator) ? shape : undefined, biome: validWorldBiome(biome) ? biome : undefined })
  const terrain = new Terrain(layout.seed, layout.generator, layout.width, layout.shape, layout.biome, layout.depth)
  return {
    ...layout, code, island, location, mode, owner, administrators: room.administrators, time: validTime(time) ? time : 78,
    weatherTime: validWeatherTime(weatherTime) ? weatherTime : undefined,
    weatherOverride: validWeatherOverride(weatherOverride) ? weatherOverride : undefined,
    skyOverride: validSkyOverride(skyOverride) ? skyOverride : undefined,
    effectOverride: validEffectOverride(effectOverride) ? effectOverride : undefined,
    windTravel: validWindTravel(windTravel) ? windTravel : undefined,
    islandRevision: islandRevision === undefined ? 1 : validIslandRevision(islandRevision) && islandRevision < Number.MAX_SAFE_INTEGER
      ? islandRevision + 1 : Date.now(),
    deltas: [], fires: [], chests: initialPrefabChests(terrain),
    players: recover && playableGenerator(generator) && mode === 'collect' ? recoverPlayers(players) : undefined,
  }
}

/**
 * Drop chest inventories that no longer belong to a chest, e.g. after a prefab redesign moved a generated chest, so
 * the island keeps its block edits and players. Returns undefined when there is nothing to drop.
 */
function withoutStrayChests(room: RoomRecord, checks?: GeneratedChestChecks): RoomRecord | undefined {
  const { chests, seed, generator, width, depth } = room
  if (!Array.isArray(chests) || !validSavedSize(width, depth, generator)) return
  const size = islandDimensions(seed, generator, width, depth)
  const kept = chests.filter(chest => validSavedChests({ ...room, chests: [chest] }, size, checks))
  return kept.length === chests.length ? undefined : { ...room, chests: kept }
}

function parseRoom(code: string, body: string) {
  const saved = JSON.parse(body) as RoomRecord & { format: number }
  if (!saved || !validIdentity(code, saved)) throw new Error('Der Raumspielstand ist beschädigt oder inkompatibel.')
  return saved
}

/** List the island and its characters without generating terrain. Only a full read may supply chest contents. */
export function roomForIndex(code: string, body: string) {
  const { chests, ...record } = parseRoom(code, body)
  if (playableGenerator(record.generator) && validState(record)) return record
}

/**
 * Validate the island identity independently of the data that can be rebuilt. A save whose only fault is a stray
 * chest inventory loads without it (`repaired`); any other fault regenerates the island (`recovered`).
 */
export function decodeRoom(code: string, body: string, cached?: { verified: boolean; chestChecks: GeneratedChestChecks }):
  { record: RoomRecord; recovered: boolean; repaired?: boolean } {
  const saved = parseRoom(code, body)
  if (cached?.verified || validState(saved, cached?.chestChecks)) return { record: saved, recovered: false }
  const repaired = withoutStrayChests(saved, cached?.chestChecks)
  if (repaired && validState(repaired, cached?.chestChecks)) return { record: repaired, recovered: false, repaired: true }
  return { record: resetRoom(saved, true), recovered: true }
}
