import { PerspectiveCamera } from 'three'
import { expect, test } from 'vitest'
import { Fires } from '../src/game/fire'
import type { FireSource } from '../src/game/fire'
import { DistantLights } from '../src/render/distant-lights'
import { FireEffects } from '../src/render/fire-effects'
import { pickLocalLights } from '../src/render/local-lights'
import { Block } from '../src/world/blocks'
import { cellIndex, GENERATOR_VERSION } from '../src/world/grid'
import { packBlockDelta } from '../src/world/voxel-delta'
import { World } from '../src/world/world'

test('distant lamps remain visible with their chunks unloaded and disappear on confirmed edits', () => {
  const torch = cellIndex(48, 62, -121), glow = cellIndex(-48, 62, -121)
  const world = new World('lights', 'Kiesel', [packBlockDelta(torch, Block.Torch), packBlockDelta(glow, Block.Glow)],
    GENERATOR_VERSION, false)
  const fire = new Fires(world)
  const lights = new DistantLights()
  lights.update(world, fire)
  lights.animate(0, 540, 0, 43, 440, 1)
  expect(lights.object.visible).toBe(true)
  const positions = lights.object.geometry.getAttribute('position')
  const drawn = () => Array.from({ length: lights.object.geometry.drawRange.count }, (_, i) => positions.getX(i))
  expect(drawn()).toEqual(expect.arrayContaining([-47.5, 48.5]))

  world.applyRemote(48, 62, -121, Block.Air)
  lights.update(world, fire)
  expect(drawn()).toContain(-47.5)
  expect(drawn()).not.toContain(48.5)
  lights.clear()
  expect(lights.object.visible).toBe(false)
})

test('light sources reach farther and keep the point-light budget in both quality modes', () => {
  const camera = new PerspectiveCamera(69, 16 / 9, .055, 174)
  camera.updateMatrixWorld()
  const fire = new FireEffects()
  fire.update([
    { cell: [0, 0, -4], kind: 'glow' },
    { cell: [0, 0, -8], kind: 'campfire' },
    ...Array.from({ length: 10 }, (_, i): FireSource => ({ cell: [i * 3 - 14, 0, -20], kind: 'torch' })),
  ])
  fire.animate(0, 540, camera, 43, 74, true)
  expect(fire.lights.filter(light => light.intensity > 0)).toHaveLength(8)
  expect(fire.lights.map(light => light.distance)).toEqual(expect.arrayContaining([18, 20, 24]))

  fire.animate(1, 540, camera, 43, 74, false)
  expect(fire.lights.filter(light => light.visible)).toHaveLength(4)
})

test('a cluster of nearby torches leaves room for the next area in the lighting budget', () => {
  const cluster: FireSource[] = [0, 1, 2, 3, 4].map(x => ({ cell: [x, 1, 1], kind: 'torch' }))
  const farther: FireSource = { cell: [14, 1, 1], kind: 'campfire' }
  expect(pickLocalLights([...cluster, farther], 4)).toEqual([cluster[0], farther, cluster[1], cluster[2]])
})
