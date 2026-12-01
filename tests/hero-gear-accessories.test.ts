import { Mesh, Raycaster, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { shoulderPiece } from '../src/characters/shoulder-catalog'
import { headwearPiece } from '../src/characters/headwear-catalog'
import { emptyGear } from '../src/characters/wardrobe'
import { disposeHeroFigure, heroFigure, heroViewHand } from '../src/render/characters/hero-figure'
import { unequippedHero, usePaintedHeroAssets } from './painted-hero-fixture'

usePaintedHeroAssets()

test('an enclosed helmet covers the chosen hairstyle and keeps the separate beard', async () => {
  const appearance = unequippedHero(0)
  Object.assign(appearance.features, { hair: 5, beard: 4 })
  appearance.gear.head.piece = headwearPiece('visor')
  const helmet = await heroFigure(appearance)
  const hair = helmet.getObjectByName('Haar_5')
  expect(hair?.visible ?? false).toBe(false)
  expect(helmet.getObjectByName('Bart_4')?.visible).toBe(true)
  appearance.gear.head = emptyGear()
  const bare = await heroFigure(appearance)
  expect(bare.getObjectByName('Haar_5')?.visible).toBe(true)
  disposeHeroFigure(bare)
  disposeHeroFigure(helmet)
})

test.each([0, 5])('folk %i wears the selected hand only on the matching side in third and first person', async folk => {
  const appearance = unequippedHero(folk)
  appearance.gear.leftHand = { piece: 1, pattern: 5, primary: 4, secondary: 6, trim: 8 }
  const figure = await heroFigure(appearance)
  const right = figure.getObjectByName('Hand_left')!
  const left = figure.getObjectByName('Hand_right')!
  expect(left.children.some(child => child instanceof Mesh || child.getObjectByProperty('isMesh', true))).toBe(true)
  expect(right.children).toHaveLength(0)
  for (const pose of ['relaxed', 'grip'] as const) {
    const worn = await heroViewHand(appearance, 1, pose)
    const bare = await heroViewHand(appearance, -1, pose)
    expect(worn.children.length).toBeGreaterThan(0)
    expect(bare.children).toHaveLength(0)
    expect(worn.geometry.attributes.uv.count).toBe(bare.geometry.attributes.uv.count)
  }
})

test.each(['relaxed', 'grip'] as const)('fingerless gloves keep the exposed %s fingertips and leather gloves enclose them', async pose => {
  const appearance = unequippedHero(0)
  const extent = (mesh: Mesh) => {
    mesh.geometry.computeBoundingBox()
    return mesh.geometry.boundingBox!
  }
  appearance.gear.leftHand.piece = 1
  const open = await heroViewHand(appearance, 1, pose)
  const hand = extent(open), cuff = extent(open.children[0] as Mesh)
  expect(cuff.min.y).toBeGreaterThan(hand.min.y + (hand.max.y - hand.min.y) * .14)
  appearance.gear.leftHand.piece = 2
  const closed = await heroViewHand(appearance, 1, pose)
  expect(extent(closed.children[0] as Mesh).min.y).toBeLessThanOrEqual(hand.min.y + .003)
})

test.each([0, 5])('the mantle covers the outside of the shoulder through its hem on folk %i', async folk => {
  const appearance = unequippedHero(folk)
  appearance.gear.leftShoulder.piece = shoulderPiece('mantle')
  const figure = await heroFigure(appearance)
  figure.scale.setScalar(1)
  figure.updateMatrixWorld(true)
  const arm = figure.getObjectByName('Arm_right')!
  const cloth = arm.children.find(child => child.userData.gearSlot === 'leftShoulder') as Mesh
  const body = figure.getObjectByName('Heldenfigur') as Mesh
  const shoulderY = folk === 5 ? 1.36 : 1.28
  const gaps: number[] = []
  for (const z of [-.055, -.02, .002, .025, .05]) {
    for (const drop of [.025, .065, .10, .14, .16]) {
      const ray = new Raycaster(new Vector3(.9, shoulderY - drop, z), new Vector3(-1, 0, 0))
      const skin = ray.intersectObject(body)[0], cover = ray.intersectObject(cloth)[0]
      if (skin && cover) gaps.push(skin.point.x - cover.point.x)
    }
  }
  expect(gaps.length).toBeGreaterThan(15)
  expect(Math.max(...gaps)).toBeLessThan(.001)
  disposeHeroFigure(figure)
})
