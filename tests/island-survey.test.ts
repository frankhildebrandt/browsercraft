import { expect, test } from 'vitest'
import { initialPrefabChests } from '../src/game/prefab-chests'
import type { Vec3 } from '../src/world/grid'
import { generatedConstructions, surveyIsland } from '../src/world/island-survey'
import { World } from '../src/world/world'

test('the browser can use a streamed Tangwälder plan without generating it again', () => {
  const seed = 'f7666373-4364-497d-ab35-1b565c4358bd'
  const reference = new World('reference', seed, [], undefined, true, undefined, 1536, 'archipelago', 'kelpkueste')
  const world = new World('browser', seed, [], undefined, true, undefined, 1536, 'archipelago', 'kelpkueste')
  const data = structuredClone(surveyIsland(reference.terrain))
  const generate = () => { throw new Error('Island planning ran on the browser thread.') }
  world.terrain.prepareTrails = generate
  world.expectSurvey()
  expect(world.prefabCount).toBe(0)
  expect([...world.constructionBlocks()]).toEqual([...world.dock.constructionBlocks()])
  world.installSurvey(data)
  expect(world.prefabCount).toBeGreaterThan(0)
  expect(world.prefabCount).toBe(reference.terrain.prefabs.length)
  expect([...world.constructionBlocks()]).toEqual([...world.dock.constructionBlocks(), ...generatedConstructions(reference.terrain)])
  expect(world.chests.snapshot()).toEqual(initialPrefabChests(reference.terrain))
  expect(world.caveEntrances).toEqual(reference.terrain.caveEntrances)
  for (const feature of reference.terrain.prefabs) {
    const at: Vec3 = [feature.x, feature.y, feature.z]
    const expected = reference.terrain.prefabAt(at)!
    expect(world.prefabAt(at)?.design.id).toBe(expected.design.id)
    expect(world.prefabAt(at)?.configuration).toEqual(expected.configuration)
    expect(world.prefabAt(at)?.writtenBlock(at)).toBe(expected.writtenBlock(at))
  }
  for (const [at] of reference.terrain.trailSignBlocks()) expect(world.trailDirections(at)).toEqual(reference.terrain.trailDirections(at))
  for (const [index] of [...reference.terrain.surveyedPaths(), ...reference.terrain.surveyedCuts()]) {
    const x = ((index + 32768) & 65535) - 32768, z = (index - x) / 65536
    expect(world.overviewSurface(x, z)).toEqual(reference.terrain.sampleSurface(x, z))
  }
})
