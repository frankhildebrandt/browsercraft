import { ConstructionLayout, packConstructions, type ConstructionRuns } from './construction-layout'
import { initialPrefabChests } from '../game/prefab-chests'
import type { ChestRecord } from '../game/chest-storage'
import type { CaveEntrance } from './caves/cave-mouth'
import { cellIndex, chunkOf, type Vec3 } from './grid'
import { trailKey } from './graded-trail'
import { PALM_REACH } from './palm-shape'
import { surveyedLandmark, type LandmarkData } from './prefabs/island/landmark-view'
import type { Terrain } from './terrain'
import type { CablewayRoute } from './cableway/route'
import type { TrailDirection } from './trail-signs'

export interface IslandSurveyData {
  cableways: readonly CablewayRoute[]
  constructions: ConstructionRuns[]
  paths: Int32Array<ArrayBuffer>
  cuts: Int32Array<ArrayBuffer>
  landmarks: LandmarkData[]
  entrances: readonly CaveEntrance[]
  signs: [number, readonly TrailDirection[]][]
  chests: ChestRecord[]
}

export function generatedConstructions(terrain: Terrain) {
  terrain.prepareTrails()
  function* cells() {
    for (const prefab of terrain.prefabs) yield* prefab.overview()
    yield* terrain.trailLanternBlocks()
    yield* terrain.trailRailBlocks()
    yield* terrain.trailSignBlocks()
    yield* terrain.trailWorkBlocks()
    yield* terrain.cablewayBlocks()
  }
  return packConstructions(cells())
}

/** Export the generated information needed on the render thread. */
export function surveyIsland(terrain: Terrain): IslandSurveyData {
  const constructions = generatedConstructions(terrain).data
  const signs: IslandSurveyData['signs'] = []
  for (const [cell] of terrain.trailSignBlocks()) {
    const directions = terrain.trailDirections(cell)
    if (directions) signs.push([cellIndex(...cell), directions])
  }
  return {
    constructions, signs, cableways: terrain.cableways, entrances: terrain.caveEntrances, chests: initialPrefabChests(terrain),
    paths: Int32Array.from(Array.from(terrain.surveyedPaths()).flat()),
    cuts: Int32Array.from(Array.from(terrain.surveyedCuts()).flat()),
    landmarks: terrain.prefabs.map(prefab => prefab.landmarkData()),
  }
}

function pairs(values: Int32Array) {
  const result = new Map<number, number>()
  for (let i = 0; i < values.length; i += 2) result.set(values[i], values[i + 1])
  return result
}

export class IslandSurvey {
  readonly constructions
  readonly landmarks
  readonly entrances
  readonly chests
  readonly signs
  private readonly cuts
  private readonly paths = new Map<number, [number, number]>()

  constructor(data: IslandSurveyData) {
    this.constructions = new ConstructionLayout(data.constructions)
    this.cuts = pairs(data.cuts)
    this.landmarks = data.landmarks.map(surveyedLandmark)
    this.entrances = data.entrances
    this.chests = data.chests
    this.signs = new Map(data.signs)
    for (let i = 0; i < data.paths.length; i += 3) this.paths.set(data.paths[i], [data.paths[i + 1], data.paths[i + 2]])
  }

  surface(terrain: Terrain, x: number, z: number) {
    const key = trailKey(x, z)
    return terrain.sampleSurveyedSurface(x, z, this.cuts.get(key), this.paths.get(key))
  }

  prefabAt(position: Vec3) { return this.landmarks.find(site => site.contains(position)) }

  nearbyPrefabs(x: number, z: number, reach: number) {
    const minX = chunkOf(x - reach), maxX = chunkOf(x + reach), minZ = chunkOf(z - reach), maxZ = chunkOf(z + reach)
    return this.landmarks.filter(site => {
      const margin = site.design.landmark ? PALM_REACH : 5
      return chunkOf(site.minX - margin) <= maxX && chunkOf(site.maxX + margin) >= minX &&
        chunkOf(site.minZ - margin) <= maxZ && chunkOf(site.maxZ + margin) >= minZ
    })
  }
}
