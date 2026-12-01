import { AnimationMixer, Color, Mesh, Raycaster, SkinnedMesh, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { dyes } from '../src/characters/catalog'
import { wardrobe } from '../src/characters/wardrobe'
import { characterMotionClip } from '../src/render/characters/character-motion'
import { disposeHeroFigure, heroFigure } from '../src/render/characters/hero-figure'
import { unequippedHero, usePaintedHeroAssets } from './painted-hero-fixture'

usePaintedHeroAssets()

test.each([0, 5])('both a travel vest and a cuirass cover the shirt front of folk %i', async folk => {
  for (const piece of [2, 4]) {
    const appearance = unequippedHero(folk)
    appearance.gear.chest = { piece, primary: 4, secondary: 6, trim: 8, pattern: 3 }
    const figure = await heroFigure(appearance)
    figure.updateMatrixWorld(true)
    const body = figure.getObjectByName('Heldenfigur') as SkinnedMesh
    const chest = figure.getObjectsByProperty('isMesh', true)
      .filter(mesh => mesh.userData.gearSlot === 'chest') as Mesh[]
    expect(chest.length).toBeGreaterThan(0)
    const joint = figure.getObjectByName('Oberkoerper')!
    const mixer = new AnimationMixer(figure)
    const clip = characterMotionClip(appearance, 'Run')
    mixer.clipAction(clip).play()
    for (const phase of [0, .25, .50, .75]) {
      mixer.setTime(phase * clip.duration)
      figure.updateMatrixWorld(true)
      for (const y of [1.035, 1.12, 1.18, 1.23]) {
        const target = joint.localToWorld(new Vector3(0, y - .975, 0))
        const origin = joint.localToWorld(new Vector3(0, y - .975, 1))
        const ray = new Raycaster(origin, target.sub(origin).normalize())
        const [cloth] = ray.intersectObject(body, false)
        const [garment] = ray.intersectObjects(chest, false)
        expect(garment, `missing front surface at ${y} m`).toBeDefined()
        if (cloth) expect(garment.distance).toBeLessThan(cloth.distance)
      }
    }
    disposeHeroFigure(figure)
  }
})

test('the ox wears separate knee and fetlock guards and keeps both cleft hoof tips free', async () => {
  const appearance = unequippedHero(5)
  appearance.gear.leftLeg = { piece: 4, primary: 4, secondary: 6, trim: 8, pattern: 3 }
  appearance.gear.rightFoot = { piece: 4, primary: 9, secondary: 3, trim: 2, pattern: 4 }
  const figure = await heroFigure(appearance)
  figure.updateMatrixWorld(true)
  const meshes = figure.getObjectsByProperty('isMesh', true) as Mesh[]
  const guards = meshes.filter(mesh => mesh.userData.gearSlot === 'leftLeg')
  const shoes = meshes.filter(mesh => mesh.userData.gearSlot === 'rightFoot')
  expect(guards.some(mesh => mesh.parent?.name === 'Stiefel_right' || mesh.parent?.name === 'Knie_right')).toBe(true)
  expect(shoes.length).toBeGreaterThan(0)
  expect(meshes.some(mesh => ['rightLeg', 'leftFoot'].includes(mesh.userData.gearSlot))).toBe(false)
  const p = new Vector3()
  for (const shoe of shoes) {
    const positions = shoe.geometry.attributes.position
    for (let i = 0; i < positions.count; i++) {
      figure.worldToLocal(shoe.localToWorld(p.fromBufferAttribute(positions, i)))
      expect(p.y).toBeGreaterThan(.105)
      expect(p.x).toBeLessThan(.02)
    }
  }
})


test('every trunk, leg and foot cut uses all three editor dyes', async () => {
  const slots = ['chest', 'waist', 'leftLeg', 'rightFoot'] as const
  const selected = { primary: 4, secondary: 6, trim: 8, pattern: 3 }
  for (let piece = 1; piece <= Math.max(...slots.map(slot => wardrobe[slot].pieces.length)); piece++) {
    const appearance = unequippedHero(0)
    const active = slots.filter(slot => piece <= wardrobe[slot].pieces.length)
    for (const slot of active) appearance.gear[slot] = { ...selected, piece }
    const figure = await heroFigure(appearance)
    const meshes = figure.getObjectsByProperty('isMesh', true) as Mesh[]
    for (const slot of active) {
      const worn = meshes.filter(m => m.userData.gearSlot === slot)
      const triangles = worn.reduce((n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3, 0)
      expect(triangles, `${slot} / ${piece} triangle budget`).toBeLessThanOrEqual(2500)
      const colors = worn.map(m => m.geometry.attributes.color)
      for (const dye of [selected.primary, selected.secondary, selected.trim]) {
        const { r, g, b } = new Color(dyes[dye][1])
        const found = colors.some(c => {
          for (let i = 0; i < c.count; i++) {
            if (Math.abs(c.getX(i) - r) + Math.abs(c.getY(i) - g) + Math.abs(c.getZ(i) - b) < .001) return true
          }
          return false
        })
        expect(found, `${slot} / ${wardrobe[slot].pieces[piece - 1]} / dye ${dye}`).toBe(true)
      }
    }
    disposeHeroFigure(figure)
  }
})
