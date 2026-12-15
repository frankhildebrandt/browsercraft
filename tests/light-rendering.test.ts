import { LIGHT_FADE_SECONDS } from 'slop3.js/lighting/slots'
import { PerspectiveCamera } from 'three'
import { campfireLight } from '../src/blocks/definitions/basic/campfire'
import { glowLight } from '../src/blocks/definitions/basic/glow'
import { torchLight } from '../src/blocks/definitions/basic/torch'
import litTidePrism from '../src/blocks/definitions/decoration/light/lit-tide-prism'
import { expect, test } from 'vitest'
import lichtspalt, { eyePositions, lightCell as slitLight } from '../scenes/lichtspalt'
import verdeckt, { eye, lightCell } from '../scenes/verdeckt'
import { Fires } from '../src/game/fire'
import type { FireSource } from '../src/game/fire'
import { DistantLights } from '../src/render/distant-lights'
import { FireEffects } from '../src/render/fire-effects'
import { LightVisibility } from '../src/render/light-visibility'
import { daylightDimming, lightPosition, pickLocalLights } from '../src/render/local-lights'
import { Block } from '../src/world/blocks'
import { cellIndex, GENERATOR_VERSION } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { raycast } from '../src/world/raycast'
import { packBlockDelta } from '../src/world/voxel-delta'
import { World } from '../src/world/world'

test('distant lamps remain visible with their chunks unloaded and disappear on confirmed edits', () => {
  const torch = cellIndex(48, 62, -121), glow = cellIndex(-48, 62, -121)
  const world = new World('lights', 'Kiesel', [packBlockDelta(torch, Block.Torch), packBlockDelta(glow, Block.Glow)],
    GENERATOR_VERSION, false)
  const fire = new Fires(world)
  const lights = new DistantLights()
  lights.update(world, fire)
  lights.animate(0, 540, 0, 1)
  expect(lights.object.visible).toBe(true)
  const positions = lights.object.geometry.getAttribute('position')
  // Generated island lights can share a coordinate with a player lamp. Check its full position.
  const find = (x: number, height: number) => {
    for (let i = 0; i < lights.object.geometry.drawRange.count; i++) {
      if (positions.getX(i) === x + .5 && positions.getY(i) === Math.fround(62 + height) && positions.getZ(i) === -120.5) return i
    }
    return -1
  }
  expect(find(48, torchLight.height)).toBeGreaterThanOrEqual(0)
  const color = lights.object.geometry.getAttribute('glowColor')
  const glowIndex = find(-48, glowLight.height)
  expect(glowIndex).toBeGreaterThanOrEqual(0)
  expect(color.getX(glowIndex)).toBeCloseTo(glowLight.distant.color[0])
  expect(color.getY(glowIndex)).toBeCloseTo(glowLight.distant.color[1])
  expect(color.getZ(glowIndex)).toBeCloseTo(glowLight.distant.color[2])

  world.applyRemote(48, 62, -121, Block.Air)
  lights.update(world, fire)
  expect(find(-48, glowLight.height)).toBeGreaterThanOrEqual(0)
  expect(find(48, torchLight.height)).toBe(-1)
  lights.clear()
  expect(lights.object.visible).toBe(false)
})

test('light sources reach farther and keep the point-light budget in both quality modes', () => {
  const camera = new PerspectiveCamera(69, 16 / 9, .055, 174)
  camera.updateMatrixWorld()
  const fire = new FireEffects()
  fire.update([
    { cell: [0, 0, -4], kind: 'glow', light: glowLight },
    { cell: [0, 0, -8], kind: 'campfire', light: campfireLight },
    ...Array.from({ length: 10 }, (_, i): FireSource => ({ cell: [i * 3 - 14, 0, -20], kind: 'torch', light: torchLight })),
  ])
  fire.animate(0, 540, camera, 74, 8)
  expect(fire.lights.filter(light => light.intensity > 0)).toHaveLength(8)
  expect(fire.lights.map(light => light.distance)).toEqual(expect.arrayContaining([18, 20, 24]))
  const lamp = fire.lights.find(light => light.distance === glowLight.reach)!
  expect(lamp.color.getHex()).toBe(glowLight.color)
  expect(lamp.intensity).toBe(glowLight.power)

  fire.animate(1, 540, camera, 74, 4)
  expect(fire.lights.filter(light => light.visible)).toHaveLength(4)

  fire.animate(2, 540, camera, 74, 16)
  expect(fire.lights.filter(light => light.intensity > 0)).toHaveLength(12)
  expect(fire.lights.filter(light => light.visible)).toHaveLength(16)
  expect(fire.lights.filter(light => light.visible && light.intensity === 0).every(light => light.distance === 0)).toBe(true)
})

test('point lights and the terrain uniform share the same fade when a lamp moves', () => {
  const camera = new PerspectiveCamera(69, 16 / 9, .055, 80)
  const fire = new FireEffects()
  const weights = fire.slots.weights
  fire.update([{ cell: [0, 0, -4], kind: 'glow', light: glowLight }])
  fire.animate(0, 540, camera, 50, 4)
  fire.update([{ cell: [4, 0, -4], kind: 'glow', light: glowLight }])
  fire.animate(LIGHT_FADE_SECONDS / 2, 540, camera, 50, 4)
  expect(fire.slots.weights).toBe(weights)
  expect([...weights.slice(0, 2)]).toEqual([.5, .5])
  expect(fire.lights.slice(0, 2).map(light => light.intensity)).toEqual([glowLight.power / 2, glowLight.power / 2])
  fire.animate(LIGHT_FADE_SECONDS, 540, camera, 50, 4)
  expect([...weights.slice(0, 2)]).toEqual([0, 1])
  expect(fire.lights[1].position.x).toBe(4.5)
})

test('the scene always shows the full point-light budget, so lamps coming and going never change the shader', () => {
  const camera = new PerspectiveCamera(69, 16 / 9, .055, 174)
  camera.updateMatrixWorld()
  const fire = new FireEffects()
  fire.reserve(16)
  expect(fire.lights.filter(light => light.visible)).toHaveLength(16)
  for (const count of [0, 1, 5, 14]) {
    fire.update(Array.from({ length: count }, (_, i): FireSource => ({ cell: [i * 3 - 14, 0, -20], kind: 'torch', light: torchLight })))
    fire.animate(count, 540, camera, 74, 16)
    expect(fire.lights.filter(light => light.visible)).toHaveLength(16)
    expect(fire.lights.filter(light => light.intensity > 0)).toHaveLength(count)
  }
})

test('an active tide prism draws drifting particles while a steady lamp draws none', () => {
  const camera = new PerspectiveCamera(69, 16 / 9, .055, 80)
  const effects = new FireEffects()
  const prism = { cell: [0, 0, -8] as Vec3, kind: 'glow' as const, light: litTidePrism.light! }
  effects.update([prism])
  effects.animate(2, 540, camera, 50, 8)
  expect(effects.object.visible).toBe(true)
  expect(effects.object.geometry.drawRange.count).toBeGreaterThan(0)
  effects.update([{ ...prism, light: glowLight }])
  effects.animate(3, 540, camera, 50, 8)
  expect(effects.object.visible).toBe(false)
  expect(effects.object.geometry.drawRange.count).toBe(0)
})

test('drifting particles use the color of their light source', () => {
  const camera = new PerspectiveCamera(69, 16 / 9, .055, 80)
  const effects = new FireEffects()
  const light = { ...glowLight, particles: { color: [1.8, .4, 2.2] as Vec3 } }
  effects.update([{ cell: [0, 0, -8], kind: 'glow', light }])
  effects.animate(2, 540, camera, 50, 8)
  expect(effects.object.geometry.drawRange.count).toBeGreaterThan(0)
  const colors = effects.object.geometry.getAttribute('moteColor')
  expect(colors.getX(0)).toBeCloseTo(1.8)
  expect(colors.getY(0)).toBeCloseTo(.4)
  expect(colors.getZ(0)).toBeCloseTo(2.2)
})

test('wind-powered lights brighten in a gust while conventional lights stay steady', () => {
  const camera = new PerspectiveCamera(69, 16 / 9, .055, 80)
  const effects = new FireEffects()
  const windLamp = { ...glowLight, power: 5, reach: 11, windGain: 2 }
  effects.update([{ cell: [0, 0, -8], kind: 'glow', light: windLamp }, { cell: [4, 0, -8], kind: 'glow', light: glowLight }])
  effects.animate(2, 540, camera, 50, 8)
  const windLight = effects.lights.find(light => light.distance === 11)!
  const steady = effects.lights.find(light => light.distance === glowLight.reach)!
  expect(windLight.intensity).toBe(5)
  effects.animate(2, 540, camera, 50, 8, undefined, undefined, .75)
  expect(windLight.intensity).toBe(12.5)
  expect(steady.intensity).toBe(glowLight.power)
})

test.each([true, false])('a zero light budget skips visibility checks (spread %s)', spread => {
  const torch: FireSource = { cell: [0, 1, 1], kind: 'torch', light: torchLight }
  let checks = 0
  expect(pickLocalLights([torch], 0, () => ++checks > 0, spread)).toEqual([])
  expect(checks).toBe(0)
})

test('a cluster of nearby torches leaves room for the next area in the lighting budget', () => {
  const cluster: FireSource[] = [0, 1, 2, 3, 4].map(x => ({ cell: [x, 1, 1], kind: 'torch', light: torchLight }))
  const farther: FireSource = { cell: [14, 1, 1], kind: 'campfire', light: campfireLight }
  expect(pickLocalLights([...cluster, farther], 4)).toEqual([cluster[0], farther, cluster[1], cluster[2]])
})

test('with the light field lighting the open, the point lights go to the nearest sources and the field takes the rest', () => {
  const cluster: FireSource[] = [0, 1, 2, 3, 4].map(x => ({ cell: [x, 1, 1], kind: 'torch', light: torchLight }))
  const farther: FireSource = { cell: [14, 1, 1], kind: 'campfire', light: campfireLight }
  expect(pickLocalLights([...cluster, farther], 4, () => true, false)).toEqual(cluster.slice(0, 4))
  let checked = 0
  pickLocalLights([...cluster, farther], 2, () => ++checked > 0, false)
  expect(checked).toBe(2)
})

test.each(['offen', 'zu'])('a hidden torch lights a connected cave but not a sealed room (%s)', opening => {
  const { scene } = verdeckt({ durchgang: opening })
  const source = scene.simulation.fire.sources().find(candidate => candidate.cell.every((value, axis) => value === lightCell[axis]))!
  const [x, y, z] = lightPosition(source)
  expect(raycast(eye, [x - eye[0], y - eye[1], z - eye[2]], scene.world.read)?.block).toBe(Block.Stone)

  const camera = new PerspectiveCamera(69, 16 / 9, .055, 174)
  camera.position.set(...eye)
  camera.lookAt(3.1, eye[1] - .7, 5.5)
  camera.updateMatrixWorld()
  const effects = new FireEffects()
  effects.update([source])
  for (const lightLimit of [8, 4]) {
    effects.animate(0, 540, camera, 74, lightLimit, scene.world.read)
    const active = effects.lights.find(light => light.intensity > 0)
    expect(active?.position.toArray()).toEqual(opening === 'offen' ? [x, y, z] : undefined)
  }
})

test.each([8, 4])('rotating the camera keeps the same light and flame in the budget (%s lights)', lightLimit => {
  const camera = new PerspectiveCamera(69, 16 / 9, .055, 174)
  const effects = new FireEffects()
  const source: FireSource = { cell: [0, 0, -27], kind: 'torch', light: torchLight }
  const expected = lightPosition(source)
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    camera.rotation.y = yaw
    camera.updateMatrixWorld()
    // The normal refresh during a turn used to drop lights and flame particles outside the frustum.
    effects.update([source])
    effects.animate(0, 540, camera, 74, lightLimit)
    expect(effects.lights.find(light => light.intensity > 0)?.position.toArray()).toEqual(expected)
    expect(effects.object.geometry.drawRange.count).toBe(7)
  }
})

test('the third-person camera can move separately from the player without changing the cave light', () => {
  const { scene } = verdeckt()
  const camera = new PerspectiveCamera(69, 16 / 9, .055, 174)
  const effects = new FireEffects()
  const sources = scene.simulation.fire.sources()
  for (const offset of [-2, 2]) {
    camera.position.set(eye[0] + offset, eye[1], eye[2] - .8)
    camera.lookAt(...eye)
    camera.updateMatrixWorld()
    effects.update(sources)
    effects.animate(0, 540, camera, 74, 8, scene.world.read, eye)
    expect(effects.lights.find(light => light.intensity > 0)?.position.toArray()).toEqual(lightPosition(sources[0]))
  }
})

test.each(['offen', 'zu'])('a sub-voxel shift cannot toggle light at a narrow chunk seam (%s)', durchgang => {
  const { scene } = lichtspalt({ durchgang })
  const lamp = scene.simulation.fire.sources().find(source => source.cell.every((value, axis) => value === slitLight[axis]))!
  const position = lightPosition(lamp)
  for (const eye of eyePositions) {
    const direction = position.map((value, axis) => value - eye[axis]) as Vec3
    expect(raycast(eye, direction, scene.world.read, Math.hypot(...direction))?.block).toBe(Block.Stone)
    expect(new LightVisibility(scene.world.read, eye).illuminates(slitLight, position, 18)).toBe(durchgang === 'offen')
  }
})

test('lamps dim in daylight and shine at full strength at night', () => {
  expect(daylightDimming(0)).toBe(1)
  expect(daylightDimming(1)).toBeCloseTo(.25)
  expect(daylightDimming(.5)).toBeGreaterThan(daylightDimming(1))
  const camera = new PerspectiveCamera(69, 16 / 9, .055, 80)
  const effects = new FireEffects()
  effects.update([{ cell: [0, 0, -8], kind: 'glow', light: glowLight }])
  const lamp = () => effects.lights.find(light => light.distance === glowLight.reach)!
  effects.animate(2, 540, camera, 50, 8)
  expect(lamp().intensity).toBe(glowLight.power)
  effects.animate(3, 540, camera, 50, 8, undefined, undefined, 0, 1)
  expect(lamp().intensity).toBeCloseTo(glowLight.power * .25)
})

test('lamps shine from the middle of their glass, not from their lid', () => {
  const world = new World('lamps', 'Seed')
  world.acceptData(0, 0, world.request(0, 0).revision, world.terrain.generate(0, 0))
  const lamps = [Block.CopperLantern, Block.PaperLantern, Block.QuartzLantern, Block.SeaBeacon]
  lamps.forEach((id, index) => expect(world.set(2 + index * 2, 60, 2, id)).toBe(true))
  const heights = [...world.loadedLightBlocks()].map(source => lightPosition(source)[1] - 60)
  expect(heights).toHaveLength(lamps.length)
  for (const height of heights) {
    expect(height).toBeGreaterThan(.25)
    expect(height).toBeLessThan(.6)
  }
  expect([...world.loadedLightBlocks()].every(({ light }) => light.color === glowLight.color && light.power === glowLight.power)).toBe(true)
})

test('a stationary light refresh reuses visibility until the eye moves or voxel geometry changes', () => {
  const effects = new FireEffects(), camera = new PerspectiveCamera(69, 1, .055, 174)
  let reads = 0
  const read = () => { reads++; return Block.Air }
  const sources: FireSource[] = [{ cell: [0, 1, -8], kind: 'torch', light: torchLight }]
  const draw = (x: number) => effects.animate(1, 540, camera, 74, 4, read, [x, 1, 0])
  effects.update(sources)
  draw(.2)
  expect(reads).toBeGreaterThan(0)
  reads = 0
  effects.refreshView()
  draw(.8)
  expect(reads).toBe(0)
  effects.refreshView()
  draw(1.1)
  expect(reads).toBeGreaterThan(0)
  reads = 0
  effects.update(sources)
  draw(1.1)
  expect(reads).toBeGreaterThan(0)
})
