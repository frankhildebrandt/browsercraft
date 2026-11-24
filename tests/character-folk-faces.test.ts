import { Mesh, Raycaster, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { changeFolk, decodeAppearance, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import { headwearPiece } from '../src/characters/headwear-catalog'
import { headGear } from '../src/render/characters/gear-mesh'
import { characterHead } from '../src/render/characters/head'
import { PixelMesh } from '../src/render/characters/pixel-mesh'

function appearanceFor(folk: number, head: number, presentation: number) {
  const appearance = defaultAppearance()
  changeFolk(appearance, folk)
  Object.assign(appearance.features, { head, presentation, hair: 0, beard: 0, traits: 2, markings: 0 })
  return appearance
}

test.each([[2, 1], [3, 0]])('elf head %i has a high tapered ear with a curved shell', (form, presentation) => {
  const head = characterHead(appearanceFor(4, form, presentation))
  const face = head.mesh.mesh()
  const { position, normal } = face.geometry.attributes
  const ear = []
  for (let i = 0; i < position.count; i++) {
    if (position.getX(i) > head.width * .53) ear.push(i)
  }
  const furthest = Math.max(...ear.map(i => position.getX(i)))
  const tip = ear.filter(i => position.getX(i) > furthest - head.width * .045)
  const heights = tip.map(i => position.getY(i) / head.height)
  expect(Math.min(...heights)).toBeGreaterThan(.71)
  expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(.12)
  const slopes = new Set(ear.map(i => Math.round(normal.getZ(i) * 60)))
  expect(slopes.size).toBeGreaterThan(20)
  face.geometry.dispose()
  head.eyeMesh?.geometry.dispose()
})

test.each([[3, 0], [2, 1]])('ox head %i fits recessed nostrils, expression and closed visor', (form, presentation) => {
  const appearance = appearanceFor(5, form, presentation)
  Object.assign(appearance.features, { nose: 2, mouth: 1 })
  const head = characterHead(appearance)
  const muzzle = head.muzzle!
  const trough = (sign: number) => Math.max(...[.245, .265, .285, .305].flatMap(u => [.30, .32, .34].map(v => {
    const x = sign * muzzle.width * u, y = head.height * v
    const rim = Math.min(muzzle.surface.frontAt(x, y - head.height * .053),
      muzzle.surface.frontAt(x, y + head.height * .053))
    return rim - muzzle.surface.frontAt(x, y)
  })))
  expect(trough(-1)).toBeGreaterThan(.012)
  expect(trough(1)).toBeGreaterThan(.012)
  expect(Math.abs(trough(1) - trough(-1))).toBeLessThan(.005)

  const surface = head.mesh.mesh()
  const fitted = (kind: 'visor' | 'visorOpen') => {
    const mesh = new PixelMesh()
    headGear({ ...head, mesh }, { ...appearance.gear.head, piece: headwearPiece(kind) })
    return mesh.mesh()
  }
  const front = (mesh: Mesh, x: number, y: number) =>
    new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1)).intersectObject(mesh)[0]?.point.z ?? -1
  const closed = fitted('visor'), open = fitted('visorOpen')
  for (const sign of [-1, 1]) {
    const x = sign * head.width * .218, y = head.height * .575
    expect(front(head.eyeMesh!, x, y)).toBeGreaterThan(front(surface, x, y))
  }
  for (const u of [0, -.31, .31]) {
    const x = muzzle.width * u
    const z = front(surface, x, muzzle.y)
    expect(front(closed, x, muzzle.y)).toBeGreaterThan(z + .010)
    expect(front(open, x, muzzle.y)).toBeLessThan(z)
  }
  expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)
  for (const mesh of [surface, open, closed, head.eyeMesh!]) mesh.geometry.dispose()
})
