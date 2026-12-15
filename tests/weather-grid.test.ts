import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import { Precipitation } from '../src/render/precipitation'
import { weatherProfiles } from '../src/render/weather-quality'
import { Block } from '../src/world/block-ids'
import { AREA, HEIGHT } from '../src/world/grid'
import { clearWeather } from '../src/world/weather'
import { World } from '../src/world/world'

function fixture() {
  const world = new World('rain', 'Morgenbucht', [], undefined, false)
  const column = world.request(0, 0)
  world.acceptData(0, 0, column.revision, new Uint16Array(AREA * 37).fill(Block.Stone), null, new Map())
  return world
}

const rain = { ...clearWeather, rain: 1 }
function sample(particles: Precipitation, world: World, time: number, x = 0, z = 0) {
  particles.update(new Vector3(x, 45, z), time, time, 0, 0, rain, 1, true, weatherProfiles.ultra, false, world, true)
}

test('stable rain and mist fields need no new uploads until an edit or unload changes the roof', () => {
  const world = fixture()
  const weather = new Precipitation()
  const roof = weather.ground.rainCeiling.value
  const mist = weather.ground.mistFloor.value
  sample(weather, world, 0)
  const versions = [roof.version, mist.version]
  expect(roof.image.data![820]).toBe(37)
  sample(weather, world, .3)
  expect([roof.version, mist.version]).toEqual(versions)
  expect(world.set(0, 901, 0, Block.Boards)).toBe(true)
  sample(weather, world, .4)
  expect(roof.image.data![820]).toBe(37)
  sample(weather, world, .6)
  expect(roof.image.data![820]).toBe(902)
  world.remove(0, 0)
  sample(weather, world, .9)
  expect(roof.image.data![820]).toBe(HEIGHT)
})

test('sliding across a column boundary matches a new render, including diagonal and negative offsets', () => {
  const world = fixture()
  const moving = new Precipitation()
  for (const [x, z] of [[0, 0], [2, -3], [-2, 1], [-22, -21], [18, 19], [9, 9]]) {
    const reference = new Precipitation()
    sample(reference, world, 0, x, z)
    sample(moving, world, 0, x, z)
    for (const key of ['mistFloor', 'rainCeiling'] as const) {
      expect(moving.ground[key].value.image.data).toEqual(reference.ground[key].value.image.data)
    }
  }
})
