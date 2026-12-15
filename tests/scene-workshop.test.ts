import { expect, test } from 'vitest'
import showcase from '../scenes/grafikschau'
import { StoneArch } from '../scenes/prefabs/stone-arch'
import torbogen from '../scenes/torbogen'
import ferrywoman from '../scenes/wegmensch-frau'
import { decodeAppearance } from '../src/characters/appearance'
import { Block } from '../src/world/block-ids'
import { AREA, SIZE, columnIndex } from '../src/world/grid'
import { PrefabColumn } from '../src/world/prefabs/prefab-column'
import { defineScene } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y, SceneWorld } from '../tools/scenes/scene-world'

const ground = FLAT_FLOOR_Y + 1

test('the ferrywoman wears her low bun in the workshop front, profile and portrait views', () => {
  const { views } = ferrywoman({ bewegung: 'Walk' })
  for (const name of ['vorne', 'dreiviertel', 'nah', 'hinten', 'profil', 'kopf']) {
    const figure = views.find(view => view.name === name)!.figures![0]
    expect(decodeAppearance(figure.avatar)!.features).toMatchObject({ folk: 0, presentation: 1, hair: 6, beard: 0 })
    expect(figure.motion).toBe('Walk')
  }
})

test('a parametrized prefab stamps the same voxels into generated chunks and the editable workshop', () => {
  const span = 11
  const prefab = new StoneArch([0, ground, 0], span, Block.BasaltBricks)
  const { scene, report } = torbogen({ breite: String(span), material: 'basalt' })
  expect(report.measurements).toEqual({ lichteBreite: span, durchgangFrei: true })
  for (const cx of [0, -1]) for (const cz of [-1, 0]) {
    const data = new Uint16Array(AREA * (ground + 16))
    new PrefabColumn(data, cx, cz).place(prefab)
    for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
      for (let y = ground; y < ground + 12; y++) {
        const block = data[columnIndex(x, y, z)]
        if (block !== scene.world.read(cx * SIZE + x, y, cz * SIZE + z)) throw new Error(`Abweichung bei ${x}, ${y}, ${z}`)
      }
    }
  }
  expect(scene.world.read(-7, ground + 1, 0)).toBe(Block.BasaltBricks)
  expect(scene.world.read(6, ground + 1, 0)).toBe(Block.BasaltBricks)
})

test('fills clip before drawing, accept either corner order and honor replacement rules underground', () => {
  const scene = new SceneWorld({ x: [-1, 0], z: [0, 0] })
  scene.fill([1000, -2, 2], [-1000, -2, 2], Block.Air)
  scene.fill([-1, -2, 2], [0, -1, 2], Block.Glow, existing => existing === Block.Air)
  expect(scene.world.columns.size).toBe(2)
  for (const x of [-1, 0]) {
    expect(scene.world.read(x, -2, 2)).toBe(Block.Glow)
    expect(scene.world.read(x, -1, 2)).toBe(Block.Stone)
  }
  expect(scene.world.read(-16, -2, 2)).toBe(Block.Air)
  expect(scene.world.read(15, -2, 2)).toBe(Block.Air)
})

test('replaying a falling block one tick at a time gives the same authoritative state', () => {
  const sketch = () => {
    const scene = new SceneWorld({ x: [0, 0], z: [0, 0] })
    scene.write(4, ground + 3, 4, Block.Sand)
    return scene
  }
  const batch = sketch(), stepped = sketch()
  batch.advance(60)
  for (let i = 0; i < 60; i++) stepped.advance(1)
  expect(batch.world.read(4, ground, 4)).toBe(Block.Sand)
  expect(batch.world.snapshot()).toEqual(stepped.world.snapshot())
  expect(batch.ticks).toBe(stepped.ticks)
})

test('scene factories reject invalid and unused prefab parameters', () => {
  expect(() => torbogen({ breite: '2.5' })).toThrow('Ganzzahl')
  expect(() => torbogen({ material: 'luft' })).toThrow('material')
  expect(() => torbogen({ breiteee: '9' })).toThrow('breiteee')
})

test('a failed measurement keeps the scene and cameras available for recording the regression', () => {
  const run = defineScene(() => ({
    chunks: { x: [0, 0], z: [0, 0] },
    views: [{ name: 'boden', eye: [4, ground + 2, 4], target: [4, ground, 4] }],
    expected: { boden: Block.Glow }, build: scene => ({ boden: scene.world.read(4, FLAT_FLOOR_Y, 4) }),
  }))
  const { views, report } = run()
  expect(report.differences).toEqual([{ name: 'boden', expected: Block.Glow, actual: Block.Meadow }])
  expect(views[0].name).toBe('boden')
})

test('the texture showcase changes only the resolution in the selected shot', () => {
  const { views } = showcase({ kamera: 'mauer', varianten: 'texturen' })
  expect(views.map(view => view.name)).toEqual(['high', 'detail1024', 'hires256', 'hires512', 'hires1024'])
  for (const view of views) {
    expect(view.eye).toEqual(views[0].eye)
    expect(view.graphics).toEqual({ quality: 'normal', parallax: 'on', textureQuality: view.name })
  }
})
