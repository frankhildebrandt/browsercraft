import { Box3, SkinnedMesh, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { MOB_KINDS, mobBody, species } from '../src/game/combat/bestiary'
import type { MobKind, MobSpecies } from '../src/game/combat/bestiary'
import { createMobModel } from '../src/render/mobs/mob-model'
import type { MobPoseInput } from '../src/render/mobs/mob-model'
import { paintMobSkin } from '../src/render/mobs/mob-skin'

const still: MobPoseInput = { time: 0, stride: 0, gait: 0, attack: 0, cast: 0, hurt: 0, fall: 0 }

/** The bounds of the posed surface of `model` in world space. */
function bounds(model: ReturnType<typeof createMobModel>, input: MobPoseInput) {
  model.pose(input)
  model.object.updateMatrixWorld(true)
  let mesh: SkinnedMesh | undefined
  model.object.traverse(child => { if (child instanceof SkinnedMesh) mesh = child })
  if (!mesh) throw new Error('Das Mobmesh fehlt.')
  const box = new Box3(), point = new Vector3()
  const count = mesh.geometry.getAttribute('position').count
  for (let i = 0; i < count; i++) {
    mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld)
    expect(Number.isFinite(point.x + point.y + point.z)).toBe(true)
    box.expandByPoint(point)
  }
  return { box, mesh }
}

test.each(MOB_KINDS)('%s stands on the ground, fills its body and moves without tearing apart', (kind: MobKind) => {
  const model = createMobModel(kind)
  const { look }: MobSpecies = species(kind)
  const { radius, height } = mobBody(kind)
  const { box, mesh } = bounds(model, still)
  expect(mesh.skeleton.bones.length).toBeGreaterThanOrEqual(2)
  expect(model.height).toBeCloseTo(height + (look.hover ? model.height - height : 0))
  // Feet on the ground, or floating where the species hovers; the top close to the body the server knows.
  if (look.hover) expect(box.min.y).toBeGreaterThan(.1)
  else expect(Math.abs(box.min.y)).toBeLessThan(.12 * (height + 1))
  expect(box.max.y).toBeGreaterThan(model.height * .6)
  // Crowns, spines and horns may rise above it.
  expect(box.max.y).toBeLessThan(model.height * 1.7)
  const width = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2
  expect(width).toBeGreaterThan(radius * .6)
  expect(width).toBeLessThan(radius * 3.2)

  // Walking, running, striking, casting and flinching keep the body together.
  for (const input of [{ gait: 1, stride: 1.3 }, { gait: 2, stride: 4 }, { attack: .5 }, { cast: 1 }, { hurt: 1 }, { time: 7.3 }]) {
    const moved = bounds(model, { ...still, ...input }).box
    expect(moved.max.y - moved.min.y).toBeGreaterThan((box.max.y - box.min.y) * .55)
    expect(moved.max.y - moved.min.y).toBeLessThan((box.max.y - box.min.y) * 1.8)
  }
  // A dead mob lies on the ground; crawlers roll onto their backs or sink down.
  const fallen = bounds(model, { ...still, fall: 1 }).box
  expect(fallen.max.y).toBeLessThan(box.max.y * (species(kind).family === 'crawler' ? 1.02 : .92))
  expect(fallen.min.y).toBeGreaterThan(-.25 * (height + 1))
  model.dispose()
})

test('mobs of one species share their surface and material, which are released with the last of them', () => {
  const first = createMobModel('dusk-wolf'), second = createMobModel('dusk-wolf'), other = createMobModel('tide-crab')
  const meshOf = (model: ReturnType<typeof createMobModel>) => {
    let mesh: SkinnedMesh | undefined
    model.object.traverse(child => { if (child instanceof SkinnedMesh) mesh = child })
    return mesh!
  }
  expect(meshOf(first).geometry).toBe(meshOf(second).geometry)
  expect(meshOf(first).material).toBe(meshOf(second).material)
  expect(meshOf(first).geometry).not.toBe(meshOf(other).geometry)
  expect(meshOf(first).skeleton).not.toBe(meshOf(second).skeleton)
  // Bigger species are drawn bigger.
  expect(createMobModel('summit-colossus').object.scale.x).toBeGreaterThan(first.object.scale.x * 2)
  const geometry = meshOf(first).geometry
  first.dispose()
  first.dispose()
  const third = createMobModel('dusk-wolf')
  expect(meshOf(third).geometry).toBe(geometry)
  second.dispose()
  third.dispose()
  const fresh = createMobModel('dusk-wolf')
  expect(meshOf(fresh).geometry).not.toBe(geometry)
  fresh.dispose()
  other.dispose()
})

test('a skin is painted the same every time, with a colour, a relief and a glow map', () => {
  const { look } = species('dusk-wolf')
  const once = paintMobSkin(look, false), again = paintMobSkin(look, false)
  expect(once.color).toEqual(again.color)
  expect(once.normal).toEqual(again.normal)
  for (const pixels of [once.color, once.normal, once.glow]) expect(pixels.length).toBe(256 * 256 * 4)
  // The relief points out of the surface everywhere.
  let leaning = 0
  for (let i = 0; i < once.normal.length; i += 4) if (once.normal[i + 2] < 128) leaning++
  expect(leaning).toBe(0)
  // A wolf does not glow, but its eyes shine a little.
  const glowAt = (pixels: Uint8Array, x: number, y: number) => pixels[(y * 256 + x) * 4]
  expect(glowAt(once.glow, 40, 40)).toBe(0)
  expect(glowAt(once.glow, 250, 250)).toBeGreaterThan(100)
  // The coat colour shows on the trunk tile.
  const shade = (pixels: Uint8Array) => {
    let red = 0, blue = 0
    for (let y = 8; y < 120; y += 4) for (let x = 8; x < 120; x += 4) {
      red += pixels[(y * 256 + x) * 4]
      blue += pixels[(y * 256 + x) * 4 + 2]
    }
    return { red, blue }
  }
  const ember = paintMobSkin(species('emberling').look, true), rime = paintMobSkin(species('rime-wolf').look, false)
  expect(shade(ember.color).red).toBeGreaterThan(shade(ember.color).blue * 1.5)
  expect(shade(rime.color).blue).toBeGreaterThan(shade(rime.color).red * .9)
  // Glowing species shine on their trunk.
  expect(glowAt(ember.glow, 60, 60) + glowAt(ember.glow, 30, 90)).toBeGreaterThan(0)
})

test('every skin pattern is distinct', () => {
  const skins = new Map<string, Uint8Array>()
  for (const kind of MOB_KINDS) {
    const { look, family }: MobSpecies = species(kind)
    if (!skins.has(look.skin)) skins.set(look.skin, paintMobSkin({ ...look, coat: 0x808080, marking: 0x808080 }, family === 'brute').normal)
  }
  expect(skins.size).toBe(8)
  const maps = [...skins.values()]
  for (let a = 0; a < maps.length; a++) for (let b = a + 1; b < maps.length; b++) expect(maps[a]).not.toEqual(maps[b])
})
