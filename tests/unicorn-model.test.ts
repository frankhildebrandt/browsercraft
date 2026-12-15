import { Box3, SkinnedMesh, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { coatUv } from '../src/render/unicorn-coat'
import { createUnicornModel } from '../src/render/unicorn-model'

test.each(['alpine', 'steppe', 'grassland', 'woodland', 'summit', 'snow'] as const)('%s moves within the clearance of its pasture', kind => {
  const model = createUnicornModel(kind)
  const mesh = model.object.children[0]
  if (!(mesh instanceof SkinnedMesh)) throw new Error('Das animierte Einhornmesh fehlt.')
  const rest = mesh.geometry.getAttribute('position')
  const point = new Vector3()
  for (const [walk, graze, gait, look, stride = Math.PI / 2] of [
    [0, 0, 0, .6], [1, 0, 0, 0], [1, 0, 1, -.6], [0, 1, 0, 0], [1, 0, 2, 0], [1, 0, 2, 0, Math.PI],
  ]) {
    model.pose(8, walk, graze, stride, gait, look)
    model.object.updateMatrixWorld(true)
    const bounds = new Box3()
    let reach = 0, muzzle = Infinity
    for (let i = 0; i < rest.count; i++) {
      mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld)
      bounds.expandByPoint(point)
      reach = Math.max(reach, Math.hypot(point.x, point.z))
      // The tip of the muzzle is the forward end of the head in its rest pose.
      if (rest.getZ(i) < -1.43) muzzle = Math.min(muzzle, point.y)
    }
    // Three clear blocks overhead and two cells around the animal while turning.
    expect(bounds.max.y).toBeLessThan(3)
    expect(reach).toBeLessThan(2.5)
    expect(bounds.min.y).toBeGreaterThan(-.05)
    if (graze) expect(muzzle).toBeLessThan(.2)
    else expect(muzzle).toBeGreaterThan(1.4)
  }
  model.dispose()
})

test('every coat seam spans its atlas tile and shares the same shading and joint blend', () => {
  const model = createUnicornModel('alpine')
  const { geometry } = model.object.children[0] as SkinnedMesh
  const { position, normal, uv, skinIndex, skinWeight } = geometry.attributes
  const left = [coatUv('fur', 0, 0)[0], coatUv('mane', 0, 0)[0]]
  const span = coatUv('fur', 1, 0)[0] - left[0]
  let seams = 0
  for (let i = 0; i < uv.count; i++) {
    if (!left.includes(uv.getX(i))) continue
    let end = i + 1
    while (end < uv.count && uv.getX(end) < uv.getX(i) + span) end++
    expect(end).toBeLessThan(uv.count)
    expect(uv.getX(end) - uv.getX(i)).toBe(span)
    expect(uv.getY(i)).toBe(uv.getY(end))
    expect(new Vector3().fromBufferAttribute(position, i).distanceTo(new Vector3().fromBufferAttribute(position, end))).toBeLessThan(1e-6)
    for (const attr of [normal, skinIndex, skinWeight]) {
      for (let c = 0; c < attr.itemSize; c++) expect(attr.getComponent(i, c)).toBe(attr.getComponent(end, c))
    }
    seams++
    i = end
  }
  expect(seams).toBeGreaterThan(0)
  model.dispose()
})

test('trotting pairs the diagonal feet and the animal can turn its head while standing', () => {
  const model = createUnicornModel('snow')
  const mesh = model.object.children[0] as SkinnedMesh
  const fore = mesh.skeleton.bones.filter(bone => bone.name === 'Schulter')
  const hind = mesh.skeleton.bones.filter(bone => bone.name === 'Hüfte')
  model.pose(0, 1, 0, .8)
  expect(fore[0].rotation.x).not.toBeCloseTo(hind[1].rotation.x)
  model.pose(0, 1, 0, .8, 1)
  expect(fore[0].rotation.x).toBeCloseTo(hind[1].rotation.x)
  expect(fore[1].rotation.x).toBeCloseTo(hind[0].rotation.x)
  expect(fore[0].rotation.x).toBeCloseTo(-fore[1].rotation.x)
  model.pose(0, 0, 0, 0, 0, .55)
  const head = mesh.skeleton.getBoneByName('Kopf')!, neck = mesh.skeleton.getBoneByName('Hals')!
  expect(head.rotation.y + neck.rotation.y).toBeCloseTo(.55)
  expect(fore[0].rotation.x).toBe(0)
  model.dispose()
})

test('a canter leads with the left forefoot after a hind foot and a diagonal pair, with a suspension phase', () => {
  const model = createUnicornModel('summit')
  const mesh = model.object.children[0] as SkinnedMesh
  const fore = mesh.skeleton.bones.filter(bone => bone.name === 'Schulter')
  const hind = mesh.skeleton.bones.filter(bone => bone.name === 'Hüfte')
  const body = mesh.skeleton.getBoneByName('Rumpf')!
  for (const [stride, beat] of [[-2.4, [hind[1]]], [-1.2, [hind[0], fore[1]]], [0, [fore[0]]]] as const) {
    model.pose(0, 1, 0, stride, 2)
    const crossing = [...hind, ...fore].filter(leg => Math.abs(leg.rotation.x) < .001)
    expect(crossing).toEqual(beat)
  }
  expect(body.position.y).toBeCloseTo(0)
  model.pose(0, 1, 0, Math.PI, 2)
  expect(body.position.y).toBeGreaterThan(.1)
  model.pose(0, 1, 0, Math.PI, 1)
  expect(body.position.y).toBeCloseTo(0)
  model.dispose()
})
